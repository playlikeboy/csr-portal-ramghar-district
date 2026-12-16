CREATE TABLE IF NOT EXISTS "gallery_item" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" text NOT NULL,
  "title_hi" text,
  "caption" text,
  "caption_hi" text,
  "category" varchar(40) DEFAULT 'DISTRICT' NOT NULL,
  "block_name" text,
  "image_url" text,
  "storage_key" text,
  "mime_type" varchar(100),
  "source_credit" text,
  "cta_href" text,
  "show_in_hero" boolean DEFAULT false NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "is_published" boolean DEFAULT true NOT NULL,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_by" text REFERENCES "user"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "gallery_published_order_idx" ON "gallery_item" USING btree ("is_published","show_in_hero","sort_order");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "award_entry" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" text NOT NULL,
  "title_hi" text,
  "award_year" varchar(16) NOT NULL,
  "category" varchar(80) NOT NULL,
  "recipient_name" text NOT NULL,
  "project_title" text,
  "block_name" text,
  "summary" text NOT NULL,
  "summary_hi" text,
  "citation_ref" varchar(120),
  "is_published" boolean DEFAULT true NOT NULL,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_by" text REFERENCES "user"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "award_year_published_idx" ON "award_entry" USING btree ("award_year","is_published");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "news_item" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" text NOT NULL,
  "title_hi" text,
  "category" varchar(40) DEFAULT 'UPDATE' NOT NULL,
  "summary" text NOT NULL,
  "summary_hi" text,
  "published_date" date NOT NULL,
  "reference_code" varchar(80),
  "link_url" text,
  "is_pinned" boolean DEFAULT false NOT NULL,
  "is_published" boolean DEFAULT true NOT NULL,
  "is_demo" boolean DEFAULT false NOT NULL,
  "created_by" text REFERENCES "user"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "news_published_date_idx" ON "news_item" USING btree ("is_published","is_pinned","published_date");
