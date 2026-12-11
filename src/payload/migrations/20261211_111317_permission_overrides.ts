import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_revoked_permissions" AS ENUM('bookings', 'patientData', 'content', 'publish', 'schedule', 'appearance', 'noor', 'marketing', 'notifications', 'integrations', 'team', 'settings', 'backups');
  CREATE TABLE "users_revoked_permissions" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_users_revoked_permissions",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "users_revoked_permissions" ADD CONSTRAINT "users_revoked_permissions_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_revoked_permissions_order_idx" ON "users_revoked_permissions" USING btree ("order");
  CREATE INDEX "users_revoked_permissions_parent_idx" ON "users_revoked_permissions" USING btree ("parent_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_revoked_permissions" CASCADE;
  DROP TYPE "public"."enum_users_revoked_permissions";`)
}
