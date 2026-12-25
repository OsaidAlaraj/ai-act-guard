CREATE TABLE "report_todos" (
	"customer_id" text NOT NULL,
	"report_id" text NOT NULL,
	"todo_key" text NOT NULL,
	"owner" text,
	"due" date,
	"status" text DEFAULT 'open' NOT NULL,
	"note" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "report_todos_customer_id_report_id_todo_key_pk" PRIMARY KEY("customer_id","report_id","todo_key")
);
--> statement-breakpoint
ALTER TABLE "report_todos" ADD CONSTRAINT "report_todos_report_fk" FOREIGN KEY ("customer_id","report_id") REFERENCES "public"."saved_reports"("customer_id","id") ON DELETE cascade ON UPDATE no action;