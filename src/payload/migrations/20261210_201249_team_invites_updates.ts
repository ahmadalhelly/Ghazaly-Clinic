import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_deployments_kind" AS ENUM('update', 'rollback');
  CREATE TYPE "public"."enum_deployments_status" AS ENUM('pending', 'running', 'succeeded', 'failed');
  CREATE TABLE "invites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"role_id" integer,
  	"max_uses" numeric,
  	"expires_at" timestamp(3) with time zone,
  	"active" boolean DEFAULT true,
  	"uses" numeric DEFAULT 0,
  	"created_by_id" integer,
  	"token_hash" varchar,
  	"sealed_token" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "deployments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum_deployments_kind" NOT NULL,
  	"status" "enum_deployments_status" NOT NULL,
  	"tag" varchar NOT NULL,
  	"from_tag" varchar,
  	"title" varchar,
  	"requested_by_id" integer,
  	"started_at" timestamp(3) with time zone,
  	"finished_at" timestamp(3) with time zone,
  	"error" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "site_update" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"github_token" varchar,
  	"updated_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone
  );
  
  ALTER TABLE "users" ADD COLUMN "invite_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "invites_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "deployments_id" integer;
  ALTER TABLE "invites" ADD CONSTRAINT "invites_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "invites" ADD CONSTRAINT "invites_created_by_id_users_id_fk" FOREIGN KEY ("created_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "deployments" ADD CONSTRAINT "deployments_requested_by_id_users_id_fk" FOREIGN KEY ("requested_by_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "invites_role_idx" ON "invites" USING btree ("role_id");
  CREATE INDEX "invites_active_idx" ON "invites" USING btree ("active");
  CREATE INDEX "invites_created_by_idx" ON "invites" USING btree ("created_by_id");
  CREATE UNIQUE INDEX "invites_token_hash_idx" ON "invites" USING btree ("token_hash");
  CREATE INDEX "invites_updated_at_idx" ON "invites" USING btree ("updated_at");
  CREATE INDEX "invites_created_at_idx" ON "invites" USING btree ("created_at");
  CREATE INDEX "deployments_status_idx" ON "deployments" USING btree ("status");
  CREATE INDEX "deployments_requested_by_idx" ON "deployments" USING btree ("requested_by_id");
  CREATE INDEX "deployments_updated_at_idx" ON "deployments" USING btree ("updated_at");
  CREATE INDEX "deployments_created_at_idx" ON "deployments" USING btree ("created_at");
  ALTER TABLE "users" ADD CONSTRAINT "users_invite_id_invites_id_fk" FOREIGN KEY ("invite_id") REFERENCES "public"."invites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_invites_fk" FOREIGN KEY ("invites_id") REFERENCES "public"."invites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_deployments_fk" FOREIGN KEY ("deployments_id") REFERENCES "public"."deployments"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_invite_idx" ON "users" USING btree ("invite_id");
  CREATE INDEX "payload_locked_documents_rels_invites_id_idx" ON "payload_locked_documents_rels" USING btree ("invites_id");
  CREATE INDEX "payload_locked_documents_rels_deployments_id_idx" ON "payload_locked_documents_rels" USING btree ("deployments_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "invites" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "deployments" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "site_update" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "invites" CASCADE;
  DROP TABLE "deployments" CASCADE;
  DROP TABLE "site_update" CASCADE;
  ALTER TABLE "users" DROP CONSTRAINT "users_invite_id_invites_id_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_invites_fk";
  
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_deployments_fk";
  
  DROP INDEX "users_invite_idx";
  DROP INDEX "payload_locked_documents_rels_invites_id_idx";
  DROP INDEX "payload_locked_documents_rels_deployments_id_idx";
  ALTER TABLE "users" DROP COLUMN "invite_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "invites_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "deployments_id";
  DROP TYPE "public"."enum_deployments_kind";
  DROP TYPE "public"."enum_deployments_status";`)
}
