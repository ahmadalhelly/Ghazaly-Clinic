import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_users_revoked_permissions" ADD VALUE 'presence';
    ALTER TYPE "public"."enum_roles_permissions" ADD VALUE 'presence';
    CREATE TABLE "staff_presence" (
    "id" serial PRIMARY KEY NOT NULL,
    "member_id" integer,
    "page" varchar,
    "seen_at" timestamp(3) with time zone,
    "active_at" timestamp(3) with time zone,
    "first_seen_at" timestamp(3) with time zone,
    "updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
    "created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
    );
    ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "staff_presence_id" integer;
    ALTER TABLE "staff_presence" ADD CONSTRAINT "staff_presence_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
    CREATE UNIQUE INDEX "staff_presence_member_idx" ON "staff_presence" USING btree ("member_id");
    CREATE INDEX "staff_presence_updated_at_idx" ON "staff_presence" USING btree ("updated_at");
    CREATE INDEX "staff_presence_created_at_idx" ON "staff_presence" USING btree ("created_at");
    ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_staff_presence_fk" FOREIGN KEY ("staff_presence_id") REFERENCES "public"."staff_presence"("id") ON DELETE cascade ON UPDATE no action;
    CREATE INDEX "payload_locked_documents_rels_staff_presence_id_idx" ON "payload_locked_documents_rels" USING btree ("staff_presence_id");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM "users_revoked_permissions" WHERE "value" = 'presence';
    DELETE FROM "roles_permissions" WHERE "value" = 'presence';
    ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_staff_presence_fk";
    DROP INDEX "payload_locked_documents_rels_staff_presence_id_idx";
    ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "staff_presence_id";
    DROP TABLE "staff_presence" CASCADE;
    ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE text;
    DROP TYPE "public"."enum_users_revoked_permissions";
    CREATE TYPE "public"."enum_users_revoked_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'performance', 'finance', 'reportsManage', 'payroll');
    ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_users_revoked_permissions" USING "value"::"public"."enum_users_revoked_permissions";
    ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE text;
    DROP TYPE "public"."enum_roles_permissions";
    CREATE TYPE "public"."enum_roles_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'performance', 'finance', 'reportsManage', 'payroll');
    ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_permissions" USING "value"::"public"."enum_roles_permissions";
  `)
}
