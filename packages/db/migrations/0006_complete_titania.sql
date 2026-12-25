CREATE TABLE "help_cases" (
	"id" text PRIMARY KEY NOT NULL,
	"customer_id" text NOT NULL,
	"report_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"company" text NOT NULL,
	"tool" text NOT NULL,
	"document_type" text NOT NULL,
	"note" text NOT NULL,
	"input" text NOT NULL,
	"status" text DEFAULT 'new' NOT NULL,
	"accepted_by" text,
	"delivered_at" timestamp with time zone,
	"notified_at" timestamp with time zone,
	"files_removed_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "help_files" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" serial NOT NULL,
	"case_id" text NOT NULL,
	"uploaded_by" text NOT NULL,
	"uploader" text DEFAULT '' NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"bytes" integer NOT NULL,
	"data" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "help_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"seq" serial NOT NULL,
	"case_id" text NOT NULL,
	"author" text NOT NULL,
	"author_name" text DEFAULT '' NOT NULL,
	"body" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "help_cases" ADD CONSTRAINT "help_cases_customer_id_customers_id_fk" FOREIGN KEY ("customer_id") REFERENCES "public"."customers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_files" ADD CONSTRAINT "help_files_case_id_help_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."help_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "help_messages" ADD CONSTRAINT "help_messages_case_id_help_cases_id_fk" FOREIGN KEY ("case_id") REFERENCES "public"."help_cases"("id") ON DELETE cascade ON UPDATE no action;