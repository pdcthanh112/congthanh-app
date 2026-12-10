CREATE TYPE "review_service"."answer_role" AS ENUM('SELLER', 'STAFF', 'CUSTOMER');--> statement-breakpoint
CREATE TABLE "review_service"."answers" (
	"id" bigint PRIMARY KEY NOT NULL,
	"question_id" bigint NOT NULL,
	"author_id" text NOT NULL,
	"author_name" varchar(120) NOT NULL,
	"role" "review_service"."answer_role" NOT NULL,
	"verified_buyer" boolean DEFAULT false NOT NULL,
	"content" varchar(2000) NOT NULL,
	"status" "review_service"."review_status" DEFAULT 'PUBLISHED' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "review_service"."questions" (
	"id" bigint PRIMARY KEY NOT NULL,
	"product_id" text NOT NULL,
	"customer_id" text NOT NULL,
	"author_name" varchar(120) NOT NULL,
	"content" varchar(1000) NOT NULL,
	"status" "review_service"."review_status" DEFAULT 'PUBLISHED' NOT NULL,
	"answer_count" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "questions_answer_count_non_negative" CHECK ("review_service"."questions"."answer_count" >= 0)
);
--> statement-breakpoint
ALTER TABLE "review_service"."answers" ADD CONSTRAINT "answers_question_id_questions_id_fk" FOREIGN KEY ("question_id") REFERENCES "review_service"."questions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "answers_question_idx" ON "review_service"."answers" USING btree ("question_id","created_at");--> statement-breakpoint
CREATE INDEX "questions_product_recent_idx" ON "review_service"."questions" USING btree ("product_id","status","created_at");