CREATE TABLE "mail_notices" (
	"key" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"customer_id" text,
	"sent_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "site_edits" (
	"id" serial PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"page" text NOT NULL,
	"action" text NOT NULL,
	"author" text NOT NULL,
	"detail" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "law_notices_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "law_notices_version" text;--> statement-breakpoint
ALTER TABLE "customers" ADD COLUMN "unsubscribe_token" text;--> statement-breakpoint
ALTER TABLE "mail_notices" ADD CONSTRAINT "mail_notices_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mail_notices_kind_idx" ON "mail_notices" USING btree ("kind","sent_at");--> statement-breakpoint
ALTER TABLE "customers" ADD CONSTRAINT "customers_unsubscribe_token_unique" UNIQUE("unsubscribe_token");