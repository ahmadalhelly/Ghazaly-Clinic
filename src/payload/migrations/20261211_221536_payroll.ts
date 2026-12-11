import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_payroll_call_center_split" AS ENUM('higher', 'lower', 'own');
  ALTER TYPE "public"."enum_users_revoked_permissions" ADD VALUE 'payroll';
  ALTER TYPE "public"."enum_roles_permissions" ADD VALUE 'payroll';
  ALTER TYPE "public"."enum_alerts_event" ADD VALUE 'monthAchievement';
  CREATE TABLE "payslips" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"month" varchar NOT NULL,
  	"member_id" integer NOT NULL,
  	"bonus" numeric DEFAULT 0,
  	"gift" numeric DEFAULT 0,
  	"eid" numeric DEFAULT 0,
  	"announced_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payroll_tiers" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"from" numeric NOT NULL,
  	"price" numeric NOT NULL
  );
  
  CREATE TABLE "payroll_members" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"notion_name" varchar,
  	"base_salary" numeric,
  	"whatsapp" varchar
  );
  
  CREATE TABLE "payroll" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"call_center_split" "enum_payroll_call_center_split" DEFAULT 'own',
  	"referral_case_type" varchar,
  	"referral_price" numeric,
  	"statement_call_center" boolean DEFAULT true,
  	"statement_referral" boolean DEFAULT true,
  	"statement_bonus" boolean DEFAULT true,
  	"statement_gift" boolean DEFAULT true,
  	"statement_eid" boolean DEFAULT true,
  	"cheers" boolean DEFAULT true,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "payslips_id" integer;
  ALTER TABLE "payslips" ADD CONSTRAINT "payslips_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payroll_tiers" ADD CONSTRAINT "payroll_tiers_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payroll"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payroll_members" ADD CONSTRAINT "payroll_members_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payroll_members" ADD CONSTRAINT "payroll_members_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."payroll"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payslips_month_idx" ON "payslips" USING btree ("month");
  CREATE INDEX "payslips_member_idx" ON "payslips" USING btree ("member_id");
  CREATE INDEX "payslips_updated_at_idx" ON "payslips" USING btree ("updated_at");
  CREATE INDEX "payslips_created_at_idx" ON "payslips" USING btree ("created_at");
  CREATE UNIQUE INDEX "month_member_idx" ON "payslips" USING btree ("month","member_id");
  CREATE INDEX "payroll_tiers_order_idx" ON "payroll_tiers" USING btree ("_order");
  CREATE INDEX "payroll_tiers_parent_id_idx" ON "payroll_tiers" USING btree ("_parent_id");
  CREATE INDEX "payroll_members_order_idx" ON "payroll_members" USING btree ("_order");
  CREATE INDEX "payroll_members_parent_id_idx" ON "payroll_members" USING btree ("_parent_id");
  CREATE INDEX "payroll_members_user_idx" ON "payroll_members" USING btree ("user_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_payslips_fk" FOREIGN KEY ("payslips_id") REFERENCES "public"."payslips"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_payslips_id_idx" ON "payload_locked_documents_rels" USING btree ("payslips_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "payslips" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payroll_tiers" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payroll_members" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payroll" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_payslips_fk";
  DROP TABLE "payslips" CASCADE;
  DROP TABLE "payroll_tiers" CASCADE;
  DROP TABLE "payroll_members" CASCADE;
  DROP TABLE "payroll" CASCADE;
  
  DELETE FROM "users_revoked_permissions" WHERE "value" = 'payroll';
  DELETE FROM "roles_permissions" WHERE "value" = 'payroll';
  DELETE FROM "alerts" WHERE "event" = 'monthAchievement';
  ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_users_revoked_permissions";
  CREATE TYPE "public"."enum_users_revoked_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'performance', 'finance', 'reportsManage');
  ALTER TABLE "users_revoked_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_users_revoked_permissions" USING "value"::"public"."enum_users_revoked_permissions";
  ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_roles_permissions";
  CREATE TYPE "public"."enum_roles_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'performance', 'finance', 'reportsManage');
  ALTER TABLE "roles_permissions" ALTER COLUMN "value" SET DATA TYPE "public"."enum_roles_permissions" USING "value"::"public"."enum_roles_permissions";
  ALTER TABLE "alerts" ALTER COLUMN "event" SET DATA TYPE text;
  DROP TYPE "public"."enum_alerts_event";
  CREATE TYPE "public"."enum_alerts_event" AS ENUM('bookingRequested', 'inviteJoined', 'backupSucceeded', 'backupFailed', 'maintenanceChanged', 'siteUpdated', 'updateReady', 'permissionsGranted');
  ALTER TABLE "alerts" ALTER COLUMN "event" SET DATA TYPE "public"."enum_alerts_event" USING "event"::"public"."enum_alerts_event";
  DROP INDEX "payload_locked_documents_rels_payslips_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "payslips_id";
  DROP TYPE "public"."enum_payroll_call_center_split";`)
}
