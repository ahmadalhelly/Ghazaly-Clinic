import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_extra_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups', 'performance', 'finance', 'financeEdit', 'reportsManage', 'payroll', 'presence');
  CREATE TABLE "users_extra_permissions" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_extra_permissions",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "users_extra_permissions" ADD CONSTRAINT "users_extra_permissions_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_extra_permissions_order_idx" ON "users_extra_permissions" USING btree ("order");
  CREATE INDEX "users_extra_permissions_parent_idx" ON "users_extra_permissions" USING btree ("parent_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_extra_permissions" CASCADE;
  DROP TYPE "public"."enum_users_extra_permissions";`)
}
