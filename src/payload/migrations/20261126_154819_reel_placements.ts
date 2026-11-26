import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_reels_placements" AS ENUM('videos', 'specialty');
  CREATE TYPE "public"."enum__reels_v_version_placements" AS ENUM('videos', 'specialty');
  CREATE TABLE "reels_placements" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_reels_placements",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  CREATE TABLE "_reels_v_version_placements" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum__reels_v_version_placements",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "reels_placements" ADD CONSTRAINT "reels_placements_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."reels"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_reels_v_version_placements" ADD CONSTRAINT "_reels_v_version_placements_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_reels_v"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "reels_placements_order_idx" ON "reels_placements" USING btree ("order");
  CREATE INDEX "reels_placements_parent_idx" ON "reels_placements" USING btree ("parent_id");
  CREATE INDEX "_reels_v_version_placements_order_idx" ON "_reels_v_version_placements" USING btree ("order");
  CREATE INDEX "_reels_v_version_placements_parent_idx" ON "_reels_v_version_placements" USING btree ("parent_id");`)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "reels_placements" CASCADE;
  DROP TABLE "_reels_v_version_placements" CASCADE;
  DROP TYPE "public"."enum_reels_placements";
  DROP TYPE "public"."enum__reels_v_version_placements";`)
}
