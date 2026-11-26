import { type MigrateDownArgs, type MigrateUpArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "booking_settings" ALTER COLUMN "bookings_data_source_id" DROP NOT NULL;
    ALTER TABLE "_booking_settings_v" ALTER COLUMN "version_bookings_data_source_id" DROP NOT NULL;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
    ALTER TABLE "booking_settings" ALTER COLUMN "bookings_data_source_id" SET NOT NULL;
    ALTER TABLE "_booking_settings_v" ALTER COLUMN "version_bookings_data_source_id" SET NOT NULL;
  `)
}
