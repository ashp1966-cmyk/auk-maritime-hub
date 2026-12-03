CREATE EXTENSION IF NOT EXISTS pg_trgm;--> statement-breakpoint
ALTER TABLE "rfqs" ADD COLUMN "published_at" timestamp with time zone;--> statement-breakpoint
CREATE INDEX "orgs_name_trgm_idx" ON "orgs" USING gin ("name" gin_trgm_ops);--> statement-breakpoint
CREATE INDEX "supplier_profiles_summary_trgm_idx" ON "supplier_profiles" USING gin ("summary" gin_trgm_ops);