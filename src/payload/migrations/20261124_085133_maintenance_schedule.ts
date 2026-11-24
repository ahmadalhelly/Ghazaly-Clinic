import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_locales" ALTER COLUMN "maintenance_message" SET DEFAULT 'بنجهّز حاجات جديدة على الموقع وراجعين قريب. للحجز أو أي سؤال كلمنا على واتساب.';
  ALTER TABLE "_site_settings_v_locales" ALTER COLUMN "version_maintenance_message" SET DEFAULT 'بنجهّز حاجات جديدة على الموقع وراجعين قريب. للحجز أو أي سؤال كلمنا على واتساب.';
  ALTER TABLE "site_settings" ADD COLUMN "maintenance_until" timestamp(3) with time zone;
  ALTER TABLE "site_settings" ADD COLUMN "maintenance_show_whatsapp" boolean DEFAULT true;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_maintenance_until" timestamp(3) with time zone;
  ALTER TABLE "_site_settings_v" ADD COLUMN "version_maintenance_show_whatsapp" boolean DEFAULT true;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "site_settings_locales" ALTER COLUMN "maintenance_message" DROP DEFAULT;
  ALTER TABLE "_site_settings_v_locales" ALTER COLUMN "version_maintenance_message" DROP DEFAULT;
  ALTER TABLE "site_settings" DROP COLUMN "maintenance_until";
  ALTER TABLE "site_settings" DROP COLUMN "maintenance_show_whatsapp";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_maintenance_until";
  ALTER TABLE "_site_settings_v" DROP COLUMN "version_maintenance_show_whatsapp";`)
}
