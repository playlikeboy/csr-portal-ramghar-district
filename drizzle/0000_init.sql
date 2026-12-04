CREATE TYPE "public"."admin_unit_type" AS ENUM('DISTRICT', 'BLOCK', 'PANCHAYAT', 'VILLAGE');--> statement-breakpoint
CREATE TYPE "public"."document_classification" AS ENUM('PUBLIC', 'INTERNAL', 'RESTRICTED');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('DPR', 'TECHNICAL_ESTIMATE', 'APPROVAL_ORDER', 'MOU', 'PROGRESS_EVIDENCE', 'PHOTOGRAPH', 'FINANCIAL_STATEMENT', 'REGISTRATION_CERTIFICATE', 'IMPACT_REPORT', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."financial_status" AS ENUM('SUBMITTED', 'ACCEPTED', 'RETURNED', 'VERIFIED');--> statement-breakpoint
CREATE TYPE "public"."interest_status" AS ENUM('NEW', 'ACKNOWLEDGED', 'MEETING_SCHEDULED', 'DUE_DILIGENCE', 'CONVERTED', 'CLOSED');--> statement-breakpoint
CREATE TYPE "public"."milestone_status" AS ENUM('NOT_STARTED', 'IN_PROGRESS', 'AT_RISK', 'DELAYED', 'COMPLETED');--> statement-breakpoint
CREATE TYPE "public"."email_status" AS ENUM('NOT_APPLICABLE', 'NOT_CONFIGURED', 'QUEUED', 'SENT', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."organization_kind" AS ENUM('CORPORATE', 'IMPLEMENTING_AGENCY');--> statement-breakpoint
CREATE TYPE "public"."organization_type" AS ENUM('CORPORATE', 'PSU', 'FOUNDATION', 'NGO', 'TRUST', 'SECTION_8_COMPANY', 'OTHER');--> statement-breakpoint
CREATE TYPE "public"."partnership_status" AS ENUM('DRAFT', 'ACTIVE', 'COMPLETED', 'TERMINATED');--> statement-breakpoint
CREATE TYPE "public"."project_status" AS ENUM('DRAFT', 'SUBMITTED', 'UNDER_REVIEW', 'CHANGES_REQUESTED', 'RECOMMENDED', 'APPROVED_FOR_LISTING', 'PUBLISHED', 'INTEREST_RECEIVED', 'PARTNERSHIP_IN_PROGRESS', 'PARTNERSHIP_FORMALIZED', 'IMPLEMENTATION', 'DELAYED', 'COMPLETED', 'CLOSED', 'REJECTED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."readiness_status" AS ENUM('CONCEPT', 'DPR_IN_PREPARATION', 'DPR_READY', 'SITE_READY', 'REVIEW_NEEDED');--> statement-breakpoint
CREATE TYPE "public"."review_decision" AS ENUM('PENDING', 'RECOMMEND', 'RETURN', 'APPROVE', 'REJECT', 'COMMENT');--> statement-breakpoint
CREATE TYPE "public"."review_level" AS ENUM('DEPARTMENT', 'NODAL', 'COMPETENT_AUTHORITY');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('PUBLIC', 'CORPORATE_USER', 'IMPLEMENTING_AGENCY_USER', 'DEPARTMENT_SUBMITTER', 'DEPARTMENT_REVIEWER', 'DISTRICT_CSR_NODAL_OFFICER', 'COMPETENT_AUTHORITY', 'SYSTEM_ADMIN', 'AUDITOR_READ_ONLY');--> statement-breakpoint
CREATE TYPE "public"."sector" AS ENUM('EDUCATION', 'HEALTHCARE', 'NUTRITION', 'WATER_SANITATION', 'ENVIRONMENT', 'LIVELIHOODS', 'WOMEN_EMPOWERMENT', 'SPORTS', 'RURAL_DEVELOPMENT');--> statement-breakpoint
CREATE TYPE "public"."update_status" AS ENUM('SUBMITTED', 'ACCEPTED', 'RETURNED', 'FLAGGED');--> statement-breakpoint
CREATE TYPE "public"."verification_status" AS ENUM('PENDING', 'IN_REVIEW', 'VERIFIED', 'REJECTED', 'EXPIRED');--> statement-breakpoint
CREATE TABLE "account" (
	"id" text PRIMARY KEY NOT NULL,
	"account_id" text NOT NULL,
	"provider_id" text NOT NULL,
	"user_id" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"id_token" text,
	"access_token_expires_at" timestamp with time zone,
	"refresh_token_expires_at" timestamp with time zone,
	"scope" text,
	"password" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "administrative_unit" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unit_type" "admin_unit_type" NOT NULL,
	"official_code" varchar(40),
	"name" text NOT NULL,
	"name_hi" text,
	"parent_id" uuid,
	"centroid_lat" double precision,
	"centroid_lng" double precision,
	"is_verified" boolean DEFAULT false NOT NULL,
	"source" text,
	"effective_from" date,
	"effective_to" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "audit_event" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"actor_user_id" text,
	"actor_role" "role",
	"action" varchar(80) NOT NULL,
	"target_type" varchar(40) NOT NULL,
	"target_id" text,
	"summary" text,
	"before_data" jsonb,
	"after_data" jsonb,
	"ip_address" text,
	"user_agent" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "contact_message" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"organization" text,
	"subject" varchar(40) NOT NULL,
	"message" text NOT NULL,
	"status" varchar(20) DEFAULT 'NEW' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "department" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"official_code" varchar(40),
	"name" text NOT NULL,
	"short_name" varchar(40),
	"description" text,
	"nodal_contact_user_id" text,
	"active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "department_official_code_unique" UNIQUE("official_code")
);
--> statement-breakpoint
CREATE TABLE "document" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid,
	"organization_id" uuid,
	"document_type" "document_type" NOT NULL,
	"title" text NOT NULL,
	"classification" "document_classification" DEFAULT 'INTERNAL' NOT NULL,
	"storage_key" text NOT NULL,
	"file_name" text NOT NULL,
	"mime_type" varchar(120) NOT NULL,
	"size_bytes" integer NOT NULL,
	"sha256" varchar(64),
	"version" integer DEFAULT 1 NOT NULL,
	"supersedes_id" uuid,
	"uploaded_by" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "financial_report" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"organization_id" uuid,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"csr_commitment" numeric(16, 2),
	"funds_released" numeric(16, 2),
	"expenditure_reported" numeric(16, 2),
	"expenditure_verified" numeric(16, 2),
	"other_scheme_funding" numeric(16, 2),
	"other_scheme_name" text,
	"currency" varchar(3) DEFAULT 'INR' NOT NULL,
	"source_document_id" uuid,
	"status" "financial_status" DEFAULT 'SUBMITTED' NOT NULL,
	"submitted_by" text,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"review_comment" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "impact_indicator" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"name" text NOT NULL,
	"definition" text NOT NULL,
	"unit" varchar(40) NOT NULL,
	"baseline" numeric(14, 2),
	"target" numeric(14, 2),
	"methodology" text NOT NULL,
	"frequency" varchar(20) DEFAULT 'QUARTERLY' NOT NULL,
	"disaggregation" text,
	"source" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "impact_observation" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"indicator_id" uuid NOT NULL,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"actual_value" numeric(14, 2) NOT NULL,
	"measurement_method" text,
	"evidence_document_id" uuid,
	"evidence_source" text,
	"reported_by" text,
	"reviewed_by" text,
	"review_status" "update_status" DEFAULT 'SUBMITTED' NOT NULL,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "interest_activity" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"interest_id" uuid NOT NULL,
	"activity_type" varchar(30) NOT NULL,
	"occurred_on" date NOT NULL,
	"participants" text,
	"summary" text NOT NULL,
	"next_action" text,
	"actor_user_id" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "milestone" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"title" text NOT NULL,
	"deliverable" text,
	"owner_organization_id" uuid,
	"due_date" date NOT NULL,
	"status" "milestone_status" DEFAULT 'NOT_STARTED' NOT NULL,
	"progress_percent" integer DEFAULT 0 NOT NULL,
	"completed_at" timestamp with time zone,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notification" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" text NOT NULL,
	"event_type" varchar(60) NOT NULL,
	"title" text NOT NULL,
	"body" text,
	"href" text,
	"read_at" timestamp with time zone,
	"email_status" "email_status" DEFAULT 'NOT_APPLICABLE' NOT NULL,
	"email_error" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"kind" "organization_kind" NOT NULL,
	"organization_type" "organization_type" NOT NULL,
	"legal_name" text NOT NULL,
	"display_name" text,
	"cin" varchar(30),
	"crn" varchar(30),
	"registration_reference" text,
	"pan" varchar(12),
	"registered_address" text,
	"website" text,
	"csr_contact_name" text,
	"csr_contact_email" text,
	"csr_contact_phone" text,
	"sectors_of_interest" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"block_preferences" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"annual_csr_programme" text,
	"experience_summary" text,
	"past_projects" text,
	"year_established" integer,
	"verification_status" "verification_status" DEFAULT 'PENDING' NOT NULL,
	"verification_source" text,
	"verification_notes" text,
	"verified_at" timestamp with time zone,
	"verified_by" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organization_member" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"user_id" text NOT NULL,
	"member_role" varchar(30) DEFAULT 'MEMBER' NOT NULL,
	"is_authorized_contact" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partner_interest" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"contact_user_id" text NOT NULL,
	"interest_scope" text NOT NULL,
	"proposed_support" text,
	"indicative_amount" numeric(16, 2),
	"status" "interest_status" DEFAULT 'NEW' NOT NULL,
	"assigned_user_id" text,
	"next_action" text,
	"next_action_due" date,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partnership" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"interest_id" uuid,
	"agreement_reference" text NOT NULL,
	"effective_date" date NOT NULL,
	"end_date" date,
	"responsibilities" text,
	"reporting_schedule" varchar(40) DEFAULT 'QUARTERLY' NOT NULL,
	"status" "partnership_status" DEFAULT 'DRAFT' NOT NULL,
	"recorded_by" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "partnership_party" (
	"partnership_id" uuid NOT NULL,
	"organization_id" uuid NOT NULL,
	"party_role" varchar(30) NOT NULL,
	CONSTRAINT "partnership_party_partnership_id_organization_id_pk" PRIMARY KEY("partnership_id","organization_id")
);
--> statement-breakpoint
CREATE TABLE "permission" (
	"key" varchar(80) PRIMARY KEY NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "progress_update" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"milestone_id" uuid,
	"organization_id" uuid,
	"period_start" date NOT NULL,
	"period_end" date NOT NULL,
	"narrative" text NOT NULL,
	"physical_progress_value" numeric(14, 2),
	"physical_progress_unit" text,
	"milestone_progress_percent" integer,
	"status" "update_status" DEFAULT 'SUBMITTED' NOT NULL,
	"submitted_by" text NOT NULL,
	"reviewed_by" text,
	"reviewed_at" timestamp with time zone,
	"review_comment" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reference_number" varchar(40) NOT NULL,
	"slug" varchar(160) NOT NULL,
	"title" text NOT NULL,
	"sector" "sector" NOT NULL,
	"subsector" text,
	"department_id" uuid NOT NULL,
	"owner_user_id" text,
	"reviewer_user_id" text,
	"need_statement" text NOT NULL,
	"objectives" text,
	"proposed_intervention" text,
	"description" text,
	"district" text DEFAULT 'Ramgarh' NOT NULL,
	"block_id" uuid NOT NULL,
	"panchayat" text,
	"village" text,
	"location_description" text,
	"latitude" double precision,
	"longitude" double precision,
	"is_location_sensitive" boolean DEFAULT false NOT NULL,
	"target_beneficiaries" integer,
	"beneficiary_definition" text,
	"beneficiary_methodology" text,
	"estimated_budget" numeric(16, 2) NOT NULL,
	"approved_budget" numeric(16, 2),
	"estimate_date" date,
	"duration_months" integer,
	"start_date" date,
	"expected_completion_date" date,
	"readiness_status" "readiness_status" DEFAULT 'CONCEPT' NOT NULL,
	"expected_outputs" text,
	"expected_outcomes" text,
	"environmental_considerations" text,
	"operation_maintenance_plan" text,
	"scheme_convergence" text,
	"status" "project_status" DEFAULT 'DRAFT' NOT NULL,
	"approval_reference" text,
	"approved_at" timestamp with time zone,
	"approved_by" text,
	"published_at" timestamp with time zone,
	"cover_image_url" text,
	"is_demo" boolean DEFAULT false NOT NULL,
	"deleted_at" timestamp with time zone,
	"created_by" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_reference_number_unique" UNIQUE("reference_number"),
	CONSTRAINT "project_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "project_bookmark" (
	"user_id" text NOT NULL,
	"project_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "project_bookmark_user_id_project_id_pk" PRIMARY KEY("user_id","project_id")
);
--> statement-breakpoint
CREATE TABLE "project_review" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"review_level" "review_level" NOT NULL,
	"reviewer_user_id" text NOT NULL,
	"decision" "review_decision" NOT NULL,
	"comments" text,
	"is_internal" boolean DEFAULT true NOT NULL,
	"decision_reference" text,
	"decided_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "project_status_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"project_id" uuid NOT NULL,
	"from_status" "project_status",
	"to_status" "project_status" NOT NULL,
	"actor_user_id" text,
	"actor_role" "role",
	"reason" text,
	"reference" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "rate_limit" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"count" integer NOT NULL,
	"last_request" numeric NOT NULL,
	CONSTRAINT "rate_limit_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "role_definition" (
	"key" "role" PRIMARY KEY NOT NULL,
	"label" text NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "role_permission" (
	"role" "role" NOT NULL,
	"permission" varchar(80) NOT NULL,
	CONSTRAINT "role_permission_role_permission_pk" PRIMARY KEY("role","permission")
);
--> statement-breakpoint
CREATE TABLE "session" (
	"id" text PRIMARY KEY NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"token" text NOT NULL,
	"ip_address" text,
	"user_agent" text,
	"user_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "session_token_unique" UNIQUE("token")
);
--> statement-breakpoint
CREATE TABLE "system_setting" (
	"key" varchar(80) PRIMARY KEY NOT NULL,
	"value" jsonb NOT NULL,
	"description" text,
	"updated_by" text,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"email_verified" boolean DEFAULT false NOT NULL,
	"image" text,
	"role" "role" DEFAULT 'CORPORATE_USER' NOT NULL,
	"designation" text,
	"phone" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"department_id" uuid,
	"organization_id" uuid,
	"has_seen_guide" boolean DEFAULT false NOT NULL,
	"last_login_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "verification" (
	"id" text PRIMARY KEY NOT NULL,
	"identifier" text NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "account" ADD CONSTRAINT "account_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "administrative_unit" ADD CONSTRAINT "administrative_unit_parent_id_administrative_unit_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."administrative_unit"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_supersedes_id_document_id_fk" FOREIGN KEY ("supersedes_id") REFERENCES "public"."document"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "document" ADD CONSTRAINT "document_uploaded_by_user_id_fk" FOREIGN KEY ("uploaded_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_report" ADD CONSTRAINT "financial_report_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_report" ADD CONSTRAINT "financial_report_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_report" ADD CONSTRAINT "financial_report_source_document_id_document_id_fk" FOREIGN KEY ("source_document_id") REFERENCES "public"."document"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_report" ADD CONSTRAINT "financial_report_submitted_by_user_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_report" ADD CONSTRAINT "financial_report_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impact_indicator" ADD CONSTRAINT "impact_indicator_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impact_observation" ADD CONSTRAINT "impact_observation_indicator_id_impact_indicator_id_fk" FOREIGN KEY ("indicator_id") REFERENCES "public"."impact_indicator"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impact_observation" ADD CONSTRAINT "impact_observation_evidence_document_id_document_id_fk" FOREIGN KEY ("evidence_document_id") REFERENCES "public"."document"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impact_observation" ADD CONSTRAINT "impact_observation_reported_by_user_id_fk" FOREIGN KEY ("reported_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "impact_observation" ADD CONSTRAINT "impact_observation_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interest_activity" ADD CONSTRAINT "interest_activity_interest_id_partner_interest_id_fk" FOREIGN KEY ("interest_id") REFERENCES "public"."partner_interest"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "interest_activity" ADD CONSTRAINT "interest_activity_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestone" ADD CONSTRAINT "milestone_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestone" ADD CONSTRAINT "milestone_owner_organization_id_organization_id_fk" FOREIGN KEY ("owner_organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notification" ADD CONSTRAINT "notification_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization" ADD CONSTRAINT "organization_verified_by_user_id_fk" FOREIGN KEY ("verified_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "organization_member" ADD CONSTRAINT "organization_member_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_interest" ADD CONSTRAINT "partner_interest_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_interest" ADD CONSTRAINT "partner_interest_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_interest" ADD CONSTRAINT "partner_interest_contact_user_id_user_id_fk" FOREIGN KEY ("contact_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partner_interest" ADD CONSTRAINT "partner_interest_assigned_user_id_user_id_fk" FOREIGN KEY ("assigned_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partnership" ADD CONSTRAINT "partnership_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partnership" ADD CONSTRAINT "partnership_interest_id_partner_interest_id_fk" FOREIGN KEY ("interest_id") REFERENCES "public"."partner_interest"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partnership" ADD CONSTRAINT "partnership_recorded_by_user_id_fk" FOREIGN KEY ("recorded_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partnership_party" ADD CONSTRAINT "partnership_party_partnership_id_partnership_id_fk" FOREIGN KEY ("partnership_id") REFERENCES "public"."partnership"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partnership_party" ADD CONSTRAINT "partnership_party_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_update" ADD CONSTRAINT "progress_update_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_update" ADD CONSTRAINT "progress_update_milestone_id_milestone_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestone"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_update" ADD CONSTRAINT "progress_update_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_update" ADD CONSTRAINT "progress_update_submitted_by_user_id_fk" FOREIGN KEY ("submitted_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progress_update" ADD CONSTRAINT "progress_update_reviewed_by_user_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_department_id_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."department"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_owner_user_id_user_id_fk" FOREIGN KEY ("owner_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_reviewer_user_id_user_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_block_id_administrative_unit_id_fk" FOREIGN KEY ("block_id") REFERENCES "public"."administrative_unit"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_approved_by_user_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project" ADD CONSTRAINT "project_created_by_user_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_bookmark" ADD CONSTRAINT "project_bookmark_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_bookmark" ADD CONSTRAINT "project_bookmark_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_review" ADD CONSTRAINT "project_review_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_review" ADD CONSTRAINT "project_review_reviewer_user_id_user_id_fk" FOREIGN KEY ("reviewer_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_status_history" ADD CONSTRAINT "project_status_history_project_id_project_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."project"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "project_status_history" ADD CONSTRAINT "project_status_history_actor_user_id_user_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."user"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_role_role_definition_key_fk" FOREIGN KEY ("role") REFERENCES "public"."role_definition"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_permission_permission_key_fk" FOREIGN KEY ("permission") REFERENCES "public"."permission"("key") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session" ADD CONSTRAINT "session_user_id_user_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."user"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_department_id_department_id_fk" FOREIGN KEY ("department_id") REFERENCES "public"."department"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user" ADD CONSTRAINT "user_organization_id_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organization"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "account_user_idx" ON "account" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "admin_unit_parent_idx" ON "administrative_unit" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "admin_unit_type_idx" ON "administrative_unit" USING btree ("unit_type");--> statement-breakpoint
CREATE INDEX "audit_target_idx" ON "audit_event" USING btree ("target_type","target_id");--> statement-breakpoint
CREATE INDEX "audit_created_idx" ON "audit_event" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "audit_actor_idx" ON "audit_event" USING btree ("actor_user_id");--> statement-breakpoint
CREATE INDEX "doc_project_idx" ON "document" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "doc_org_idx" ON "document" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "fin_project_idx" ON "financial_report" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "indicator_project_idx" ON "impact_indicator" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "obs_indicator_idx" ON "impact_observation" USING btree ("indicator_id");--> statement-breakpoint
CREATE INDEX "activity_interest_idx" ON "interest_activity" USING btree ("interest_id");--> statement-breakpoint
CREATE INDEX "milestone_project_idx" ON "milestone" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "milestone_due_idx" ON "milestone" USING btree ("due_date");--> statement-breakpoint
CREATE INDEX "notification_user_idx" ON "notification" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "org_kind_idx" ON "organization" USING btree ("kind");--> statement-breakpoint
CREATE INDEX "org_verif_idx" ON "organization" USING btree ("verification_status");--> statement-breakpoint
CREATE UNIQUE INDEX "org_member_unique" ON "organization_member" USING btree ("organization_id","user_id");--> statement-breakpoint
CREATE INDEX "interest_project_idx" ON "partner_interest" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "interest_org_idx" ON "partner_interest" USING btree ("organization_id");--> statement-breakpoint
CREATE INDEX "partnership_project_idx" ON "partnership" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "update_project_idx" ON "progress_update" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "project_status_idx" ON "project" USING btree ("status");--> statement-breakpoint
CREATE INDEX "project_sector_idx" ON "project" USING btree ("sector");--> statement-breakpoint
CREATE INDEX "project_block_idx" ON "project" USING btree ("block_id");--> statement-breakpoint
CREATE INDEX "project_dept_idx" ON "project" USING btree ("department_id");--> statement-breakpoint
CREATE INDEX "review_project_idx" ON "project_review" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "psh_project_idx" ON "project_status_history" USING btree ("project_id","created_at");--> statement-breakpoint
CREATE INDEX "session_user_idx" ON "session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_role_idx" ON "user" USING btree ("role");--> statement-breakpoint
CREATE INDEX "user_org_idx" ON "user" USING btree ("organization_id");