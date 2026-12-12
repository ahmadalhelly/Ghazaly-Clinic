import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_roles_alert_events" ADD VALUE 'accountLocked';
    ALTER TYPE "public"."enum_roles_alert_events" ADD VALUE 'credentialsChanged';
    ALTER TYPE "public"."enum_alerts_event" ADD VALUE 'accountLocked' BEFORE 'permissionsGranted';
    ALTER TYPE "public"."enum_alerts_event" ADD VALUE 'credentialsChanged' BEFORE 'permissionsGranted';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM "roles_alert_events" WHERE "value" IN ('accountLocked', 'credentialsChanged');
    DELETE FROM "alerts" WHERE "event" IN ('accountLocked', 'credentialsChanged');
    ALTER TABLE "roles_alert_events" ALTER COLUMN "value" SET DATA TYPE text;
    DROP TYPE "public"."enum_roles_alert_events";
    CREATE TYPE "public"."enum_roles_alert_events" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated', 'updateReady');
    ALTER TABLE "roles_alert_events" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_alert_events" USING "value"::"public"."enum_roles_alert_events";
    ALTER TABLE "alerts" ALTER COLUMN "event" SET DATA TYPE text;
    DROP TYPE "public"."enum_alerts_event";
    CREATE TYPE "public"."enum_alerts_event" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated', 'updateReady', 'permissionsGranted', 'monthAchievement');
    ALTER TABLE "alerts" ALTER COLUMN "event" SET DATA TYPE "public"."enum_alerts_event" USING "event"::"public"."enum_alerts_event";
  `)
}
