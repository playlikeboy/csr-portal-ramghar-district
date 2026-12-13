CREATE TABLE "csr_fund_account" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_name" text NOT NULL,
  "bank_name" text NOT NULL,
  "branch_name" text,
  "masked_account_number" varchar(40),
  "opening_balance" numeric(16, 2) DEFAULT '0' NOT NULL,
  "opening_balance_date" date NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_by" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "csr_fund_account_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id")
);
--> statement-breakpoint
CREATE INDEX "csr_fund_account_active_idx" ON "csr_fund_account" USING btree ("is_active");
--> statement-breakpoint
CREATE TABLE "csr_fund_entry" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL,
  "entry_type" varchar(32) NOT NULL,
  "direction" varchar(6) NOT NULL,
  "amount" numeric(16, 2) NOT NULL,
  "transaction_date" date NOT NULL,
  "bank_reference" varchar(120),
  "source_name" text,
  "organization_id" uuid,
  "project_id" uuid,
  "narration" text NOT NULL,
  "source_document_id" uuid,
  "reversal_of_id" uuid,
  "created_by" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "csr_fund_entry_account_id_csr_fund_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "csr_fund_account"("id"),
  CONSTRAINT "csr_fund_entry_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("id"),
  CONSTRAINT "csr_fund_entry_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "project"("id"),
  CONSTRAINT "csr_fund_entry_source_document_id_document_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "document"("id"),
  CONSTRAINT "csr_fund_entry_reversal_of_id_csr_fund_entry_id_fk" FOREIGN KEY ("reversal_of_id") REFERENCES "csr_fund_entry"("id"),
  CONSTRAINT "csr_fund_entry_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id")
);
--> statement-breakpoint
CREATE INDEX "csr_fund_entry_account_date_idx" ON "csr_fund_entry" USING btree ("account_id","transaction_date");
--> statement-breakpoint
CREATE INDEX "csr_fund_entry_source_idx" ON "csr_fund_entry" USING btree ("organization_id","entry_type");
--> statement-breakpoint
CREATE UNIQUE INDEX "csr_fund_entry_reversal_unique" ON "csr_fund_entry" USING btree ("reversal_of_id");
--> statement-breakpoint
CREATE TABLE "csr_fund_allocation" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL,
  "source_entry_id" uuid NOT NULL,
  "project_id" uuid NOT NULL,
  "amount" numeric(16, 2) NOT NULL,
  "allocation_reference" varchar(160) NOT NULL,
  "allocation_date" date NOT NULL,
  "purpose" text NOT NULL,
  "status" varchar(16) DEFAULT 'ACTIVE' NOT NULL,
  "created_by" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "csr_fund_allocation_account_id_csr_fund_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "csr_fund_account"("id"),
  CONSTRAINT "csr_fund_allocation_source_entry_id_csr_fund_entry_id_fk" FOREIGN KEY ("source_entry_id") REFERENCES "csr_fund_entry"("id"),
  CONSTRAINT "csr_fund_allocation_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "project"("id"),
  CONSTRAINT "csr_fund_allocation_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id")
);
--> statement-breakpoint
CREATE INDEX "csr_fund_allocation_account_idx" ON "csr_fund_allocation" USING btree ("account_id","status");
--> statement-breakpoint
CREATE INDEX "csr_fund_allocation_source_idx" ON "csr_fund_allocation" USING btree ("source_entry_id");
--> statement-breakpoint
CREATE INDEX "csr_fund_allocation_project_idx" ON "csr_fund_allocation" USING btree ("project_id");
--> statement-breakpoint
CREATE TABLE "csr_fund_release" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "allocation_id" uuid NOT NULL,
  "ledger_entry_id" uuid NOT NULL,
  "instalment_number" integer NOT NULL,
  "release_date" date NOT NULL,
  "payment_reference" varchar(120) NOT NULL,
  "remarks" text,
  "created_by" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "csr_fund_release_allocation_id_csr_fund_allocation_id_fk" FOREIGN KEY ("allocation_id") REFERENCES "csr_fund_allocation"("id"),
  CONSTRAINT "csr_fund_release_ledger_entry_id_csr_fund_entry_id_fk" FOREIGN KEY ("ledger_entry_id") REFERENCES "csr_fund_entry"("id"),
  CONSTRAINT "csr_fund_release_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "user"("id")
);
--> statement-breakpoint
CREATE UNIQUE INDEX "csr_fund_release_ledger_entry_unique" ON "csr_fund_release" USING btree ("ledger_entry_id");
--> statement-breakpoint
CREATE INDEX "csr_fund_release_allocation_idx" ON "csr_fund_release" USING btree ("allocation_id","release_date");
--> statement-breakpoint
CREATE TABLE "csr_fund_reconciliation" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "account_id" uuid NOT NULL,
  "statement_date" date NOT NULL,
  "statement_closing_balance" numeric(16, 2) NOT NULL,
  "ledger_balance" numeric(16, 2) NOT NULL,
  "variance" numeric(16, 2) NOT NULL,
  "statement_reference" varchar(160),
  "notes" text,
  "reconciled_by" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL,
  CONSTRAINT "csr_fund_reconciliation_account_id_csr_fund_account_id_fk" FOREIGN KEY ("account_id") REFERENCES "csr_fund_account"("id"),
  CONSTRAINT "csr_fund_reconciliation_reconciled_by_user_id_fk" FOREIGN KEY ("reconciled_by") REFERENCES "user"("id")
);
--> statement-breakpoint
CREATE INDEX "csr_fund_reconciliation_account_date_idx" ON "csr_fund_reconciliation" USING btree ("account_id","statement_date");
