import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_roles_alert_events" ADD VALUE 'caseReview';
  ALTER TYPE "public"."enum_alerts_event" ADD VALUE 'caseReview' BEFORE 'permissionsGranted';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "roles_alert_events" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_roles_alert_events";
  CREATE TYPE "public"."enum_roles_alert_events" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated', 'updateReady', 'accountLocked', 'credentialsChanged');
  ALTER TABLE "roles_alert_events" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_alert_events" USING "value"::"public"."enum_roles_alert_events";
  ALTER TABLE "alerts" ALTER COLUMN "event" SET DATA TYPE text;
  DROP TYPE "public"."enum_alerts_event";
  CREATE TYPE "public"."enum_alerts_event" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated', 'updateReady', 'accountLocked', 'credentialsChanged', 'permissionsGranted', 'monthAchievement');
  ALTER TABLE "alerts" ALTER COLUMN "event" SET DATA TYPE "public"."enum_alerts_event" USING "event"::"public"."enum_alerts_event";`)
}
