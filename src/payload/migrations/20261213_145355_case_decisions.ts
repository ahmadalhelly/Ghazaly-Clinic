import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_case_decisions_choice" AS ENUM('share', 'member', 'exclude');
  CREATE TABLE "case_decisions" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"month" varchar NOT NULL,
  	"key" varchar NOT NULL,
  	"choice" "enum_case_decisions_choice" NOT NULL,
  	"member_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "case_decisions_id" integer;
  ALTER TABLE "case_decisions" ADD CONSTRAINT "case_decisions_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "case_decisions_month_idx" ON "case_decisions" USING btree ("month");
  CREATE UNIQUE INDEX "case_decisions_key_idx" ON "case_decisions" USING btree ("key");
  CREATE INDEX "case_decisions_member_idx" ON "case_decisions" USING btree ("member_id");
  CREATE INDEX "case_decisions_updated_at_idx" ON "case_decisions" USING btree ("updated_at");
  CREATE INDEX "case_decisions_created_at_idx" ON "case_decisions" USING btree ("created_at");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_case_decisions_fk" FOREIGN KEY ("case_decisions_id") REFERENCES "public"."case_decisions"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_case_decisions_id_idx" ON "payload_locked_documents_rels" USING btree ("case_decisions_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "case_decisions" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "case_decisions" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_case_decisions_fk";
  
  DROP INDEX "payload_locked_documents_rels_case_decisions_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "case_decisions_id";
  DROP TYPE "public"."enum_case_decisions_choice";`)
}
