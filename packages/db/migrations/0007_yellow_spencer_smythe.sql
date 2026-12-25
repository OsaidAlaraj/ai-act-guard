CREATE TABLE "customer_tools" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"name" text NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "saved_reports" ADD COLUMN "tool_id" text;--> statement-breakpoint
ALTER TABLE "customer_tools" ADD CONSTRAINT "customer_tools_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "customer_tools_customer_idx" ON "customer_tools" USING btree ("customer_id");--> statement-breakpoint
ALTER TABLE "saved_reports" ADD CONSTRAINT "saved_reports_tool_id_customer_tools_id_fk" FOREIGN KEY ("tool_id") REFERENCES "public"."customer_tools"("id") ON DELETE set null ON UPDATE no action;