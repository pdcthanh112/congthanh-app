CREATE TABLE "catalog_service"."banners" (
	"id" bigint PRIMARY KEY NOT NULL,
	"title" varchar(120) NOT NULL,
	"image_url" varchar(1500) NOT NULL,
	"link_url" varchar(1500),
	"sort_order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"starts_at" timestamp with time zone,
	"ends_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"version" integer DEFAULT 0 NOT NULL,
	CONSTRAINT "banners_title_chk" CHECK (length(btrim(title)) > 0),
	CONSTRAINT "banners_sort_order_chk" CHECK (sort_order >= 0),
	CONSTRAINT "banners_ends_after_starts_chk" CHECK (ends_at IS NULL OR starts_at IS NULL OR ends_at > starts_at)
);
--> statement-breakpoint
CREATE INDEX "banners_active_sort_order_idx" ON "catalog_service"."banners" USING btree ("active","sort_order");