import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

import { seedSiteContent } from '../seed/site-content'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "home_doctor_facts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "home_doctor_facts_locales" (
  	"label" varchar,
  	"value" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "_home_v_version_doctor_facts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_home_v_version_doctor_facts_locales" (
  	"label" varchar,
  	"value" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  ALTER TABLE "home_locales" ALTER COLUMN "hero_secondary_cta" SET DEFAULT 'ابدأ رحلتك مع نور';
  ALTER TABLE "_home_v_locales" ALTER COLUMN "version_hero_secondary_cta" SET DEFAULT 'ابدأ رحلتك مع نور';
  ALTER TABLE "procedures" ADD COLUMN "term" varchar;
  ALTER TABLE "_procedures_v" ADD COLUMN "version_term" varchar;
  ALTER TABLE "reels_locales" ADD COLUMN "short_title" varchar;
  ALTER TABLE "_reels_v_locales" ADD COLUMN "version_short_title" varchar;
  ALTER TABLE "home" ADD COLUMN "doctor_photo_id" integer;
  ALTER TABLE "home" ADD COLUMN "vip_enabled" boolean DEFAULT true;
  ALTER TABLE "home" ADD COLUMN "vip_whatsapp_message" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_specialties_eyebrow" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_specialties_title" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_specialties_link_label" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_reels_eyebrow" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_reels_title" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_reels_text" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_results_eyebrow" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_results_title" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_branches_eyebrow" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "headings_branches_title" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "doctor_name" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "doctor_role" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "doctor_eyebrow" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "doctor_title" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "doctor_text" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "doctor_quote" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "vip_title" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "vip_text" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "vip_cta_label" varchar;
  ALTER TABLE "home_locales" ADD COLUMN "footer_text" varchar;
  ALTER TABLE "_home_v" ADD COLUMN "version_doctor_photo_id" integer;
  ALTER TABLE "_home_v" ADD COLUMN "version_vip_enabled" boolean DEFAULT true;
  ALTER TABLE "_home_v" ADD COLUMN "version_vip_whatsapp_message" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_specialties_eyebrow" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_specialties_title" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_specialties_link_label" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_reels_eyebrow" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_reels_title" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_reels_text" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_results_eyebrow" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_results_title" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_branches_eyebrow" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_headings_branches_title" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_doctor_name" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_doctor_role" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_doctor_eyebrow" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_doctor_title" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_doctor_text" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_doctor_quote" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_vip_title" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_vip_text" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_vip_cta_label" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_footer_text" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "phone" varchar DEFAULT '+201030575262';
  ALTER TABLE "site_settings" ADD COLUMN "tanta_term" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "tanta_map_url" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "tanta_photo_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "tagamoa_term" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "tagamoa_map_url" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "tagamoa_photo_id" integer;
  ALTER TABLE "site_settings" ADD COLUMN "online_term" varchar;
  ALTER TABLE "site_settings" ADD COLUMN "online_photo_id" integer;
  ALTER TABLE "site_settings_locales" ADD COLUMN "tanta_name" varchar DEFAULT '' NOT NULL;
  ALTER TABLE "site_settings_locales" ADD COLUMN "tanta_place" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "tanta_address" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "tagamoa_name" varchar DEFAULT '' NOT NULL;
  ALTER TABLE "site_settings_locales" ADD COLUMN "tagamoa_place" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "tagamoa_address" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "online_name" varchar DEFAULT '' NOT NULL;
  ALTER TABLE "site_settings_locales" ADD COLUMN "online_place" varchar;
  ALTER TABLE "site_settings_locales" ADD COLUMN "online_address" varchar;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_phone" varchar DEFAULT '+201030575262';
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_tanta_term" varchar;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_tanta_map_url" varchar;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_tanta_photo_id" integer;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_tagamoa_term" varchar;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_tagamoa_map_url" varchar;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_tagamoa_photo_id" integer;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_online_term" varchar;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_online_photo_id" integer;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_tanta_name" varchar DEFAULT '' NOT NULL;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_tanta_place" varchar;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_tanta_address" varchar;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_tagamoa_name" varchar DEFAULT '' NOT NULL;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_tagamoa_place" varchar;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_tagamoa_address" varchar;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_online_name" varchar DEFAULT '' NOT NULL;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_online_place" varchar;
  ALTER TABLE "_site_settings_v_locales" ADD COLUMN "version_online_address" varchar;
  ALTER TABLE "home_doctor_facts" ADD CONSTRAINT "home_doctor_facts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_doctor_facts_locales" ADD CONSTRAINT "home_doctor_facts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_doctor_facts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_version_doctor_facts" ADD CONSTRAINT "_home_v_version_doctor_facts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_version_doctor_facts_locales" ADD CONSTRAINT "_home_v_version_doctor_facts_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_v_version_doctor_facts"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_doctor_facts_order_idx" ON "home_doctor_facts" USING btree ("_order");
  CREATE INDEX "home_doctor_facts_parent_id_idx" ON "home_doctor_facts" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "home_doctor_facts_locales_locale_parent_id_unique" ON "home_doctor_facts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_doctor_facts_locales_parent_id_idx" ON "home_doctor_facts_locales" USING btree ("_parent_id");
  CREATE INDEX "_home_v_version_doctor_facts_order_idx" ON "_home_v_version_doctor_facts" USING btree ("_order");
  CREATE INDEX "_home_v_version_doctor_facts_parent_id_idx" ON "_home_v_version_doctor_facts" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_home_v_version_doctor_facts_locales_locale_parent_id_unique" ON "_home_v_version_doctor_facts_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_home_v_version_doctor_facts_locales_parent_id_idx" ON "_home_v_version_doctor_facts_locales" USING btree ("_parent_id");
  ALTER TABLE "home" ADD CONSTRAINT "home_doctor_photo_id_media_id_fk" FOREIGN KEY ("doctor_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_home_v" ADD CONSTRAINT "_home_v_version_doctor_photo_id_media_id_fk" FOREIGN KEY ("version_doctor_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_tanta_photo_id_media_id_fk" FOREIGN KEY ("tanta_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_tagamoa_photo_id_media_id_fk" FOREIGN KEY ("tagamoa_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_settings" ADD CONSTRAINT "site_settings_online_photo_id_media_id_fk" FOREIGN KEY ("online_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_settings_v" ADD CONSTRAINT "_site_settings_v_version_tanta_photo_id_media_id_fk" FOREIGN KEY ("version_tanta_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_settings_v" ADD CONSTRAINT "_site_settings_v_version_tagamoa_photo_id_media_id_fk" FOREIGN KEY ("version_tagamoa_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_settings_v" ADD CONSTRAINT "_site_settings_v_version_online_photo_id_media_id_fk" FOREIGN KEY ("version_online_photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "home_doctor_doctor_photo_idx" ON "home" USING btree ("doctor_photo_id");
  CREATE INDEX "_home_v_version_doctor_version_doctor_photo_idx" ON "_home_v" USING btree ("version_doctor_photo_id");
  CREATE INDEX "site_settings_tanta_tanta_photo_idx" ON "site_settings" USING btree ("tanta_photo_id");
  CREATE INDEX "site_settings_tagamoa_tagamoa_photo_idx" ON "site_settings" USING btree ("tagamoa_photo_id");
  CREATE INDEX "site_settings_online_online_photo_idx" ON "site_settings" USING btree ("online_photo_id");
  CREATE INDEX "_site_settings_v_version_tanta_version_tanta_photo_idx" ON "_site_settings_v" USING btree ("version_tanta_photo_id");
  CREATE INDEX "_site_settings_v_version_tagamoa_version_tagamoa_photo_idx" ON "_site_settings_v" USING btree ("version_tagamoa_photo_id");
  CREATE INDEX "_site_settings_v_version_online_version_online_photo_idx" ON "_site_settings_v" USING btree ("version_online_photo_id");`)

  await seedSiteContent(payload, req)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "home_doctor_facts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "home_doctor_facts_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_v_version_doctor_facts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_home_v_version_doctor_facts_locales" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "home_doctor_facts" CASCADE;
  DROP TABLE "home_doctor_facts_locales" CASCADE;
  DROP TABLE "_home_v_version_doctor_facts" CASCADE;
  DROP TABLE "_home_v_version_doctor_facts_locales" CASCADE;
  ALTER TABLE "home" DROP CONSTRAINT "home_doctor_photo_id_media_id_fk";
  
  ALTER TABLE "_home_v" DROP CONSTRAINT "_home_v_version_doctor_photo_id_media_id_fk";
  
  ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_tanta_photo_id_media_id_fk";
  
  ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_tagamoa_photo_id_media_id_fk";
  
  ALTER TABLE "site_settings" DROP CONSTRAINT "site_settings_online_photo_id_media_id_fk";
  
  ALTER TABLE "_site_settings_v" DROP CONSTRAINT "_site_settings_v_version_tanta_photo_id_media_id_fk";
  
  ALTER TABLE "_site_settings_v" DROP CONSTRAINT "_site_settings_v_version_tagamoa_photo_id_media_id_fk";
  
  ALTER TABLE "_site_settings_v" DROP CONSTRAINT "_site_settings_v_version_online_photo_id_media_id_fk";
  
  DROP INDEX "home_doctor_doctor_photo_idx";
  DROP INDEX "_home_v_version_doctor_version_doctor_photo_idx";
  DROP INDEX "site_settings_tanta_tanta_photo_idx";
  DROP INDEX "site_settings_tagamoa_tagamoa_photo_idx";
  DROP INDEX "site_settings_online_online_photo_idx";
  DROP INDEX "_site_settings_v_version_tanta_version_tanta_photo_idx";
  DROP INDEX "_site_settings_v_version_tagamoa_version_tagamoa_photo_idx";
  DROP INDEX "_site_settings_v_version_online_version_online_photo_idx";
  ALTER TABLE "home_locales" ALTER COLUMN "hero_secondary_cta" SET DEFAULT 'شوف النتائج';
  ALTER TABLE "_home_v_locales" ALTER COLUMN "version_hero_secondary_cta" SET DEFAULT 'شوف النتائج';
  ALTER TABLE "procedures" DROP COLUMN "term";
  ALTER TABLE "_procedures_v" DROP COLUMN "version_term";
  ALTER TABLE "reels_locales" DROP COLUMN "short_title";
  ALTER TABLE "_reels_v_locales" DROP COLUMN "version_short_title";
  ALTER TABLE "home" DROP COLUMN "doctor_photo_id";
  ALTER TABLE "home" DROP COLUMN "vip_enabled";
  ALTER TABLE "home" DROP COLUMN "vip_whatsapp_message";
  ALTER TABLE "home_locales" DROP COLUMN "headings_specialties_eyebrow";
  ALTER TABLE "home_locales" DROP COLUMN "headings_specialties_title";
  ALTER TABLE "home_locales" DROP COLUMN "headings_specialties_link_label";
  ALTER TABLE "home_locales" DROP COLUMN "headings_reels_eyebrow";
  ALTER TABLE "home_locales" DROP COLUMN "headings_reels_title";
  ALTER TABLE "home_locales" DROP COLUMN "headings_reels_text";
  ALTER TABLE "home_locales" DROP COLUMN "headings_results_eyebrow";
  ALTER TABLE "home_locales" DROP COLUMN "headings_results_title";
  ALTER TABLE "home_locales" DROP COLUMN "headings_branches_eyebrow";
  ALTER TABLE "home_locales" DROP COLUMN "headings_branches_title";
  ALTER TABLE "home_locales" DROP COLUMN "doctor_name";
  ALTER TABLE "home_locales" DROP COLUMN "doctor_role";
  ALTER TABLE "home_locales" DROP COLUMN "doctor_eyebrow";
  ALTER TABLE "home_locales" DROP COLUMN "doctor_title";
  ALTER TABLE "home_locales" DROP COLUMN "doctor_text";
  ALTER TABLE "home_locales" DROP COLUMN "doctor_quote";
  ALTER TABLE "home_locales" DROP COLUMN "vip_title";
  ALTER TABLE "home_locales" DROP COLUMN "vip_text";
  ALTER TABLE "home_locales" DROP COLUMN "vip_cta_label";
  ALTER TABLE "home_locales" DROP COLUMN "footer_text";
  ALTER TABLE "_home_v" DROP COLUMN "version_doctor_photo_id";
  ALTER TABLE "_home_v" DROP COLUMN "version_vip_enabled";
  ALTER TABLE "_home_v" DROP COLUMN "version_vip_whatsapp_message";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_specialties_eyebrow";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_specialties_title";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_specialties_link_label";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_reels_eyebrow";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_reels_title";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_reels_text";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_results_eyebrow";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_results_title";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_branches_eyebrow";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_headings_branches_title";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_doctor_name";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_doctor_role";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_doctor_eyebrow";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_doctor_title";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_doctor_text";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_doctor_quote";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_vip_title";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_vip_text";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_vip_cta_label";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_footer_text";
  ALTER TABLE "site_settings" DROP COLUMN "phone";
  ALTER TABLE "site_settings" DROP COLUMN "tanta_term";
  ALTER TABLE "site_settings" DROP COLUMN "tanta_map_url";
  ALTER TABLE "site_settings" DROP COLUMN "tanta_photo_id";
  ALTER TABLE "site_settings" DROP COLUMN "tagamoa_term";
  ALTER TABLE "site_settings" DROP COLUMN "tagamoa_map_url";
  ALTER TABLE "site_settings" DROP COLUMN "tagamoa_photo_id";
  ALTER TABLE "site_settings" DROP COLUMN "online_term";
  ALTER TABLE "site_settings" DROP COLUMN "online_photo_id";
  ALTER TABLE "site_settings_locales" DROP COLUMN "tanta_name";
  ALTER TABLE "site_settings_locales" DROP COLUMN "tanta_place";
  ALTER TABLE "site_settings_locales" DROP COLUMN "tanta_address";
  ALTER TABLE "site_settings_locales" DROP COLUMN "tagamoa_name";
  ALTER TABLE "site_settings_locales" DROP COLUMN "tagamoa_place";
  ALTER TABLE "site_settings_locales" DROP COLUMN "tagamoa_address";
  ALTER TABLE "site_settings_locales" DROP COLUMN "online_name";
  ALTER TABLE "site_settings_locales" DROP COLUMN "online_place";
  ALTER TABLE "site_settings_locales" DROP COLUMN "online_address";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_phone";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_tanta_term";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_tanta_map_url";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_tanta_photo_id";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_tagamoa_term";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_tagamoa_map_url";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_tagamoa_photo_id";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_online_term";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_online_photo_id";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_tanta_name";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_tanta_place";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_tanta_address";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_tagamoa_name";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_tagamoa_place";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_tagamoa_address";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_online_name";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_online_place";
  ALTER TABLE "_site_settings_v_locales" DROP COLUMN "version_online_address";`)
}
