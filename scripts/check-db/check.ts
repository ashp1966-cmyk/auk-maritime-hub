import { sql, type SQL } from "drizzle-orm";
import { acceptPending } from "@/app/accept/actions";
import { changeRfq, awardQuote, saveRfq } from "@/app/buyer/actions";
import { sendMessage } from "@/app/messages/actions";
import { saveAreas, saveBasics, saveCategories } from "@/app/supplier/onboarding/actions";
import { submitQuote } from "@/app/supplier/requests/actions";
import type { ActionState } from "@/components/action-form";
import { getDb } from "@/db";
import { seedCategories } from "@/db/categories-seed";
import { readThreadAsAdmin } from "@/lib/admin-thread";
import * as dir from "@/lib/directory";
import { legalVersion, pendingDocuments } from "@/lib/legal";
import * as ports from "@/lib/ports";
import * as msg from "@/lib/messages";
import * as quoteQueries from "@/lib/quotes";
import * as rfq from "@/lib/rfq";
import { getServiceCategories } from "@/lib/supplier-data";
import { who } from "./stubs/clerk";
import { mail, outbox } from "./stubs/resend";
import { flush, queued } from "./stubs/server";

// Never the real key, whatever .env.local holds.
process.env.RESEND_API_KEY = "stub";

type Row = Record<string, string>;
const q = async (s: SQL) => (await getDb().execute(s)).rows as Row[];
let failures = 0;
const ok = (name: string, pass: unknown) => {
  if (!pass) failures++;
  console.log(pass ? "PASS" : "FAIL", name);
};
const as = (org: string, role = "buyer", orgRole = "org:admin", userId = `zz_${org}`) =>
  Object.assign(who, { userId, orgId: org, role, orgRole, platformAdmin: false });
const supplier = (n: number, userId?: string) => as(`zz_s${n}`, "supplier", "org:member", userId ?? `zz_zz_s${n}`);
const form = (values: Record<string, string | string[]>) => {
  const data = new FormData();
  for (const [key, value] of Object.entries(values)) for (const item of [value].flat()) data.append(key, item);
  return data;
};
type Saved = ActionState & { id?: string };
async function save(values: Record<string, string | string[]>): Promise<Saved> {
  const base = { id: "", title: "zz", details: "", country: "", port: "", deadline: "2027-06-01" };
  try {
    return await saveRfq({}, form({ ...base, visibility: "open", intent: "publish", ...values }));
  } catch (error) {
    const to = (error as { to?: string }).to;
    if (!to) throw error;
    return { id: to.split("/").pop() };
  }
}
const change = (id: string, intent: string) => changeRfq({}, form({ id, intent }));
const quote = (rfqId: string, amount: string, extra: Record<string, string> = {}) =>
  submitQuote({}, form({ rfqId, amount, currency: "USD", validUntil: "2027-07-01", notes: "", ...extra }));
const award = (rfqId: string, quoteId: string) => awardQuote({}, form({ rfqId, quoteId }));
const send = (rfqId: string, supplierOrgId: string, body: string) =>
  sendMessage({}, form({ rfqId, supplierOrgId, body }));
const emails = async (rfqId: string, action: string) =>
  q(sql`select meta->>'event' as event, meta->>'orgId' as org, meta->>'error' as error from audit_log
    where entity_id = ${rfqId} and action = ${action}`);

const testOrgs = sql`select id from orgs where clerk_org_id like 'zz\_%'`;

async function cleanUp() {
  await q(sql`delete from audit_log where actor_user_id in (select id from users where clerk_user_id like 'zz\_%')
    or entity_id in (select id from rfqs where buyer_org_id in (${testOrgs}))`);
  await q(sql`delete from orgs where clerk_org_id like 'zz\_%'`);
  await q(sql`delete from users where clerk_user_id like 'zz\_%'`);
}

// The test users have already accepted the current terms; the legal section tests the rest.
async function acceptTermsFor(userIds: string[]) {
  for (const id of userIds) {
    await q(sql`insert into users (clerk_user_id, email) values (${id}, 'zz@example.com') on conflict do nothing`);
    await q(sql`insert into legal_acceptances (user_id, document, version)
      select id, 'terms_privacy', ${legalVersion} from users where clerk_user_id = ${id}`);
  }
}

async function main() {
  const orgNames = ["buyer", "other", "buyer2", "buyer3", "s1", "s2", "s3", "s4", "s5", "s6", "s7"];
  await acceptTermsFor([...orgNames.map((n) => `zz_zz_${n}`), "zz_chatty", "zz_fresh_buyer", "zz_fresh_supplier", "zz_admin"]);
  const [tech] = await q(sql`select id from categories where slug = 'technical-inspection'`);
  const [training] = await q(sql`select id from categories where slug = 'training'`);

  // Suppliers 1 and 2 are rivals in one category; supplier 3 is outside it.
  const suppliers: string[] = [];
  for (const n of [1, 2, 3]) {
    const [org] = await q(sql`insert into orgs (clerk_org_id, type, name)
      values (${`zz_s${n}`}, 'supplier', ${`zz test zz_s${n}`}) returning id`);
    await q(sql`insert into supplier_profiles (org_id, status, summary, countries, ports)
      values (${org.id}, 'approved', 'zz demonstration checking', '{Zzland}', '{Zzport}')`);
    await q(sql`insert into supplier_categories (org_id, category_id)
      values (${org.id}, ${n === 3 ? training.id : tech.id})`);
    suppliers.push(org.id);
  }
  const [s1, s2, s3] = suppliers;
  const category = { categoryId: tech.id };

  console.log("-- requests and visibility");
  as("zz_buyer");
  const open = (await save({ ...category, country: "zzland" })).id!;
  const draft = (await save({ ...category, intent: "draft" })).id!;
  const targeted = (await save({ ...category, visibility: "targeted", suppliers: [s3] })).id!;
  ok("create open, draft, targeted", open && draft && targeted);
  ok("past deadline rejected", (await save({ ...category, deadline: "2020-01-01" })).error);
  ok("targeted without supplier rejected", (await save({ ...category, visibility: "targeted" })).error);
  const buyer = (await rfq.getBuyer())!;
  const seen = async (orgId: string) =>
    (await rfq.getSupplierRfqs(orgId)).filter((r) => [open, draft, targeted].includes(r.id)).map((r) => r.id);
  ok("category suppliers see the open request only", `${await seen(s1)}|${await seen(s2)}` === `${open}|${open}`);
  ok("invited supplier outside the category sees the targeted one", `${await seen(s3)}` === targeted);
  ok("draft hidden by id", !(await rfq.getSupplierRfq(s1, draft)));
  ok("targeted hidden from the uninvited by id", !(await rfq.getSupplierRfq(s1, targeted)));
  const row = (await rfq.getSupplierRfq(s1, open))!;
  ok("coverage match ignores case", rfq.matchesCoverage(row, { countries: ["Zzland"], ports: [] }));

  console.log("-- email");
  ok("publish queues email and sends nothing before the response", queued() > 0 && outbox.length === 0);
  await flush();
  ok("one message per supplier organisation, to all members",
    outbox.every((m) => m.to.length === 2) && (await emails(open, "email.sent")).filter((e) => e.org === s1).length === 1);
  ok("link and registered footer", outbox.some((m) => m.text.includes(`/supplier/requests/${open}`) && m.text.includes("2012/099242/07")));

  console.log("-- quotes");
  supplier(1);
  ok("first quote accepted", (await quote(open, "1000.50", { notes: "first" })).ok === "Quote sent.");
  outbox.length = 0;
  await flush();
  ok("new quote email goes to buyer admins only", outbox.length === 1 && outbox[0].to.length === 1 && outbox[0].to[0].includes("zz_buyer.admin"));
  ok("revision accepted", (await quote(open, "900", { currency: "ZAR" })).ok === "Quote revised.");
  await Promise.all([quote(open, "800"), quote(open, "800")]);
  const mine = (await quoteQueries.getOwnQuote(s1, open))!;
  const history = await quoteQueries.getRevisions(mine.id);
  ok("one quote per supplier per request", (await q(sql`select 1 from quotes where rfq_id = ${open}`)).length === 1);
  ok("revision history rows 1 to 4", history.map((h) => h.revision).join() === "1,2,3,4" && history[0].notes === "first" && history[1].currency === "ZAR");
  ok("bad currency, price and validity refused",
    (await quote(open, "10", { currency: "JPY" })).error && (await quote(open, "-1")).error &&
    (await quote(open, "10", { validUntil: "2020-01-01" })).error);
  ok("uninvited supplier cannot quote a targeted request", (await quote(targeted, "10")).error);
  ok("draft cannot be quoted", (await quote(draft, "10")).error);

  supplier(2);
  ok("rival sees no quote of supplier 1", !(await quoteQueries.getOwnQuote(s2, open)) &&
    (await quoteQueries.getOwnQuoteStatuses(s2, [open])).length === 0);
  ok("rival quotes separately", (await quote(open, "1200", { currency: "EUR" })).ok);
  const theirs = (await quoteQueries.getOwnQuote(s2, open))!;
  ok("each supplier reads only its own", theirs.id !== mine.id && theirs.amount === "1200.00" &&
    (await quoteQueries.getOwnQuote(s1, open))!.amount === "800.00");
  ok("a supplier has no access to buyer quote queries",
    !(await rfq.getBuyer()) && (await quoteQueries.getBuyerQuotes(s2, open)).length === 0 &&
    !(await quoteQueries.getBuyerQuote(s2, open, mine.id)));
  supplier(3);
  ok("targeted invitee can quote", (await quote(targeted, "50")).ok);
  ok("buyer sees both quotes", (await quoteQueries.getBuyerQuotes(buyer.orgId, open)).length === 2);
  as("zz_other");
  const other = (await rfq.getBuyer())!;
  ok("other buyer sees no request or quotes", !(await rfq.getBuyerRfq(other.orgId, open)) &&
    (await quoteQueries.getBuyerQuotes(other.orgId, open)).length === 0 &&
    !(await quoteQueries.getBuyerQuote(other.orgId, open, mine.id)));

  console.log("-- messaging");
  supplier(1);
  ok("supplier does not see the buyer name before the buyer writes", (await send(open, s1, "Hello")).ok &&
    (await msg.getBuyerNameForSupplier(open, s1)) === null);
  ok("supplier cannot read or write a rival's thread", !(await msg.getThread(open, s2)) && (await send(open, s2, "x")).error);
  ok("over 2000 characters refused", (await send(open, s1, "x".repeat(2001))).error);
  supplier(3);
  ok("outsider supplier denied", !(await msg.getThread(open, s1)) && !(await msg.getThread(open)) && (await send(open, s3, "x")).error);
  as("zz_other");
  ok("outsider buyer denied", !(await msg.getThread(open, s1)) && (await send(open, s1, "x")).error);
  ok("outsider cannot read as admin", !(await readThreadAsAdmin(open, s1)));
  as("zz_buyer");
  const userOf = async () => (await rfq.getActorId())!;
  const buyerUser = await userOf();
  ok("buyer has one unread", msg.unreadTotal(await msg.getUnread(buyerUser, buyer.orgId, "buyer")) === 1);
  const thread = (await msg.getThread(open, s1))!;
  await msg.markRead(buyerUser, thread, (await msg.getMessages(open, s1)).at(-1)!.id);
  ok("reading clears the count", msg.unreadTotal(await msg.getUnread(buyerUser, buyer.orgId, "buyer")) === 0);
  ok("buyer cannot message an unrelated supplier", !(await msg.getThread(open, s3)));
  await flush();
  outbox.length = 0;
  ok("buyer replies", (await send(open, s1, "Reply\r\n+27 11 000 0000")).ok);
  await flush();
  ok("message email goes to the other organisation, without the text",
    outbox.length === 1 && outbox[0].to.every((a) => a.startsWith("zz_s1.")) && !outbox[0].text.includes("Reply"));
  ok("text is stored as typed", (await msg.getMessages(open, s1)).at(-1)!.body === "Reply\n+27 11 000 0000");
  supplier(1);
  ok("buyer name appears after the buyer writes", (await msg.getBuyerNameForSupplier(open, s1)) === "zz test zz_buyer");
  ok("supplier has one unread", msg.unreadTotal(await msg.getUnread(await userOf(), s1, "supplier")) === 1);
  Object.assign(who, { userId: "zz_admin", orgId: "", platformAdmin: true });
  ok("platform admin can read", (await readThreadAsAdmin(open, s1))?.messages.length === 2);
  ok("admin cannot write", (await send(open, s1, "x")).error);
  ok("admin view is audit-logged", (await q(sql`select 1 from audit_log where action = 'thread.admin_view' and entity_id = ${open}`)).length === 1);

  supplier(2, "zz_chatty");
  const sends = await Promise.all(Array.from({ length: 23 }, () => send(open, s2, "ping")));
  const [{ n }] = await q(sql`select count(*)::int as n from messages where rfq_id = ${open} and supplier_org_id = ${s2}`);
  ok(`message limit of 20 an hour holds under parallel sends (${n})`, Number(n) === 20 && sends.filter((r) => r.error).length === 3);
  await flush();

  console.log("-- email failure and missing key");
  mail.fail = true;
  supplier(1);
  ok("action succeeds although email fails", (await send(open, s1, "still works")).ok);
  await flush();
  const failed = await emails(open, "email.failed");
  ok("failure recorded with error text and no address", failed.length === 1 && failed[0].error.includes("[address]") && !failed[0].error.includes("owner@"));
  mail.fail = false;
  delete process.env.RESEND_API_KEY;
  outbox.length = 0;
  ok("action succeeds with no key", (await send(open, s1, "no key")).ok);
  await flush();
  ok("skip recorded and nothing sent", outbox.length === 0 && (await emails(open, "email.skipped")).length === 1);
  process.env.RESEND_API_KEY = "stub";

  console.log("-- award, close and deadline");
  as("zz_buyer", "buyer", "org:member");
  ok("member cannot award", (await award(open, mine.id)).error);
  as("zz_other");
  ok("other buyer cannot award", (await award(open, mine.id)).error);
  as("zz_buyer");
  ok("cannot award a quote from another request", (await award(targeted, mine.id)).error);
  ok("admin awards", (await award(open, mine.id)).ok);
  ok("second award refused", (await award(open, theirs.id)).error);
  const outcome = await q(sql`select supplier_org_id as org, status from quotes where rfq_id = ${open}`);
  ok("winner awarded, rival not awarded", outcome.find((r) => r.org === s1)?.status === "accepted" &&
    outcome.find((r) => r.org === s2)?.status === "declined" && (await rfq.getBuyerRfq(buyer.orgId, open))?.status === "awarded");
  outbox.length = 0;
  await flush();
  ok("award emails to both quoting suppliers", outbox.map((m) => m.subject).sort().join("|") === "Request awarded: Technical inspection|Request update: Technical inspection");
  supplier(2);
  ok("quoting supplier still sees the awarded request", await rfq.getSupplierRfq(s2, open));
  ok("no revision after award", (await quote(open, "1")).error);

  as("zz_buyer");
  const closing = (await save(category)).id!;
  const late = (await save(category)).id!;
  const cancelled = (await save(category)).id!;
  supplier(1);
  await quote(closing, "10");
  await quote(late, "10");
  as("zz_buyer", "buyer", "org:member");
  ok("member cannot close", (await change(closing, "close")).error);
  as("zz_other");
  ok("other buyer cannot cancel or edit", (await change(closing, "cancel")).error && (await save({ ...category, id: draft })).error);
  as("zz_buyer", "supplier");
  ok("supplier organisation cannot create requests", (await save(category)).error);
  as("zz_buyer");
  ok("close and cancel", (await change(closing, "close")).ok && (await change(cancelled, "cancel")).ok);
  ok("close twice refused", (await change(closing, "close")).error);
  await q(sql`update rfqs set deadline = now() - interval '1 minute' where id = ${late}`);
  supplier(1);
  ok("closed rejects revision", (await quote(closing, "11")).error);
  ok("past deadline rejects revision", (await quote(late, "11")).error);
  supplier(2);
  ok("closed, cancelled and past deadline reject new quotes",
    (await quote(closing, "1")).error && (await quote(cancelled, "1")).error && (await quote(late, "1")).error);

  as("zz_buyer");
  ok("edit then cancel a draft", (await save({ ...category, id: draft, intent: "draft", visibility: "targeted", suppliers: [s2], title: "zz edited" })).id === draft &&
    (await change(draft, "cancel")).ok);
  ok("cancelled draft stays hidden from its invitee", !(await rfq.getSupplierRfq(s2, draft)));
  const actions = new Set((await q(sql`select action from audit_log where actor_user_id in
    (select id from users where clerk_user_id like 'zz\_%')`)).map((r) => String(r.action)));
  const expected = ["rfq.create", "rfq.update_draft", "rfq.publish", "rfq.close", "rfq.cancel", "rfq.award", "quote.submit", "quote.revise", "message.send"];
  ok("every state change is audit-logged", expected.every((a) => actions.has(a)));

  const results = await Promise.all(Array.from({ length: 12 }, () => save({ ...category, intent: "draft" })));
  const [{ n: made }] = await q(sql`select count(*)::int as n from rfqs where buyer_org_id = ${buyer.orgId}`);
  ok(`request limit of 10 an hour holds under parallel creates (${made})`, Number(made) === 10 && results.some((r) => r.error));

  console.log("-- directory");
  const find = async (filters: object) =>
    (await dir.searchSuppliers(dir.filterSchema.parse(filters))).rows.map((r) => r.orgId);
  ok("typo search", (await find({ q: "zz tst zz_s1" })).includes(s1));
  ok("full-text search over summary", (await find({ q: "checks", country: "zzland" })).length === 3);
  ok("country, port, category filters", `${await find({ country: "ZZLAND", port: "zzport", category: training.id })}` === s3);
  ok("wildcard is literal", (await find({ q: "%%%" })).length === 0);
  const [profile] = await q(sql`select id from supplier_profiles where org_id = ${s1}`);
  ok("public row has business fields only",
    Object.keys((await dir.getPublicSupplier(profile.id))!).join() === "id,orgId,name,summary,website,countries,ports,tier");
  ok("redaction", dir.redactContacts("a@b.co.za +27 67 045 1672 ISO 9001:2015") === "[removed] [removed] ISO 9001:2015");
  console.log("-- categories");
  const snapshot = () => q(sql`select id, slug, name, parent_id, sort_order from categories order by slug`);
  const first = await seedCategories();
  const before = JSON.stringify(await snapshot());
  ok("seed twice: same row count, ids, slugs and order",
    (await seedCategories()) === first && JSON.stringify(await snapshot()) === before);
  const list = await getServiceCategories();
  const top = list.filter((c) => !c.parentId);
  ok("16 top-level and 20 categories in all, Inspections first, Training second, Other last",
    top.length === 16 && list.length === 20 && !list.some((c) => c.slug === "mining-services") && top[0].slug === "inspections" && top[1].slug === "training" && list.at(-1)!.slug === "other");
  ok("four children directly under Inspections", list.slice(1, 5).every((c) => c.parentId === top[0].id));
  ok("a parent category covers suppliers in its children", (await find({ category: top[0].id, country: "zzland" })).length === 2);

  const otherId = top.at(-1)!.id;
  as("zz_buyer2");
  ok("Other without details refused", (await save({ categoryId: otherId })).error);
  ok("Other with 19 characters refused, draft too",
    (await save({ categoryId: otherId, intent: "draft", details: `  ${"x".repeat(19)}  ` })).error);
  ok("Other with 20 characters accepted", (await save({ categoryId: otherId, details: "x".repeat(20) })).id);
  ok("other categories keep details optional", (await save(category)).id);
  const bare = (await save({ categoryId: otherId, intent: "draft", details: "x".repeat(20) })).id!;
  await q(sql`update rfqs set details = 'short' where id = ${bare}`);
  ok("publishing a draft in Other without details refused", (await change(bare, "publish")).error);

  console.log("-- ports");
  ok("26 ports in 13 countries", ports.portCount === 26 && ports.countryCount === 13);
  ok("case, accents and spaces ignored",
    ports.normalisePort("  san   PEDRO ") === "San Pédro" && ports.normalisePort("lome") === "Lomé" &&
    ports.normaliseCountry("cote d’ivoire") === "Côte d'Ivoire" && ports.normalisePort("coega") === "Ngqura (Coega)");
  ok("unknown places are only trimmed", ports.normalisePort("  Rotterdam  ") === "Rotterdam" && ports.normaliseCountry(" zzLand ") === "zzLand");
  const placed = (await save({ ...category, country: " cote d'ivoire ", port: "SAN PEDRO" })).id!;
  const [stored] = await q(sql`select country, port from rfqs where id = ${placed}`);
  ok("request stores the register spelling", stored.country === "Côte d'Ivoire" && stored.port === "San Pédro");
  ok("coverage match ignores accents",
    rfq.matchesCoverage({ country: null, port: "San Pédro" }, { countries: [], ports: ["san pedro"] }));

  await q(sql`update supplier_profiles set status = 'draft' where org_id = ${s1}`);
  as("zz_s1", "supplier", "org:admin", "zz_zz_s1");
  // The wizard actions redirect to the next step, which throws outside a request.
  const redirected = async (run: Promise<unknown>) => {
    try {
      await run;
    } catch (error) {
      if (!String((error as Error).message).includes("NEXT_REDIRECT")) throw error;
    }
  };
  await redirected(saveBasics({}, form({ summary: "zz", website: "" })));
  await redirected(saveCategories({}, form({ categories: tech.id })));
  await redirected(saveAreas({}, form({ countries: "south africa, South Africa ", ports: "durban,  Zzport " })));
  const [profileRow] = await q(sql`select array_to_string(countries, '|') as c, array_to_string(ports, '|') as p
    from supplier_profiles where org_id = ${s1}`);
  ok("profile stores normalised, de-duplicated places", profileRow.c === "South Africa" && profileRow.p === "Durban|Zzport");
  await q(sql`update supplier_profiles set status = 'approved', ports = '{durban}' where org_id = ${s1}`);
  await q(sql`update supplier_profiles set ports = '{"  Durban "}' where org_id = ${s2}`);
  const options = await dir.getPlaces("ports");
  ok("one Durban option, register ports listed",
    options.filter((o) => o.toLowerCase().trim() === "durban").join() === "Durban" && options.includes("Victoria"));
  const durban = await find({ port: "DURBAN" });
  ok("filter finds every stored spelling", durban.includes(s1) && durban.includes(s2));

  console.log("-- notification wording");
  await flush();
  outbox.length = 0;
  await q(sql`delete from messages where sender_org_id in (${testOrgs})`);
  as("zz_buyer2", "buyer", "org:admin", "zz_fresh_buyer");
  const secret = (await save({ ...category, title: "zzSecretTitle", details: "zzSecretDetails", country: "kenya", port: "mombasa" })).id!;
  const sent = async () => {
    await flush();
    return outbox.splice(0);
  };
  const published = await sent();
  supplier(1, "zz_fresh_supplier");
  await quote(secret, "1234.5");
  const quoted = await sent();
  await send(secret, s1, "zzSupplierText");
  const toBuyer = await sent();
  as("zz_buyer2", "buyer", "org:admin", "zz_fresh_buyer");
  await send(secret, s1, "zzBuyerText");
  const toSupplier = await sent();
  await award(secret, (await quoteQueries.getOwnQuote(s1, secret))!.id);
  const awarded = await sent();

  ok("new request subject and body", published.length > 0 && published.every((m) => m.subject === "New request: Technical inspection" &&
    ["Category: Technical inspection", "Country: Kenya", "Port: Mombasa", "Response deadline: 2027-06-01", secret].every((t) => m.text.includes(t))));
  ok("new quote subject and body", quoted.length === 1 && quoted[0].subject === "New quote on: zzSecretTitle" &&
    quoted[0].text.includes("zz test zz_s1") && quoted[0].text.includes("USD 1"));
  ok("message subject to buyer", toBuyer[0]?.subject === "New message on: zzSecretTitle");
  ok("message subject to supplier", toSupplier[0]?.subject === "New message about a request: Technical inspection");
  ok("award subject", awarded[0]?.subject === "Request awarded: Technical inspection");
  const supplierMail = [...published, ...toSupplier, ...awarded];
  ok("supplier emails hold no buyer name, title, request or message text",
    supplierMail.every((m) => !/zz_buyer|zzSecret|zzBuyerText/.test(`${m.subject} ${m.text}`)));
  console.log("-- category matching");
  const idOf = async (slug: string) => (await q(sql`select id from categories where slug = ${slug}`))[0].id;
  const [parent, preId, techId] = await Promise.all(
    ["inspections", "pre-purchase-inspection", "technical-inspection"].map(idOf),
  );
  const listed: string[] = [];
  for (const [n, categoryId, status] of [[4, parent, "approved"], [5, preId, "approved"], [6, techId, "approved"], [7, parent, "pending"]] as const) {
    const [org] = await q(sql`insert into orgs (clerk_org_id, type, name)
      values (${`zz_s${n}`}, 'supplier', ${`zz test zz_s${n}`}) returning id`);
    await q(sql`insert into supplier_profiles (org_id, status, countries) values (${org.id}, ${status}, '{Zzcat}')`);
    await q(sql`insert into supplier_categories (org_id, category_id) values (${org.id}, ${categoryId})`);
    listed.push(org.id);
  }
  const [inParent, inPre, inTech, pending] = listed;

  as("zz_buyer3");
  await flush();
  const requests: string[] = [];
  for (const categoryId of [parent, preId, techId]) requests.push((await save({ categoryId })).id!);
  await flush();
  const [onParent, onPre, onTech] = requests;
  const cases = [
    ["parent supplier", 4, inParent, [onParent, onPre, onTech]],
    ["pre-purchase supplier", 5, inPre, [onParent, onPre]],
    ["technical supplier", 6, inTech, [onParent, onTech]],
  ] as const;
  for (const [name, n, orgId, expected] of cases) {
    const want = new Set<string>(expected);
    supplier(n);
    const inList = new Set((await rfq.getSupplierRfqs(orgId)).map((r) => r.id));
    ok(`${name}: requests list`, requests.every((id) => inList.has(id) === want.has(id)));
    let access = true;
    for (const id of requests) {
      const allowed = want.has(id);
      access &&= !!(await rfq.getSupplierRfq(orgId, id)) === allowed && !!(await msg.getThread(id)) === allowed;
      access &&= !!(await quote(id, "10")).ok === allowed && !!(await send(id, orgId, "zz")).ok === allowed;
    }
    ok(`${name}: open check, quote and message access`, access);
    let invited = true;
    for (const id of requests) {
      invited &&= (await emails(id, "email.sent")).some((e) => e.event === "rfq_match" && e.org === orgId) === want.has(id);
    }
    ok(`${name}: invitation emails`, invited);
  }
  const filtered = async (category: string) => (await find({ category, country: "zzcat" })).sort().join();
  const sorted = (...ids: string[]) => ids.sort().join();
  ok("directory filter on the parent", (await filtered(parent)) === sorted(inParent, inPre, inTech));
  ok("directory filter on a child includes the parent, not the sibling", (await filtered(preId)) === sorted(inParent, inPre));

  supplier(7);
  ok("unapproved supplier has no access", !(await rfq.getApprovedSupplier()) && !(await msg.getThread(onParent)) &&
    (await quote(onParent, "10")).error && (await send(onParent, pending, "zz")).error);
  let mailed = false;
  for (const id of requests) mailed ||= (await emails(id, "email.sent")).some((e) => e.org === pending);
  ok("unapproved supplier is not emailed or listed", !mailed && !(await filtered(parent)).includes(pending));
  await flush();
  console.log("-- legal acceptance");
  as("zz_legal", "buyer", "org:admin", "zz_legal_user");
  const accept = async (values: Record<string, string>) => {
    try {
      return await acceptPending({}, form(values));
    } catch (error) {
      const to = (error as { to?: string }).to;
      if (!to) throw error;
      return { ok: to };
    }
  };
  const rows = () => q(sql`select a.document, a.version from legal_acceptances a join users u on u.id = a.user_id
    where u.clerk_user_id = 'zz_legal_user' order by a.accepted_at`);
  ok("buyer actions blocked before accepting", !(await rfq.getBuyer()) && (await save(category)).error);
  ok("unticked box refused, nothing written", (await accept({})).error && (await rows()).length === 0);
  ok("accepting returns to a path on this site only",
    (await accept({ terms_privacy: "on", next: "//evil.example" })).ok === "/dashboard");
  const [row1] = await rows();
  ok("row written with document and version", row1?.document === "terms_privacy" && row1.version === legalVersion);
  ok("audit entry written", (await q(sql`select 1 from audit_log a join users u on u.id = a.actor_user_id
    where u.clerk_user_id = 'zz_legal_user' and a.action = 'legal.accept'`)).length === 1);
  ok("access after accepting", await rfq.getBuyer());
  await q(sql`insert into legal_acceptances (user_id, document, version)
    select id, 'public_listing', '2000-01-01' from users where clerk_user_id = 'zz_legal_user'`);
  await q(sql`update legal_acceptances set version = '2000-01-01'
    where user_id = (select id from users where clerk_user_id = 'zz_legal_user')`);
  ok("older version asks again, for each document accepted before",
    `${await pendingDocuments("zz_legal_user")}` === "terms_privacy,public_listing" && !(await rfq.getBuyer()));
  ok("one box is not enough", (await accept({ terms_privacy: "on" })).error);
  ok("re-accepting restores access",
    (await accept({ terms_privacy: "on", public_listing: "on" })).ok && (await rfq.getBuyer()) && (await rows()).length === 4);
}

async function run() {
  await cleanUp();
  try {
    await main();
  } finally {
    await flush();
    await cleanUp();
  }
  console.log(failures ? `${failures} failed` : "all passed");
  process.exit(failures ? 1 : 0);
}

run().catch((error) => {
  // No connection details: class and database message only.
  console.log("ERROR", error.constructor.name, String(error.cause?.message ?? error.message).slice(0, 300));
  process.exit(1);
});
