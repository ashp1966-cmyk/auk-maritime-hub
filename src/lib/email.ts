import "server-only";
import { clerkClient } from "@clerk/nextjs/server";
import { eq } from "drizzle-orm";
import { Resend } from "resend";
import { emailFooterNotice } from "@/app/content-legal";
import { getDb } from "@/db";
import { auditLog, orgs } from "@/db/schema";
import { siteUrl } from "./site";

const defaultFrom = "AUK Maritime Hub <onboarding@resend.dev>";
// Resend takes up to 50 recipients in one message.
const maxRecipients = 50;

const footer = [
  emailFooterNotice,
  "AUK Marine and Mining (Pty) Ltd, reg. no. 2012/099242/07",
  "104 Bellairs Manor, 120 Bellairs Drive, North Riding, Johannesburg, South Africa",
].join("\n");

export type Email = {
  orgId: string;
  adminsOnly?: boolean;
  event: string;
  rfqId: string;
  subject: string;
  line: string;
  path: string;
};

async function memberEmails(orgId: string, adminsOnly: boolean) {
  const [org] = await getDb().select({ clerkOrgId: orgs.clerkOrgId }).from(orgs).where(eq(orgs.id, orgId));
  if (!org) return [];
  const client = await clerkClient();
  const { data } = await client.organizations.getOrganizationMembershipList({
    organizationId: org.clerkOrgId,
    limit: 100,
  });
  const userId = data
    .filter((m) => !adminsOnly || m.role === "org:admin")
    .flatMap((m) => m.publicUserData?.userId ?? [])
    .slice(0, maxRecipients);
  if (!userId.length) return [];
  const users = await client.users.getUserList({ userId, limit: maxRecipients });
  return users.data.flatMap((u) => u.primaryEmailAddress?.emailAddress ?? []);
}

// Provider errors can quote addresses, which must not reach the audit log (POPIA).
const safeError = (error: unknown) =>
  String((error as { message?: string })?.message ?? error)
    .replace(/[^\s@<>()]+@[^\s@<>()]+\.[^\s@<>()]+/g, "[address]")
    .slice(0, 500);

// One message to one organisation. Records sent, failed or skipped, and never throws.
export async function sendEmail({ orgId, adminsOnly = false, event, rfqId, subject, line, path }: Email) {
  let outcome: "sent" | "failed" | "skipped" = "skipped";
  let error: string | undefined;
  try {
    const key = process.env.RESEND_API_KEY;
    if (!key) {
      error = "RESEND_API_KEY is not set";
    } else {
      const to = await memberEmails(orgId, adminsOnly);
      if (!to.length) {
        error = "No recipients";
      } else {
        const result = await new Resend(key).emails.send(
          {
            from: process.env.EMAIL_FROM || defaultFrom,
            to,
            subject,
            text: `${line}\n\n${siteUrl}${path}\n\n--\n${footer}\n`,
          },
          { signal: AbortSignal.timeout(10_000) },
        );
        if (result.error) throw result.error;
        outcome = "sent";
      }
    }
  } catch (caught) {
    outcome = "failed";
    error = safeError(caught);
  }
  try {
    await getDb()
      .insert(auditLog)
      .values({ action: `email.${outcome}`, entity: "rfq", entityId: rfqId, meta: { event, orgId, error } });
  } catch {
    console.error("Could not record an email result");
  }
}
