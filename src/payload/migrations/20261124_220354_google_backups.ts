import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_backup_runs_kind" AS ENUM('daily', 'manual');
  CREATE TYPE "public"."enum_backup_runs_status" AS ENUM('running', 'succeeded', 'failed');
  ALTER TYPE "public"."enum_roles_permissions" ADD VALUE 'backups';
  CREATE TABLE "backup_runs" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_backup_runs_kind" NOT NULL,
  	"status" "enum_backup_runs_status" NOT NULL,
  	"started_at" timestamp(3) with time zone NOT NULL,
  	"finished_at" timestamp(3) with time zone,
  	"destination" varchar,
  	"size_bytes" numeric,
  	"requested_by_id" integer,
  	"error" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "backup_runs_id" integer;
  ALTER TABLE "integrations" ADD COLUMN "google_client_id" varchar;
  ALTER TABLE "integrations" ADD COLUMN "google_client_secret" varchar;
  ALTER TABLE "integrations" ADD COLUMN "google_sign_in_enabled" boolean DEFAULT false;
  ALTER TABLE "backup_runs" ADD CONSTRAINT "backup_runs_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "backup_runs_kind_idx" ON "backup_runs" USING btree ("kind");
  CREATE INDEX "backup_runs_status_idx" ON "backup_runs" USING btree ("status");
  CREATE INDEX "backup_runs_started_at_idx" ON "backup_runs" USING btree ("started_at");
  CREATE INDEX "backup_runs_requested_by_idx" ON "backup_runs" USING btree ("requested_by_id");
  CREATE INDEX "backup_runs_updated_at_idx" ON "backup_runs" USING btree ("updated_at");
  CREATE INDEX "backup_runs_created_at_idx" ON "backup_runs" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_backup_runs_fk" FOREIGN KEY ("backup_runs_id") REFERENCES "public"."backup_runs"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_backup_runs_id_idx" ON "payload_locked_documents_rels" USING btree ("backup_runs_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "backup_runs" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "backup_runs" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_backup_runs_fk";
  
  ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_roles_permissions";
  CREATE TYPE "public"."enum_roles_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings');
  ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_permissions" USING "value"::"public"."enum_roles_permissions";
  DROP INDEX "payload_locked_documents_rels_backup_runs_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "backup_runs_id";
  ALTER TABLE "integrations" DROP COLUMN "google_client_id";
  ALTER TABLE "integrations" DROP COLUMN "google_client_secret";
  ALTER TABLE "integrations" DROP COLUMN "google_sign_in_enabled";
  DROP TYPE "public"."enum_backup_runs_kind";
  DROP TYPE "public"."enum_backup_runs_status";`)
}
