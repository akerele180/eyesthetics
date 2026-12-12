CREATE TYPE "public"."category" AS ENUM('eyeglasses', 'sunglasses');--> statement-breakpoint
CREATE TYPE "public"."colour_family" AS ENUM('black', 'tortoise', 'clear', 'gold', 'silver', 'pink', 'blue');--> statement-breakpoint
CREATE TYPE "public"."frame_shape" AS ENUM('rectangle', 'round', 'oval', 'cat-eye', 'aviator', 'browline');--> statement-breakpoint
CREATE TYPE "public"."product_status" AS ENUM('draft', 'active', 'archived');--> statement-breakpoint
CREATE TABLE "colourways" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"product_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"sku" text NOT NULL,
	"swatch" text NOT NULL,
	"family" "colour_family" NOT NULL,
	"material" jsonb NOT NULL,
	"brow_material" jsonb,
	"lens_tint" text,
	"lens_opacity" real,
	"stock" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "colourways_sku_unique" UNIQUE("sku"),
	CONSTRAINT "colourways_stock_nonnegative" CHECK ("colourways"."stock" >= 0),
	CONSTRAINT "colourways_swatch_hex" CHECK ("colourways"."swatch" ~ '^#[0-9a-fA-F]{6}$'),
	CONSTRAINT "colourways_lens_opacity_range" CHECK ("colourways"."lens_opacity" IS NULL OR ("colourways"."lens_opacity" >= 0 AND "colourways"."lens_opacity" <= 1))
);
--> statement-breakpoint
CREATE TABLE "lens_options" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"short_name" text NOT NULL,
	"price_kobo" integer NOT NULL,
	"pitch" text NOT NULL,
	"preview_tint" text NOT NULL,
	"preview_opacity" real NOT NULL,
	"preview_label" text NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "lens_options_price_kobo_nonnegative" CHECK ("lens_options"."price_kobo" >= 0)
);
--> statement-breakpoint
CREATE TABLE "products" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"category" "category" NOT NULL,
	"status" "product_status" DEFAULT 'draft' NOT NULL,
	"price_kobo" integer NOT NULL,
	"summary" text NOT NULL,
	"description" text NOT NULL,
	"featured" boolean DEFAULT false NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"shape" "frame_shape" NOT NULL,
	"lens_width" smallint NOT NULL,
	"bridge" smallint NOT NULL,
	"temple_length" smallint NOT NULL,
	"lens_height" smallint NOT NULL,
	"rim_width" real NOT NULL,
	"rim_depth" real NOT NULL,
	"wrap" real DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "products_price_kobo_nonnegative" CHECK ("products"."price_kobo" >= 0),
	CONSTRAINT "products_sizes_positive" CHECK ("products"."lens_width" > 0 AND "products"."bridge" > 0 AND "products"."temple_length" > 0 AND "products"."lens_height" > 0)
);
--> statement-breakpoint
ALTER TABLE "colourways" ADD CONSTRAINT "colourways_product_id_products_id_fk" FOREIGN KEY ("product_id") REFERENCES "public"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "colourways_product_slug_key" ON "colourways" USING btree ("product_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "products_category_slug_key" ON "products" USING btree ("category","slug");--> statement-breakpoint
CREATE INDEX "products_status_category_idx" ON "products" USING btree ("status","category");