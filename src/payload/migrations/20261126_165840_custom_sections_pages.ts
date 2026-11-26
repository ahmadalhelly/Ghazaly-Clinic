import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_site_sections_blocks_wheel_cards_action_kind" AS ENUM('none', 'book', 'whatsapp', 'link');
  CREATE TYPE "public"."enum_site_sections_blocks_text_action_kind" AS ENUM('none', 'book', 'whatsapp', 'link');
  CREATE TYPE "public"."enum_site_sections_blocks_image_text_photo_side" AS ENUM('start', 'end');
  CREATE TYPE "public"."enum_site_sections_blocks_image_text_action_kind" AS ENUM('none', 'book', 'whatsapp', 'link');
  CREATE TYPE "public"."enum_site_sections_anchor" AS ENUM('hero', 'specialties', 'reels', 'results', 'doctor', 'branches');
  CREATE TYPE "public"."enum_site_sections_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__site_sections_v_blocks_wheel_cards_action_kind" AS ENUM('none', 'book', 'whatsapp', 'link');
  CREATE TYPE "public"."enum__site_sections_v_blocks_text_action_kind" AS ENUM('none', 'book', 'whatsapp', 'link');
  CREATE TYPE "public"."enum__site_sections_v_blocks_image_text_photo_side" AS ENUM('start', 'end');
  CREATE TYPE "public"."enum__site_sections_v_blocks_image_text_action_kind" AS ENUM('none', 'book', 'whatsapp', 'link');
  CREATE TYPE "public"."enum__site_sections_v_version_anchor" AS ENUM('hero', 'specialties', 'reels', 'results', 'doctor', 'branches');
  CREATE TYPE "public"."enum__site_sections_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__site_sections_v_published_locale" AS ENUM('ar', 'en');
  CREATE TYPE "public"."enum_pages_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_version_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__pages_v_published_locale" AS ENUM('ar', 'en');
  CREATE TABLE "site_sections_blocks_wheel_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer,
  	"action_kind" "enum_site_sections_blocks_wheel_cards_action_kind" DEFAULT 'none',
  	"action_href" varchar
  );
  
  CREATE TABLE "site_sections_blocks_wheel_cards_locales" (
  	"title" varchar,
  	"text" varchar,
  	"action_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_sections_blocks_wheel" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"dial" boolean DEFAULT true,
  	"block_name" varchar
  );
  
  CREATE TABLE "site_sections_blocks_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"action_kind" "enum_site_sections_blocks_text_action_kind" DEFAULT 'none',
  	"action_href" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "site_sections_blocks_text_locales" (
  	"text" varchar,
  	"action_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_sections_blocks_image_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"photo_id" integer,
  	"photo_side" "enum_site_sections_blocks_image_text_photo_side" DEFAULT 'start',
  	"action_kind" "enum_site_sections_blocks_image_text_action_kind" DEFAULT 'none',
  	"action_href" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "site_sections_blocks_image_text_locales" (
  	"text" varchar,
  	"action_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "site_sections" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"name" varchar,
  	"anchor" "enum_site_sections_anchor",
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_site_sections_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "site_sections_locales" (
  	"eyebrow" varchar,
  	"title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_site_sections_v_blocks_wheel_cards" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"photo_id" integer,
  	"action_kind" "enum__site_sections_v_blocks_wheel_cards_action_kind" DEFAULT 'none',
  	"action_href" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_site_sections_v_blocks_wheel_cards_locales" (
  	"title" varchar,
  	"text" varchar,
  	"action_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_site_sections_v_blocks_wheel" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"dial" boolean DEFAULT true,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_site_sections_v_blocks_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"action_kind" "enum__site_sections_v_blocks_text_action_kind" DEFAULT 'none',
  	"action_href" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_site_sections_v_blocks_text_locales" (
  	"text" varchar,
  	"action_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_site_sections_v_blocks_image_text" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"_path" text NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"photo_id" integer,
  	"photo_side" "enum__site_sections_v_blocks_image_text_photo_side" DEFAULT 'start',
  	"action_kind" "enum__site_sections_v_blocks_image_text_action_kind" DEFAULT 'none',
  	"action_href" varchar,
  	"_uuid" varchar,
  	"block_name" varchar
  );
  
  CREATE TABLE "_site_sections_v_blocks_image_text_locales" (
  	"text" varchar,
  	"action_label" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_site_sections_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_name" varchar,
  	"version_anchor" "enum__site_sections_v_version_anchor",
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__site_sections_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__site_sections_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_site_sections_v_locales" (
  	"version_eyebrow" varchar,
  	"version_title" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "pages" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"_order" varchar,
  	"slug" varchar,
  	"in_footer" boolean DEFAULT false,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"_status" "enum_pages_status" DEFAULT 'draft'
  );
  
  CREATE TABLE "pages_locales" (
  	"title" varchar,
  	"description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "pages_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"site_sections_id" integer
  );
  
  CREATE TABLE "_pages_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version__order" varchar,
  	"version_slug" varchar,
  	"version_in_footer" boolean DEFAULT false,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"version__status" "enum__pages_v_version_status" DEFAULT 'draft',
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"snapshot" boolean,
  	"published_locale" "enum__pages_v_published_locale",
  	"latest" boolean
  );
  
  CREATE TABLE "_pages_v_locales" (
  	"version_title" varchar,
  	"version_description" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_pages_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"site_sections_id" integer
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "site_sections_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "pages_id" integer;
  ALTER TABLE "site_sections_blocks_wheel_cards" ADD CONSTRAINT "site_sections_blocks_wheel_cards_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_sections_blocks_wheel_cards" ADD CONSTRAINT "site_sections_blocks_wheel_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_sections_blocks_wheel"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_sections_blocks_wheel_cards_locales" ADD CONSTRAINT "site_sections_blocks_wheel_cards_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_sections_blocks_wheel_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_sections_blocks_wheel" ADD CONSTRAINT "site_sections_blocks_wheel_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_sections_blocks_text" ADD CONSTRAINT "site_sections_blocks_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_sections_blocks_text_locales" ADD CONSTRAINT "site_sections_blocks_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_sections_blocks_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_sections_blocks_image_text" ADD CONSTRAINT "site_sections_blocks_image_text_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "site_sections_blocks_image_text" ADD CONSTRAINT "site_sections_blocks_image_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_sections_blocks_image_text_locales" ADD CONSTRAINT "site_sections_blocks_image_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_sections_blocks_image_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "site_sections_locales" ADD CONSTRAINT "site_sections_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."site_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_wheel_cards" ADD CONSTRAINT "_site_sections_v_blocks_wheel_cards_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_wheel_cards" ADD CONSTRAINT "_site_sections_v_blocks_wheel_cards_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_sections_v_blocks_wheel"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_wheel_cards_locales" ADD CONSTRAINT "_site_sections_v_blocks_wheel_cards_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_sections_v_blocks_wheel_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_wheel" ADD CONSTRAINT "_site_sections_v_blocks_wheel_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_sections_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_text" ADD CONSTRAINT "_site_sections_v_blocks_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_sections_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_text_locales" ADD CONSTRAINT "_site_sections_v_blocks_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_sections_v_blocks_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_image_text" ADD CONSTRAINT "_site_sections_v_blocks_image_text_photo_id_media_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_image_text" ADD CONSTRAINT "_site_sections_v_blocks_image_text_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_sections_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_sections_v_blocks_image_text_locales" ADD CONSTRAINT "_site_sections_v_blocks_image_text_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_sections_v_blocks_image_text"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_site_sections_v" ADD CONSTRAINT "_site_sections_v_parent_id_site_sections_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."site_sections"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_site_sections_v_locales" ADD CONSTRAINT "_site_sections_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_site_sections_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_locales" ADD CONSTRAINT "pages_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "pages_rels" ADD CONSTRAINT "pages_rels_site_sections_fk" FOREIGN KEY ("site_sections_id") REFERENCES "public"."site_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v" ADD CONSTRAINT "_pages_v_parent_id_pages_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."pages"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_pages_v_locales" ADD CONSTRAINT "_pages_v_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_pages_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_pages_v_rels" ADD CONSTRAINT "_pages_v_rels_site_sections_fk" FOREIGN KEY ("site_sections_id") REFERENCES "public"."site_sections"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "site_sections_blocks_wheel_cards_order_idx" ON "site_sections_blocks_wheel_cards" USING btree ("_order");
  CREATE INDEX "site_sections_blocks_wheel_cards_parent_id_idx" ON "site_sections_blocks_wheel_cards" USING btree ("_parent_id");
  CREATE INDEX "site_sections_blocks_wheel_cards_photo_idx" ON "site_sections_blocks_wheel_cards" USING btree ("photo_id");
  CREATE UNIQUE INDEX "site_sections_blocks_wheel_cards_locales_locale_parent_id_un" ON "site_sections_blocks_wheel_cards_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_sections_blocks_wheel_cards_locales_parent_id_idx" ON "site_sections_blocks_wheel_cards_locales" USING btree ("_parent_id");
  CREATE INDEX "site_sections_blocks_wheel_order_idx" ON "site_sections_blocks_wheel" USING btree ("_order");
  CREATE INDEX "site_sections_blocks_wheel_parent_id_idx" ON "site_sections_blocks_wheel" USING btree ("_parent_id");
  CREATE INDEX "site_sections_blocks_wheel_path_idx" ON "site_sections_blocks_wheel" USING btree ("_path");
  CREATE INDEX "site_sections_blocks_text_order_idx" ON "site_sections_blocks_text" USING btree ("_order");
  CREATE INDEX "site_sections_blocks_text_parent_id_idx" ON "site_sections_blocks_text" USING btree ("_parent_id");
  CREATE INDEX "site_sections_blocks_text_path_idx" ON "site_sections_blocks_text" USING btree ("_path");
  CREATE UNIQUE INDEX "site_sections_blocks_text_locales_locale_parent_id_unique" ON "site_sections_blocks_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_sections_blocks_text_locales_parent_id_idx" ON "site_sections_blocks_text_locales" USING btree ("_parent_id");
  CREATE INDEX "site_sections_blocks_image_text_order_idx" ON "site_sections_blocks_image_text" USING btree ("_order");
  CREATE INDEX "site_sections_blocks_image_text_parent_id_idx" ON "site_sections_blocks_image_text" USING btree ("_parent_id");
  CREATE INDEX "site_sections_blocks_image_text_path_idx" ON "site_sections_blocks_image_text" USING btree ("_path");
  CREATE INDEX "site_sections_blocks_image_text_photo_idx" ON "site_sections_blocks_image_text" USING btree ("photo_id");
  CREATE UNIQUE INDEX "site_sections_blocks_image_text_locales_locale_parent_id_uni" ON "site_sections_blocks_image_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_sections_blocks_image_text_locales_parent_id_idx" ON "site_sections_blocks_image_text_locales" USING btree ("_parent_id");
  CREATE INDEX "site_sections__order_idx" ON "site_sections" USING btree ("_order");
  CREATE INDEX "site_sections_updated_at_idx" ON "site_sections" USING btree ("updated_at");
  CREATE INDEX "site_sections_created_at_idx" ON "site_sections" USING btree ("created_at");
  CREATE INDEX "site_sections__status_idx" ON "site_sections" USING btree ("_status");
  CREATE UNIQUE INDEX "site_sections_locales_locale_parent_id_unique" ON "site_sections_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "site_sections_locales_parent_id_idx" ON "site_sections_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_sections_v_blocks_wheel_cards_order_idx" ON "_site_sections_v_blocks_wheel_cards" USING btree ("_order");
  CREATE INDEX "_site_sections_v_blocks_wheel_cards_parent_id_idx" ON "_site_sections_v_blocks_wheel_cards" USING btree ("_parent_id");
  CREATE INDEX "_site_sections_v_blocks_wheel_cards_photo_idx" ON "_site_sections_v_blocks_wheel_cards" USING btree ("photo_id");
  CREATE UNIQUE INDEX "_site_sections_v_blocks_wheel_cards_locales_locale_parent_id" ON "_site_sections_v_blocks_wheel_cards_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_sections_v_blocks_wheel_cards_locales_parent_id_idx" ON "_site_sections_v_blocks_wheel_cards_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_sections_v_blocks_wheel_order_idx" ON "_site_sections_v_blocks_wheel" USING btree ("_order");
  CREATE INDEX "_site_sections_v_blocks_wheel_parent_id_idx" ON "_site_sections_v_blocks_wheel" USING btree ("_parent_id");
  CREATE INDEX "_site_sections_v_blocks_wheel_path_idx" ON "_site_sections_v_blocks_wheel" USING btree ("_path");
  CREATE INDEX "_site_sections_v_blocks_text_order_idx" ON "_site_sections_v_blocks_text" USING btree ("_order");
  CREATE INDEX "_site_sections_v_blocks_text_parent_id_idx" ON "_site_sections_v_blocks_text" USING btree ("_parent_id");
  CREATE INDEX "_site_sections_v_blocks_text_path_idx" ON "_site_sections_v_blocks_text" USING btree ("_path");
  CREATE UNIQUE INDEX "_site_sections_v_blocks_text_locales_locale_parent_id_unique" ON "_site_sections_v_blocks_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_sections_v_blocks_text_locales_parent_id_idx" ON "_site_sections_v_blocks_text_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_sections_v_blocks_image_text_order_idx" ON "_site_sections_v_blocks_image_text" USING btree ("_order");
  CREATE INDEX "_site_sections_v_blocks_image_text_parent_id_idx" ON "_site_sections_v_blocks_image_text" USING btree ("_parent_id");
  CREATE INDEX "_site_sections_v_blocks_image_text_path_idx" ON "_site_sections_v_blocks_image_text" USING btree ("_path");
  CREATE INDEX "_site_sections_v_blocks_image_text_photo_idx" ON "_site_sections_v_blocks_image_text" USING btree ("photo_id");
  CREATE UNIQUE INDEX "_site_sections_v_blocks_image_text_locales_locale_parent_id_" ON "_site_sections_v_blocks_image_text_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_sections_v_blocks_image_text_locales_parent_id_idx" ON "_site_sections_v_blocks_image_text_locales" USING btree ("_parent_id");
  CREATE INDEX "_site_sections_v_parent_idx" ON "_site_sections_v" USING btree ("parent_id");
  CREATE INDEX "_site_sections_v_version_version__order_idx" ON "_site_sections_v" USING btree ("version__order");
  CREATE INDEX "_site_sections_v_version_version_updated_at_idx" ON "_site_sections_v" USING btree ("version_updated_at");
  CREATE INDEX "_site_sections_v_version_version_created_at_idx" ON "_site_sections_v" USING btree ("version_created_at");
  CREATE INDEX "_site_sections_v_version_version__status_idx" ON "_site_sections_v" USING btree ("version__status");
  CREATE INDEX "_site_sections_v_created_at_idx" ON "_site_sections_v" USING btree ("created_at");
  CREATE INDEX "_site_sections_v_updated_at_idx" ON "_site_sections_v" USING btree ("updated_at");
  CREATE INDEX "_site_sections_v_snapshot_idx" ON "_site_sections_v" USING btree ("snapshot");
  CREATE INDEX "_site_sections_v_published_locale_idx" ON "_site_sections_v" USING btree ("published_locale");
  CREATE INDEX "_site_sections_v_latest_idx" ON "_site_sections_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_site_sections_v_locales_locale_parent_id_unique" ON "_site_sections_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_site_sections_v_locales_parent_id_idx" ON "_site_sections_v_locales" USING btree ("_parent_id");
  CREATE INDEX "pages__order_idx" ON "pages" USING btree ("_order");
  CREATE UNIQUE INDEX "pages_slug_idx" ON "pages" USING btree ("slug");
  CREATE INDEX "pages_updated_at_idx" ON "pages" USING btree ("updated_at");
  CREATE INDEX "pages_created_at_idx" ON "pages" USING btree ("created_at");
  CREATE INDEX "pages__status_idx" ON "pages" USING btree ("_status");
  CREATE UNIQUE INDEX "pages_locales_locale_parent_id_unique" ON "pages_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "pages_locales_parent_id_idx" ON "pages_locales" USING btree ("_parent_id");
  CREATE INDEX "pages_rels_order_idx" ON "pages_rels" USING btree ("order");
  CREATE INDEX "pages_rels_parent_idx" ON "pages_rels" USING btree ("parent_id");
  CREATE INDEX "pages_rels_path_idx" ON "pages_rels" USING btree ("path");
  CREATE INDEX "pages_rels_site_sections_id_idx" ON "pages_rels" USING btree ("site_sections_id");
  CREATE INDEX "_pages_v_parent_idx" ON "_pages_v" USING btree ("parent_id");
  CREATE INDEX "_pages_v_version_version__order_idx" ON "_pages_v" USING btree ("version__order");
  CREATE INDEX "_pages_v_version_version_slug_idx" ON "_pages_v" USING btree ("version_slug");
  CREATE INDEX "_pages_v_version_version_updated_at_idx" ON "_pages_v" USING btree ("version_updated_at");
  CREATE INDEX "_pages_v_version_version_created_at_idx" ON "_pages_v" USING btree ("version_created_at");
  CREATE INDEX "_pages_v_version_version__status_idx" ON "_pages_v" USING btree ("version__status");
  CREATE INDEX "_pages_v_created_at_idx" ON "_pages_v" USING btree ("created_at");
  CREATE INDEX "_pages_v_updated_at_idx" ON "_pages_v" USING btree ("updated_at");
  CREATE INDEX "_pages_v_snapshot_idx" ON "_pages_v" USING btree ("snapshot");
  CREATE INDEX "_pages_v_published_locale_idx" ON "_pages_v" USING btree ("published_locale");
  CREATE INDEX "_pages_v_latest_idx" ON "_pages_v" USING btree ("latest");
  CREATE UNIQUE INDEX "_pages_v_locales_locale_parent_id_unique" ON "_pages_v_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_pages_v_locales_parent_id_idx" ON "_pages_v_locales" USING btree ("_parent_id");
  CREATE INDEX "_pages_v_rels_order_idx" ON "_pages_v_rels" USING btree ("order");
  CREATE INDEX "_pages_v_rels_parent_idx" ON "_pages_v_rels" USING btree ("parent_id");
  CREATE INDEX "_pages_v_rels_path_idx" ON "_pages_v_rels" USING btree ("path");
  CREATE INDEX "_pages_v_rels_site_sections_id_idx" ON "_pages_v_rels" USING btree ("site_sections_id");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_site_sections_fk" FOREIGN KEY ("site_sections_id") REFERENCES "public"."site_sections"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_pages_fk" FOREIGN KEY ("pages_id") REFERENCES "public"."pages"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_site_sections_id_idx" ON "payload_locked_documents_rels" USING btree ("site_sections_id");
  CREATE INDEX "payload_locked_documents_rels_pages_id_idx" ON "payload_locked_documents_rels" USING btree ("pages_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_sections_blocks_wheel_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_sections_blocks_wheel_cards_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_sections_blocks_wheel" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_sections_blocks_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_sections_blocks_text_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_sections_blocks_image_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_sections_blocks_image_text_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_sections" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_sections_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v_blocks_wheel_cards" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v_blocks_wheel_cards_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v_blocks_wheel" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v_blocks_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v_blocks_text_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v_blocks_image_text" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v_blocks_image_text_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_site_sections_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "pages_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_locales" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_pages_v_rels" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "site_sections_blocks_wheel_cards" CASCADE;
  DROP TABLE "site_sections_blocks_wheel_cards_locales" CASCADE;
  DROP TABLE "site_sections_blocks_wheel" CASCADE;
  DROP TABLE "site_sections_blocks_text" CASCADE;
  DROP TABLE "site_sections_blocks_text_locales" CASCADE;
  DROP TABLE "site_sections_blocks_image_text" CASCADE;
  DROP TABLE "site_sections_blocks_image_text_locales" CASCADE;
  DROP TABLE "site_sections" CASCADE;
  DROP TABLE "site_sections_locales" CASCADE;
  DROP TABLE "_site_sections_v_blocks_wheel_cards" CASCADE;
  DROP TABLE "_site_sections_v_blocks_wheel_cards_locales" CASCADE;
  DROP TABLE "_site_sections_v_blocks_wheel" CASCADE;
  DROP TABLE "_site_sections_v_blocks_text" CASCADE;
  DROP TABLE "_site_sections_v_blocks_text_locales" CASCADE;
  DROP TABLE "_site_sections_v_blocks_image_text" CASCADE;
  DROP TABLE "_site_sections_v_blocks_image_text_locales" CASCADE;
  DROP TABLE "_site_sections_v" CASCADE;
  DROP TABLE "_site_sections_v_locales" CASCADE;
  DROP TABLE "pages" CASCADE;
  DROP TABLE "pages_locales" CASCADE;
  DROP TABLE "pages_rels" CASCADE;
  DROP TABLE "_pages_v" CASCADE;
  DROP TABLE "_pages_v_locales" CASCADE;
  DROP TABLE "_pages_v_rels" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_site_sections_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_pages_fk";
  
  DROP INDEX "payload_locked_documents_rels_site_sections_id_idx";
  DROP INDEX "payload_locked_documents_rels_pages_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "site_sections_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "pages_id";
  DROP TYPE "public"."enum_site_sections_blocks_wheel_cards_action_kind";
  DROP TYPE "public"."enum_site_sections_blocks_text_action_kind";
  DROP TYPE "public"."enum_site_sections_blocks_image_text_photo_side";
  DROP TYPE "public"."enum_site_sections_blocks_image_text_action_kind";
  DROP TYPE "public"."enum_site_sections_anchor";
  DROP TYPE "public"."enum_site_sections_status";
  DROP TYPE "public"."enum__site_sections_v_blocks_wheel_cards_action_kind";
  DROP TYPE "public"."enum__site_sections_v_blocks_text_action_kind";
  DROP TYPE "public"."enum__site_sections_v_blocks_image_text_photo_side";
  DROP TYPE "public"."enum__site_sections_v_blocks_image_text_action_kind";
  DROP TYPE "public"."enum__site_sections_v_version_anchor";
  DROP TYPE "public"."enum__site_sections_v_version_status";
  DROP TYPE "public"."enum__site_sections_v_published_locale";
  DROP TYPE "public"."enum_pages_status";
  DROP TYPE "public"."enum__pages_v_version_status";
  DROP TYPE "public"."enum__pages_v_published_locale";`)
}
