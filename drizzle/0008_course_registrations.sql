CREATE TABLE "course_registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"course" text NOT NULL,
	"start_date" text NOT NULL,
	"full_name" text NOT NULL,
	"email" text NOT NULL,
	"cell" text NOT NULL,
	"id_number" text,
	"contact_mode" text NOT NULL,
	"contact_handle" text,
	"qualification" text NOT NULL,
	"physical_address" text NOT NULL,
	"postal_address" text,
	"gender" text,
	"race" text,
	"next_of_kin" text NOT NULL,
	"home_language" text,
	"occupation" text NOT NULL,
	"heard_from" text,
	"consent_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE INDEX "course_registrations_course_idx" ON "course_registrations" USING btree ("course","created_at");
