import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TYPE "public"."enum_reels_source" ADD VALUE 'facebook' BEFORE 'instagram';
    ALTER TYPE "public"."enum__reels_v_version_source" ADD VALUE 'facebook' BEFORE 'instagram';
    ALTER TABLE "integrations" ADD COLUMN "meta_page_token" varchar;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    UPDATE "reels" SET "source" = 'upload' WHERE "source" = 'facebook';
    UPDATE "_reels_v" SET "version_source" = 'upload' WHERE "version_source" = 'facebook';
    ALTER TABLE "reels" ALTER COLUMN "source" SET DATA TYPE text;
    ALTER TABLE "reels" ALTER COLUMN "source" SET DEFAULT 'upload'::text;
    DROP TYPE "public"."enum_reels_source";
    CREATE TYPE "public"."enum_reels_source" AS ENUM('upload', 'instagram', 'tiktok', 'youtube');
    ALTER TABLE "reels" ALTER COLUMN "source" SET DEFAULT 'upload'::"public"."enum_reels_source";
    ALTER TABLE "reels" ALTER COLUMN "source" SET DATA TYPE "public"."enum_reels_source" USING "source"::"public"."enum_reels_source";
    ALTER TABLE "_reels_v" ALTER COLUMN "version_source" SET DATA TYPE text;
    ALTER TABLE "_reels_v" ALTER COLUMN "version_source" SET DEFAULT 'upload'::text;
    DROP TYPE "public"."enum__reels_v_version_source";
    CREATE TYPE "public"."enum__reels_v_version_source" AS ENUM('upload', 'instagram', 'tiktok', 'youtube');
    ALTER TABLE "_reels_v" ALTER COLUMN "version_source" SET DEFAULT 'upload'::"public"."enum__reels_v_version_source";
    ALTER TABLE "_reels_v" ALTER COLUMN "version_source" SET DATA TYPE "public"."enum__reels_v_version_source" USING "version_source"::"public"."enum__reels_v_version_source";
    ALTER TABLE "integrations" DROP COLUMN "meta_page_token";
  `)
}
