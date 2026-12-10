import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_roles_alert_events" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated');
  CREATE TYPE "public"."enum_login_events_outcome" AS ENUM('succeeded', 'wrongPassword', 'unknownEmail', 'locked', 'wrongCode', 'secondStepPassed', 'twoFactorEnabled', 'googleUnknown');
  CREATE TYPE "public"."enum_login_events_method" AS ENUM('password', 'google', 'twoFactor');
  CREATE TYPE "public"."enum_login_events_device" AS ENUM('desktop', 'mobile', 'tablet', 'bot');
  CREATE TYPE "public"."enum_audit_entries_operation" AS ENUM('create', 'update', 'publish', 'delete');
  CREATE TYPE "public"."enum_alerts_event" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'pruneLogs' BEFORE 'schedulePublish';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'pruneLogs' BEFORE 'schedulePublish';
  CREATE TABLE "roles_alert_events" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_roles_alert_events",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "login_events" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"outcome" "enum_login_events_outcome" NOT NULL,
  	"email" varchar,
  	"user_id" integer,
  	"method" "enum_login_events_method" NOT NULL,
  	"ip" varchar,
  	"device" "enum_login_events_device",
  	"browser" varchar,
  	"os" varchar,
  	"user_agent" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "audit_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer,
  	"operation" "enum_audit_entries_operation" NOT NULL,
  	"target" varchar NOT NULL,
  	"target_label" varchar,
  	"doc_id" varchar,
  	"doc_title" varchar,
  	"fields" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "alerts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"recipient_id" integer NOT NULL,
  	"event" "enum_alerts_event" NOT NULL,
  	"title" varchar NOT NULL,
  	"link" varchar,
  	"read_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "security" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"two_factor_required" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "users" ADD COLUMN "two_factor_secret" varchar;
  ALTER TABLE "users" ADD COLUMN "two_factor_pending_secret" varchar;
  ALTER TABLE "users" ADD COLUMN "two_factor_enabled_at" timestamp(3) with time zone;
  ALTER TABLE "users" ADD COLUMN "two_factor_last_step" numeric;
  ALTER TABLE "users" ADD COLUMN "two_factor_recovery_codes" jsonb;
  ALTER TABLE "users" ADD COLUMN "two_factor_verified_sessions" jsonb;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "login_events_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "audit_entries_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "alerts_id" integer;
  ALTER TABLE "roles_alert_events" ADD CONSTRAINT "roles_alert_events_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "login_events" ADD CONSTRAINT "login_events_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "audit_entries" ADD CONSTRAINT "audit_entries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "alerts" ADD CONSTRAINT "alerts_recipient_id_users_id_fk" FOREIGN KEY ("recipient_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "roles_alert_events_order_idx" ON "roles_alert_events" USING btree ("order");
  CREATE INDEX "roles_alert_events_parent_idx" ON "roles_alert_events" USING btree ("parent_id");
  CREATE INDEX "login_events_outcome_idx" ON "login_events" USING btree ("outcome");
  CREATE INDEX "login_events_email_idx" ON "login_events" USING btree ("email");
  CREATE INDEX "login_events_user_idx" ON "login_events" USING btree ("user_id");
  CREATE INDEX "login_events_updated_at_idx" ON "login_events" USING btree ("updated_at");
  CREATE INDEX "login_events_created_at_idx" ON "login_events" USING btree ("created_at");
  CREATE INDEX "audit_entries_user_idx" ON "audit_entries" USING btree ("user_id");
  CREATE INDEX "audit_entries_target_idx" ON "audit_entries" USING btree ("target");
  CREATE INDEX "audit_entries_updated_at_idx" ON "audit_entries" USING btree ("updated_at");
  CREATE INDEX "audit_entries_created_at_idx" ON "audit_entries" USING btree ("created_at");
  CREATE INDEX "alerts_recipient_idx" ON "alerts" USING btree ("recipient_id");
  CREATE INDEX "alerts_read_at_idx" ON "alerts" USING btree ("read_at");
  CREATE INDEX "alerts_updated_at_idx" ON "alerts" USING btree ("updated_at");
  CREATE INDEX "alerts_created_at_idx" ON "alerts" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_login_events_fk" FOREIGN KEY ("login_events_id") REFERENCES "public"."login_events"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_audit_entries_fk" FOREIGN KEY ("audit_entries_id") REFERENCES "public"."audit_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_alerts_fk" FOREIGN KEY ("alerts_id") REFERENCES "public"."alerts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_login_events_id_idx" ON "payload_locked_documents_rels" USING btree ("login_events_id");
  CREATE INDEX "payload_locked_documents_rels_audit_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("audit_entries_id");
  CREATE INDEX "payload_locked_documents_rels_alerts_id_idx" ON "payload_locked_documents_rels" USING btree ("alerts_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "roles_alert_events" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "login_events" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "audit_entries" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "alerts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "security" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "roles_alert_events" CASCADE;
  DROP TABLE "login_events" CASCADE;
  DROP TABLE "audit_entries" CASCADE;
  DROP TABLE "alerts" CASCADE;
  DROP TABLE "security" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_login_events_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_audit_entries_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_alerts_fk";
  
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'recoverBookingDrafts', 'expireConsents', 'schedulePublish');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'recoverBookingDrafts', 'expireConsents', 'schedulePublish');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "payload_locked_documents_rels_login_events_id_idx";
  DROP INDEX "payload_locked_documents_rels_audit_entries_id_idx";
  DROP INDEX "payload_locked_documents_rels_alerts_id_idx";
  ALTER TABLE "users" DROP COLUMN "two_factor_secret";
  ALTER TABLE "users" DROP COLUMN "two_factor_pending_secret";
  ALTER TABLE "users" DROP COLUMN "two_factor_enabled_at";
  ALTER TABLE "users" DROP COLUMN "two_factor_last_step";
  ALTER TABLE "users" DROP COLUMN "two_factor_recovery_codes";
  ALTER TABLE "users" DROP COLUMN "two_factor_verified_sessions";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "login_events_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "audit_entries_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "alerts_id";
  DROP TYPE "public"."enum_roles_alert_events";
  DROP TYPE "public"."enum_login_events_outcome";
  DROP TYPE "public"."enum_login_events_method";
  DROP TYPE "public"."enum_login_events_device";
  DROP TYPE "public"."enum_audit_entries_operation";
  DROP TYPE "public"."enum_alerts_event";`)
}
