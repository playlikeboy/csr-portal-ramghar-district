ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "body" text;
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "body_hi" text;
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "image_url" text;
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "image_storage_key" text;
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "image_mime_type" varchar(100);
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "attachment_url" text;
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "attachment_storage_key" text;
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "attachment_file_name" text;
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "attachment_mime_type" varchar(100);
--> statement-breakpoint
ALTER TABLE "news_item" ADD COLUMN IF NOT EXISTS "attachment_size_bytes" integer;
