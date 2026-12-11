import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ADD COLUMN "two_factor_wrong_codes" numeric;
  ALTER TABLE "users" ADD COLUMN "two_factor_locked_until" timestamp(3) with time zone;
  ALTER TABLE "media" ADD COLUMN "public_until" timestamp(3) with time zone;
  ALTER TABLE "users" DROP COLUMN "login_attempts";
  ALTER TABLE "users" DROP COLUMN "lock_until";`)

  // Photos already on the site keep showing; every other before/after photo becomes private.
  await db.execute(sql`
   UPDATE "media" SET "public_until" = shown."until"
   FROM (
     SELECT photo, MAX(COALESCE(cs."consent_expires_at", '9999-12-31T00:00:00Z')) AS "until"
     FROM "case_studies" cs, LATERAL (VALUES (cs."before_id"), (cs."after_id")) AS photos(photo)
     WHERE cs."_status" = 'published' AND cs."consent_status" = 'granted'
       AND (cs."consent_expires_at" IS NULL OR cs."consent_expires_at" > now()) AND photo IS NOT NULL
     GROUP BY photo
   ) AS shown
   WHERE "media"."id" = shown.photo;`)

  // Sessions signed in under the old 400-day rule now end within a month unless the device is used.
  await db.execute(sql`UPDATE "users_sessions" SET "expires_at" = LEAST("expires_at", now() + interval '30 days');`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "users" ADD COLUMN "login_attempts" numeric DEFAULT 0;
  ALTER TABLE "users" ADD COLUMN "lock_until" timestamp(3) with time zone;
  ALTER TABLE "users" DROP COLUMN "two_factor_wrong_codes";
  ALTER TABLE "users" DROP COLUMN "two_factor_locked_until";
  ALTER TABLE "media" DROP COLUMN "public_until";`)
}
