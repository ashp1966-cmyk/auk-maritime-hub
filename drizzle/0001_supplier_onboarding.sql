ALTER TYPE "public"."supplier_status" ADD VALUE 'draft' BEFORE 'pending';--> statement-breakpoint
CREATE TABLE "supplier_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"org_id" uuid NOT NULL,
	"category_id" uuid NOT NULL
);
--> statement-breakpoint
ALTER TABLE "supplier_profiles" ADD COLUMN "consent_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "supplier_profiles" ADD COLUMN "submitted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "supplier_profiles" ADD COLUMN "decision_reason" text;--> statement-breakpoint
ALTER TABLE "verification_docs" ADD COLUMN "rejection_reason" text;--> statement-breakpoint
ALTER TABLE "supplier_categories" ADD CONSTRAINT "supplier_categories_org_id_orgs_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."orgs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supplier_categories" ADD CONSTRAINT "supplier_categories_category_id_categories_id_fk" FOREIGN KEY ("category_id") REFERENCES "public"."categories"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "supplier_categories_org_category_idx" ON "supplier_categories" USING btree ("org_id","category_id");--> statement-breakpoint
CREATE INDEX "supplier_categories_category_idx" ON "supplier_categories" USING btree ("category_id");