import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_reels_placements" ADD VALUE 'results';
  ALTER TYPE "public"."enum_reels_placements" ADD VALUE 'doctor';
  ALTER TYPE "public"."enum__reels_v_version_placements" ADD VALUE 'results';
  ALTER TYPE "public"."enum__reels_v_version_placements" ADD VALUE 'doctor';`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "reels_placements" WHERE "value" IN ('results', 'doctor');
  DELETE FROM "_reels_v_version_placements" WHERE "value" IN ('results', 'doctor');
  ALTER TABLE "reels_placements" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum_reels_placements";
  CREATE TYPE "public"."enum_reels_placements" AS ENUM('videos', 'specialty');
  ALTER TABLE "reels_placements" ALTER COLUMN "value" SET DATA TYPE "public"."enum_reels_placements" USING "value"::"public"."enum_reels_placements";
  ALTER TABLE "_reels_v_version_placements" ALTER COLUMN "value" SET DATA TYPE text;
  DROP TYPE "public"."enum__reels_v_version_placements";
  CREATE TYPE "public"."enum__reels_v_version_placements" AS ENUM('videos', 'specialty');
  ALTER TABLE "_reels_v_version_placements" ALTER COLUMN "value" SET DATA TYPE "public"."enum__reels_v_version_placements" USING "value"::"public"."enum__reels_v_version_placements";`)
}
