CREATE TABLE IF NOT EXISTS "csr_fund_submission" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "organization_id" uuid NOT NULL REFERENCES "organization"("id"),
  "project_id" uuid REFERENCES "project"("id"),
  "account_id" uuid REFERENCES "csr_fund_account"("id"),
  "amount" numeric(16, 2) NOT NULL,
  "transaction_date" date NOT NULL,
  "financial_year" varchar(16),
  "payment_mode" varchar(32) DEFAULT 'RTGS_NEFT' NOT NULL,
  "bank_reference" varchar(120) NOT NULL,
  "remitter_bank" text,
  "narration" text NOT NULL,
  "source_document_id" uuid REFERENCES "document"("id"),
  "status" varchar(24) DEFAULT 'PENDING' NOT NULL,
  "submitted_by" text NOT NULL REFERENCES "user"("id"),
  "reviewed_by" text REFERENCES "user"("id"),
  "reviewed_at" timestamp with time zone,
  "review_comment" text,
  "ledger_entry_id" uuid REFERENCES "csr_fund_entry"("id"),
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_submission_org_idx" ON "csr_fund_submission" USING btree ("organization_id","status","transaction_date");
--> statement-breakpoint
CREATE INDEX IF NOT EXISTS "csr_fund_submission_status_idx" ON "csr_fund_submission" USING btree ("status","created_at");
