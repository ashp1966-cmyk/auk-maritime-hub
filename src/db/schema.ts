import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

const base = {
  id: uuid("id").primaryKey().defaultRandom(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
};

const textList = (name: string) => text(name).array().notNull().default(sql`'{}'::text[]`);
const moment = (name: string) => timestamp(name, { withTimezone: true });

export const orgType = pgEnum("org_type", ["buyer", "supplier"]);
export const supplierTier = pgEnum("supplier_tier", ["listed", "verified", "auk_verified"]);
export const supplierStatus = pgEnum("supplier_status", ["draft", "pending", "approved", "rejected"]);
export const docStatus = pgEnum("doc_status", ["pending", "accepted", "rejected"]);
export const listingStatus = pgEnum("listing_status", ["draft", "published"]);
export const rfqVisibility = pgEnum("rfq_visibility", ["open", "targeted"]);
export const rfqStatus = pgEnum("rfq_status", ["draft", "open", "awarded", "closed", "cancelled"]);
export const quoteStatus = pgEnum("quote_status", ["submitted", "withdrawn", "accepted", "declined"]);
export const suggestionKind = pgEnum("suggestion_kind", ["category", "port"]);
export const suggestionStatus = pgEnum("suggestion_status", ["pending", "approved", "rejected"]);

export const users = pgTable("users", {
  ...base,
  clerkUserId: text("clerk_user_id").notNull().unique(),
  email: text("email").notNull(),
  name: text("name"),
});

export const orgs = pgTable(
  "orgs",
  {
    ...base,
    clerkOrgId: text("clerk_org_id").notNull().unique(),
    type: orgType("type").notNull(),
    name: text("name").notNull(),
    country: text("country"),
    // Allowed values TBC, so plain text for now.
    status: text("status").notNull().default("pending"),
  },
  (t) => [
    index("orgs_type_status_idx").on(t.type, t.status),
    index("orgs_name_trgm_idx").using("gin", sql`${t.name} gin_trgm_ops`),
  ],
);

const orgRef = (name: string) =>
  uuid(name)
    .notNull()
    .references(() => orgs.id, { onDelete: "cascade" });

export const supplierProfiles = pgTable(
  "supplier_profiles",
  {
    ...base,
    orgId: orgRef("org_id").unique(),
    tier: supplierTier("tier").notNull().default("listed"),
    summary: text("summary"),
    website: text("website"),
    countries: textList("countries"),
    ports: textList("ports"),
    // New rows are inserted as "draft"; see src/lib/org.ts.
    status: supplierStatus("status").notNull().default("pending"),
    consentAt: moment("consent_at"),
    submittedAt: moment("submitted_at"),
    decisionReason: text("decision_reason"),
  },
  (t) => [
    index("supplier_profiles_status_tier_idx").on(t.status, t.tier),
    index("supplier_profiles_countries_idx").using("gin", t.countries),
    index("supplier_profiles_ports_idx").using("gin", t.ports),
    index("supplier_profiles_summary_trgm_idx").using("gin", sql`${t.summary} gin_trgm_ops`),
  ],
);

export const verificationDocs = pgTable(
  "verification_docs",
  {
    ...base,
    orgId: orgRef("org_id"),
    docType: text("doc_type").notNull(),
    fileUrl: text("file_url").notNull(),
    status: docStatus("status").notNull().default("pending"),
    reviewedBy: uuid("reviewed_by").references(() => users.id, { onDelete: "set null" }),
    reviewedAt: moment("reviewed_at"),
    rejectionReason: text("rejection_reason"),
    expiresAt: moment("expires_at"),
  },
  (t) => [
    index("verification_docs_org_idx").on(t.orgId),
    index("verification_docs_status_idx").on(t.status),
    index("verification_docs_reviewed_by_idx").on(t.reviewedBy),
    index("verification_docs_expires_idx").on(t.expiresAt),
  ],
);

export const categories = pgTable(
  "categories",
  {
    ...base,
    slug: text("slug").notNull().unique(),
    name: text("name").notNull(),
    parentId: uuid("parent_id").references((): AnyPgColumn => categories.id, { onDelete: "restrict" }),
    // Display order among siblings.
    sortOrder: integer("sort_order").notNull().default(0),
  },
  (t) => [index("categories_parent_idx").on(t.parentId)],
);

const categoryRef = () =>
  uuid("category_id")
    .notNull()
    .references(() => categories.id, { onDelete: "restrict" });

export const supplierCategories = pgTable(
  "supplier_categories",
  {
    ...base,
    orgId: orgRef("org_id"),
    categoryId: categoryRef(),
  },
  (t) => [
    uniqueIndex("supplier_categories_org_category_idx").on(t.orgId, t.categoryId),
    index("supplier_categories_category_idx").on(t.categoryId),
  ],
);

// A supplier's proposal for a category or port that is not in the lists. AUK approves or rejects it.
export const suggestions = pgTable(
  "suggestions",
  {
    ...base,
    orgId: orgRef("org_id"),
    kind: suggestionKind("kind").notNull(),
    name: text("name").notNull(),
    status: suggestionStatus("status").notNull().default("pending"),
    decidedBy: uuid("decided_by").references(() => users.id, { onDelete: "set null" }),
    decidedAt: moment("decided_at"),
    decisionReason: text("decision_reason"),
  },
  (t) => [
    uniqueIndex("suggestions_org_kind_name_idx").on(t.orgId, t.kind, t.name),
    index("suggestions_status_idx").on(t.status),
    index("suggestions_decided_by_idx").on(t.decidedBy),
  ],
);

export const listings = pgTable(
  "listings",
  {
    ...base,
    supplierOrgId: orgRef("supplier_org_id"),
    categoryId: categoryRef(),
    title: text("title").notNull(),
    description: text("description"),
    countries: textList("countries"),
    ports: textList("ports"),
    status: listingStatus("status").notNull().default("draft"),
  },
  (t) => [
    index("listings_supplier_idx").on(t.supplierOrgId),
    index("listings_category_status_idx").on(t.categoryId, t.status),
    index("listings_countries_idx").using("gin", t.countries),
    index("listings_ports_idx").using("gin", t.ports),
  ],
);

export const rfqs = pgTable(
  "rfqs",
  {
    ...base,
    buyerOrgId: orgRef("buyer_org_id"),
    categoryId: categoryRef(),
    title: text("title").notNull(),
    details: text("details"),
    country: text("country"),
    port: text("port"),
    deadline: moment("deadline"),
    visibility: rfqVisibility("visibility").notNull().default("targeted"),
    status: rfqStatus("status").notNull().default("draft"),
    // Set once, on publish. Suppliers never see an RFQ without it, even after it is cancelled.
    publishedAt: moment("published_at"),
  },
  (t) => [
    index("rfqs_buyer_idx").on(t.buyerOrgId),
    index("rfqs_category_idx").on(t.categoryId),
    index("rfqs_status_deadline_idx").on(t.status, t.deadline),
  ],
);

const rfqRef = () =>
  uuid("rfq_id")
    .notNull()
    .references(() => rfqs.id, { onDelete: "cascade" });

export const rfqInvites = pgTable(
  "rfq_invites",
  {
    ...base,
    rfqId: rfqRef(),
    supplierOrgId: orgRef("supplier_org_id"),
  },
  (t) => [
    uniqueIndex("rfq_invites_rfq_supplier_idx").on(t.rfqId, t.supplierOrgId),
    index("rfq_invites_supplier_idx").on(t.supplierOrgId),
  ],
);

export const quotes = pgTable(
  "quotes",
  {
    ...base,
    rfqId: rfqRef(),
    supplierOrgId: orgRef("supplier_org_id"),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    currency: text("currency").notNull(),
    validUntil: date("valid_until"),
    notes: text("notes"),
    // "accepted" is shown as Awarded and "declined" as Not awarded.
    status: quoteStatus("status").notNull().default("submitted"),
    // When the current version was sent.
    submittedAt: moment("submitted_at").notNull().defaultNow(),
  },
  (t) => [
    uniqueIndex("quotes_rfq_supplier_idx").on(t.rfqId, t.supplierOrgId),
    index("quotes_supplier_idx").on(t.supplierOrgId),
  ],
);

// Every version of a quote, the first one included.
export const quoteRevisions = pgTable(
  "quote_revisions",
  {
    ...base,
    quoteId: uuid("quote_id")
      .notNull()
      .references(() => quotes.id, { onDelete: "cascade" }),
    revision: integer("revision").notNull(),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    currency: text("currency").notNull(),
    validUntil: date("valid_until"),
    notes: text("notes"),
    submittedBy: uuid("submitted_by").references(() => users.id, { onDelete: "set null" }),
  },
  (t) => [uniqueIndex("quote_revisions_quote_revision_idx").on(t.quoteId, t.revision)],
);

// One thread per RFQ and supplier organisation.
export const messages = pgTable(
  "messages",
  {
    ...base,
    rfqId: rfqRef(),
    supplierOrgId: orgRef("supplier_org_id"),
    senderOrgId: orgRef("sender_org_id"),
    quoteId: uuid("quote_id").references(() => quotes.id, { onDelete: "cascade" }),
    senderUserId: uuid("sender_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict" }),
    body: text("body").notNull(),
  },
  (t) => [
    index("messages_thread_idx").on(t.rfqId, t.supplierOrgId, t.createdAt),
    index("messages_supplier_idx").on(t.supplierOrgId),
    index("messages_quote_idx").on(t.quoteId),
    index("messages_sender_idx").on(t.senderUserId),
  ],
);

// How far each user has read each thread, for unread counts.
export const threadReads = pgTable(
  "thread_reads",
  {
    ...base,
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    rfqId: rfqRef(),
    supplierOrgId: orgRef("supplier_org_id"),
    lastReadAt: moment("last_read_at").notNull(),
  },
  (t) => [uniqueIndex("thread_reads_user_thread_idx").on(t.userId, t.rfqId, t.supplierOrgId)],
);

export const auditLog = pgTable(
  "audit_log",
  {
    ...base,
    actorUserId: uuid("actor_user_id").references(() => users.id, { onDelete: "set null" }),
    action: text("action").notNull(),
    entity: text("entity").notNull(),
    entityId: uuid("entity_id"),
    // Do not put personal data in meta (POPIA).
    meta: jsonb("meta"),
  },
  (t) => [
    index("audit_log_entity_idx").on(t.entity, t.entityId),
    index("audit_log_actor_idx").on(t.actorUserId),
    index("audit_log_created_idx").on(t.createdAt),
  ],
);

// One row per tick. The version is legalVersion in src/lib/legal.ts.
export const legalAcceptances = pgTable(
  "legal_acceptances",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    document: text("document").notNull(),
    version: text("version").notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [
    index("legal_acceptances_user_idx").on(t.userId, t.document),
    check("legal_acceptances_document_check", sql`${t.document} in ('terms_privacy', 'supplier_documents', 'public_listing')`),
  ],
);

// Public course sign-ups from /register/<course>. Holds personal data (POPIA): consent_at records the tick.
export const courseRegistrations = pgTable(
  "course_registrations",
  {
    ...base,
    course: text("course").notNull(),
    startDate: text("start_date").notNull(),
    fullName: text("full_name").notNull(),
    email: text("email").notNull(),
    cell: text("cell").notNull(),
    idNumber: text("id_number"),
    contactMode: text("contact_mode").notNull(),
    contactHandle: text("contact_handle"),
    qualification: text("qualification").notNull(),
    physicalAddress: text("physical_address").notNull(),
    postalAddress: text("postal_address"),
    gender: text("gender"),
    race: text("race"),
    nextOfKin: text("next_of_kin").notNull(),
    homeLanguage: text("home_language"),
    occupation: text("occupation").notNull(),
    heardFrom: text("heard_from"),
    consentAt: timestamp("consent_at", { withTimezone: true }).notNull(),
  },
  (t) => [index("course_registrations_course_idx").on(t.course, t.createdAt)],
);
