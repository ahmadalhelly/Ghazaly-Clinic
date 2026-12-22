import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "home_doctor_career" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"period" varchar
  );
  
  CREATE TABLE "home_doctor_career_locales" (
  	"title" varchar,
  	"place" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" varchar NOT NULL
  );
  
  CREATE TABLE "home_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  CREATE TABLE "_home_v_version_doctor_career" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"period" varchar,
  	"_uuid" varchar
  );
  
  CREATE TABLE "_home_v_version_doctor_career_locales" (
  	"title" varchar,
  	"place" varchar,
  	"id" serial PRIMARY KEY NOT NULL,
  	"_locale" "_locales" NOT NULL,
  	"_parent_id" integer NOT NULL
  );
  
  CREATE TABLE "_home_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"media_id" integer
  );
  
  ALTER TABLE "home_locales" ADD COLUMN "doctor_story" varchar;
  ALTER TABLE "_home_v_locales" ADD COLUMN "version_doctor_story" varchar;
  ALTER TABLE "home_doctor_career" ADD CONSTRAINT "home_doctor_career_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_doctor_career_locales" ADD CONSTRAINT "home_doctor_career_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."home_doctor_career"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_rels" ADD CONSTRAINT "home_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."home"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "home_rels" ADD CONSTRAINT "home_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_version_doctor_career" ADD CONSTRAINT "_home_v_version_doctor_career_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_version_doctor_career_locales" ADD CONSTRAINT "_home_v_version_doctor_career_locales_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_home_v_version_doctor_career"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_rels" ADD CONSTRAINT "_home_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_home_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_home_v_rels" ADD CONSTRAINT "_home_v_rels_media_fk" FOREIGN KEY ("media_id") REFERENCES "public"."media"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "home_doctor_career_order_idx" ON "home_doctor_career" USING btree ("_order");
  CREATE INDEX "home_doctor_career_parent_id_idx" ON "home_doctor_career" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "home_doctor_career_locales_locale_parent_id_unique" ON "home_doctor_career_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "home_doctor_career_locales_parent_id_idx" ON "home_doctor_career_locales" USING btree ("_parent_id");
  CREATE INDEX "home_rels_order_idx" ON "home_rels" USING btree ("order");
  CREATE INDEX "home_rels_parent_idx" ON "home_rels" USING btree ("parent_id");
  CREATE INDEX "home_rels_path_idx" ON "home_rels" USING btree ("path");
  CREATE INDEX "home_rels_media_id_idx" ON "home_rels" USING btree ("media_id");
  CREATE INDEX "_home_v_version_doctor_career_order_idx" ON "_home_v_version_doctor_career" USING btree ("_order");
  CREATE INDEX "_home_v_version_doctor_career_parent_id_idx" ON "_home_v_version_doctor_career" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "_home_v_version_doctor_career_locales_locale_parent_id_uniqu" ON "_home_v_version_doctor_career_locales" USING btree ("_locale","_parent_id");
  CREATE INDEX "_home_v_version_doctor_career_locales_parent_id_idx" ON "_home_v_version_doctor_career_locales" USING btree ("_parent_id");
  CREATE INDEX "_home_v_rels_order_idx" ON "_home_v_rels" USING btree ("order");
  CREATE INDEX "_home_v_rels_parent_idx" ON "_home_v_rels" USING btree ("parent_id");
  CREATE INDEX "_home_v_rels_path_idx" ON "_home_v_rels" USING btree ("path");
  CREATE INDEX "_home_v_rels_media_id_idx" ON "_home_v_rels" USING btree ("media_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "home_doctor_career" CASCADE;
  DROP TABLE "home_doctor_career_locales" CASCADE;
  DROP TABLE "home_rels" CASCADE;
  DROP TABLE "_home_v_version_doctor_career" CASCADE;
  DROP TABLE "_home_v_version_doctor_career_locales" CASCADE;
  DROP TABLE "_home_v_rels" CASCADE;
  ALTER TABLE "home_locales" DROP COLUMN "doctor_story";
  ALTER TABLE "_home_v_locales" DROP COLUMN "version_doctor_story";`)
}
