CREATE TABLE IF NOT EXISTS "csr_fund_account" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_name" text NOT NULL,
  "bank_name" text NOT NULL,
  "branch_name" text,
  "masked_account_number" varchar(40),
  "opening_balance" numeric(14, 2) DEFAULT '0' NOT NULL,
  "opening_balance_date" date NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_by" text NOT NULL REFERENCES "user"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_account_active_idx" ON "csr_fund_account" USING btree ("is_active");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "csr_fund_entry" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL REFERENCES "csr_fund_account"("id"),
  "entry_type" varchar(32) NOT NULL,
  "direction" varchar(6) NOT NULL,
  "amount" numeric(14, 2) NOT NULL,
  "transaction_date" date NOT NULL,
  "bank_reference" varchar(120),
  "source_name" text,
  "organization_id" uuid REFERENCES "organization"("id"),
  "project_id" uuid REFERENCES "project"("id"),
  "narration" text NOT NULL,
  "source_document_id" uuid REFERENCES "document"("id"),
  "reversal_of_id" uuid REFERENCES "csr_fund_entry"("id"),
  "created_by" text NOT NULL REFERENCES "user"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_entry_account_date_idx" ON "csr_fund_entry" USING btree ("account_id","transaction_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_entry_source_idx" ON "csr_fund_entry" USING btree ("organization_id","entry_type");
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "csr_fund_entry_reversal_unique" ON "csr_fund_entry" USING btree ("reversal_of_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "csr_fund_allocation" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL REFERENCES "csr_fund_account"("id"),
  "source_entry_id" uuid NOT NULL REFERENCES "csr_fund_entry"("id"),
  "project_id" uuid NOT NULL REFERENCES "project"("id"),
  "amount" numeric(14, 2) NOT NULL,
  "allocation_reference" varchar(160) NOT NULL,
  "allocation_date" date NOT NULL,
  "purpose" text NOT NULL,
  "status" varchar(16) DEFAULT 'ACTIVE' NOT NULL,
  "created_by" text NOT NULL REFERENCES "user"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_allocation_account_idx" ON "csr_fund_allocation" USING btree ("account_id","status");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_allocation_source_idx" ON "csr_fund_allocation" USING btree ("source_entry_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_allocation_project_idx" ON "csr_fund_allocation" USING btree ("project_id");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "csr_fund_release" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "allocation_id" uuid NOT NULL REFERENCES "csr_fund_allocation"("id"),
  "ledger_entry_id" uuid NOT NULL REFERENCES "csr_fund_entry"("id"),
  "instalment_number" integer NOT NULL,
  "release_date" date NOT NULL,
  "payment_reference" varchar(120) NOT NULL,
  "remarks" text,
  "created_by" text NOT NULL REFERENCES "user"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX IF NOT EXISTS "csr_fund_release_ledger_entry_unique" ON "csr_fund_release" USING btree ("ledger_entry_id");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_release_allocation_idx" ON "csr_fund_release" USING btree ("allocation_id","release_date");
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS "csr_fund_reconciliation" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL REFERENCES "csr_fund_account"("id"),
  "statement_date" date NOT NULL,
  "statement_closing_balance" numeric(14, 2) NOT NULL,
  "ledger_balance" numeric(14, 2) NOT NULL,
  "variance" numeric(14, 2) NOT NULL,
  "statement_reference" varchar(160),
  "notes" text,
  "reconciled_by" text NOT NULL REFERENCES "user"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_reconciliation_account_date_idx" ON "csr_fund_reconciliation" USING btree ("account_id","statement_date");
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "mfa_enabled" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "mfa_secret" text;
--> statement-breakpoint
ALTER TABLE "user" ADD COLUMN IF NOT EXISTS "mfa_verified_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "session" ADD COLUMN IF NOT EXISTS "mfa_completed_at" timestamp with time zone;
--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN IF NOT EXISTS "annual_turnover" numeric(14, 2);
--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN IF NOT EXISTS "average_net_profit" numeric(14, 2);
--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN IF NOT EXISTS "statutory_csr_obligation" numeric(14, 2);
--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN IF NOT EXISTS "financial_data_year" varchar(16);
--> statement-breakpoint
ALTER TABLE "organization" ADD COLUMN IF NOT EXISTS "financial_data_verified" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "financial_year" varchar(16);
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "is_historical" boolean DEFAULT false NOT NULL;
--> statement-breakpoint
ALTER TABLE "project" ADD COLUMN IF NOT EXISTS "sanction_letter_date" date;
