CREATE TABLE "notification_service"."stock_alerts" (
	"product_id" text NOT NULL,
	"customer_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "stock_alerts_product_id_customer_id_pk" PRIMARY KEY("product_id","customer_id")
);
--> statement-breakpoint
CREATE INDEX "stock_alerts_customer_idx" ON "notification_service"."stock_alerts" USING btree ("customer_id");