import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

// The manager and doctor roles made from the presets get the new permission, like a fresh preset would.
// A separate migration because Postgres can't use an enum value in the transaction that added it.
export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    INSERT INTO "roles_permissions" ("order", "parent_id", "value")
    SELECT COALESCE(MAX(p."order"), 0) + 1, r."id", 'presence'
    FROM "roles" r
    LEFT JOIN "roles_permissions" p ON p."parent_id" = r."id"
    WHERE r."name" IN ('مدير', 'طبيب')
      AND NOT EXISTS (SELECT 1 FROM "roles_permissions" e WHERE e."parent_id" = r."id" AND e."value" = 'presence')
    GROUP BY r."id";
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    DELETE FROM "roles_permissions" WHERE "value" = 'presence' AND "parent_id" IN (SELECT "id" FROM "roles" WHERE "name" IN ('مدير', 'طبيب'));
  `)
}
