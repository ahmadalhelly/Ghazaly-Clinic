import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_roles_alert_events" ADD VALUE 'financeMismatch';
  ALTER TYPE "public"."enum_alerts_event" ADD VALUE 'financeMismatch' BEFORE 'permissionsGranted';
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'syncMetaBilling' BEFORE 'schedulePublish';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'syncMetaBilling' BEFORE 'schedulePublish';
  ALTER TABLE "integrations" ADD COLUMN "meta_ads_token" varchar;
  ALTER TABLE "integrations" ADD COLUMN "meta_ad_accounts" varchar;
  ALTER TABLE "integrations" ADD COLUMN "meta_auto_add" boolean DEFAULT false;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "alerts" WHERE "event" = 'financeMismatch';
  DELETE FROM "roles_alert_events" WHERE "value" = 'financeMismatch';
  DELETE FROM "payload_jobs_log" WHERE "task_slug" = 'syncMetaBilling';
  DELETE FROM "payload_jobs" WHERE "task_slug" = 'syncMetaBilling';
  ALTER TABLE "roles_alert_events" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_roles_alert_events";
  CREATE TYPE "public"."enum_roles_alert_events" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated', 'updateReady', 'accountLocked', 'credentialsChanged', 'caseReview');
  ALTER TABLE "roles_alert_events" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_alert_events" USING "value"::"public"."enum_roles_alert_events";
  ALTER TABLE "alerts" ALTER COLUMN "event" SET DATA TYPE text;
  DROP TYPE "public"."enum_alerts_event";
  CREATE TYPE "public"."enum_alerts_event" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated', 'updateReady', 'accountLocked', 'credentialsChanged', 'caseReview', 'permissionsGranted', 'monthAchievement');
  ALTER TABLE "alerts" ALTER COLUMN "event" SET DATA TYPE "public"."enum_alerts_event" USING "event"::"public"."enum_alerts_event";
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'recoverBookingDrafts', 'expireConsents', 'pruneLogs', 'schedulePublish');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'recoverBookingDrafts', 'expireConsents', 'pruneLogs', 'schedulePublish');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  ALTER TABLE "integrations" DROP COLUMN "meta_ads_token";
  ALTER TABLE "integrations" DROP COLUMN "meta_ad_accounts";
  ALTER TABLE "integrations" DROP COLUMN "meta_auto_add";`)
}
