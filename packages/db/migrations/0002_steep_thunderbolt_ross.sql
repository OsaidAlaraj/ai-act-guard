CREATE TABLE "assessments" (
	"id" text PRIMARY KEY NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"last_seen_at" timestamp with time zone DEFAULT now() NOT NULL,
	"seen" integer DEFAULT 1 NOT NULL,
	"company" text NOT NULL,
	"tool" text NOT NULL,
	"link" text NOT NULL,
	"role" text NOT NULL,
	"level" text NOT NULL,
	"high_stakes" boolean NOT NULL,
	"applies" integer NOT NULL,
	"cannot_tell" integer NOT NULL,
	"does_not_apply" integer NOT NULL,
	"reasons" jsonb NOT NULL,
	"input" text NOT NULL
);
