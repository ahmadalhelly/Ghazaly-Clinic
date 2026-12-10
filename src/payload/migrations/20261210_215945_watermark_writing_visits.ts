import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_visits_kind" AS ENUM('page', 'specialty', 'bookingOpen', 'booking');
  CREATE TYPE "public"."enum_visits_channel" AS ENUM('googleAds', 'metaAds', 'tiktokAds', 'organicSearch', 'social', 'whatsapp', 'email', 'referral', 'direct');
  CREATE TYPE "public"."enum_visits_device" AS ENUM('mobile', 'tablet', 'desktop');
  CREATE TYPE "public"."enum_integrations_writing_model" AS ENUM('opus', 'sonnet', 'haiku');
  CREATE TYPE "public"."enum_watermark_tone" AS ENUM('auto', 'light', 'dark');
  CREATE TYPE "public"."enum_watermark_position" AS ENUM('bottomLeft', 'bottomRight', 'topLeft', 'topRight', 'center', 'tiled');
  CREATE TABLE "visits" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_visits_kind" NOT NULL,
  	"path" varchar NOT NULL,
  	"specialty_id" integer,
  	"visitor" varchar NOT NULL,
  	"channel" "enum_visits_channel",
  	"source" varchar,
  	"campaign" varchar,
  	"device" "enum_visits_device" NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "watermark" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"enabled" boolean DEFAULT false,
  	"tone" "enum_watermark_tone" DEFAULT 'auto',
  	"position" "enum_watermark_position" DEFAULT 'bottomLeft',
  	"size_percent" numeric DEFAULT 18,
  	"opacity_percent" numeric DEFAULT 60,
  	"margin_percent" numeric DEFAULT 3,
  	"min_width" numeric DEFAULT 400,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "media" ADD COLUMN "no_watermark" boolean DEFAULT false;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "visits_id" integer;
  ALTER TABLE "integrations" ADD COLUMN "anthropic_api_key" varchar;
  ALTER TABLE "integrations" ADD COLUMN "writing_model" "enum_integrations_writing_model" DEFAULT 'opus';
  ALTER TABLE "integrations" ADD COLUMN "writing_style" varchar;
  ALTER TABLE "visits" ADD CONSTRAINT "visits_specialty_id_procedure_categories_id_fk" FOREIGN KEY ("specialty_id") REFERENCES "public"."procedure_categories"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "visits_specialty_idx" ON "visits" USING btree ("specialty_id");
  CREATE INDEX "visits_visitor_idx" ON "visits" USING btree ("visitor");
  CREATE INDEX "visits_updated_at_idx" ON "visits" USING btree ("updated_at");
  CREATE INDEX "visits_created_at_idx" ON "visits" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_visits_fk" FOREIGN KEY ("visits_id") REFERENCES "public"."visits"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_visits_id_idx" ON "payload_locked_documents_rels" USING btree ("visits_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "visits" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "watermark" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "visits" CASCADE;
  DROP TABLE "watermark" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_visits_fk";
  
  DROP INDEX "payload_locked_documents_rels_visits_id_idx";
  ALTER TABLE "media" DROP COLUMN "no_watermark";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "visits_id";
  ALTER TABLE "integrations" DROP COLUMN "anthropic_api_key";
  ALTER TABLE "integrations" DROP COLUMN "writing_model";
  ALTER TABLE "integrations" DROP COLUMN "writing_style";
  DROP TYPE "public"."enum_visits_kind";
  DROP TYPE "public"."enum_visits_channel";
  DROP TYPE "public"."enum_visits_device";
  DROP TYPE "public"."enum_integrations_writing_model";
  DROP TYPE "public"."enum_watermark_tone";
  DROP TYPE "public"."enum_watermark_position";`)
}
