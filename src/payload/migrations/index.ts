import * as migration_20261123_231830_initial from './20261123_231830_initial';
import * as migration_20261124_085133_maintenance_schedule from './20261124_085133_maintenance_schedule';
import * as migration_20261124_220354_google_backups from './20261124_220354_google_backups';
import * as migration_20261125_010000_admin_integrations from './20261125_010000_admin_integrations';
import * as migration_20261126_033347_site_front from './20261126_033347_site_front';
import * as migration_20261126_101312_booking_sheet_link from './20261126_101312_booking_sheet_link';
import * as migration_20261126_152616_reel_import from './20261126_152616_reel_import';
import * as migration_20261126_154819_reel_placements from './20261126_154819_reel_placements';
import * as migration_20261126_155916_reel_platform_id from './20261126_155916_reel_platform_id';
import * as migration_20261126_160650_reel_more_placements from './20261126_160650_reel_more_placements';
import * as migration_20261126_165840_custom_sections_pages from './20261126_165840_custom_sections_pages';
import * as migration_20261210_201249_team_invites_updates from './20261210_201249_team_invites_updates';
import * as migration_20261210_213507_security_activity_alerts from './20261210_213507_security_activity_alerts';
import * as migration_20261210_215945_watermark_writing_visits from './20261210_215945_watermark_writing_visits';
import * as migration_20261211_111317_permission_overrides from './20261211_111317_permission_overrides';
import * as migration_20261211_112735_finance_permission from './20261211_112735_finance_permission';
import * as migration_20261211_155619_report_sections from './20261211_155619_report_sections';
import * as migration_20261211_191520_alert_events from './20261211_191520_alert_events';
import * as migration_20261211_221313_security_hardening from './20261211_221313_security_hardening';
import * as migration_20261211_224107_payroll from './20261211_224107_payroll';
import * as migration_20261212_015539_shared_cases from './20261212_015539_shared_cases';
import * as migration_20261212_092726_security_alerts from './20261212_092726_security_alerts';
import * as migration_20261212_093914_staff_presence from './20261212_093914_staff_presence';
import * as migration_20261212_094000_presence_for_presets from './20261212_094000_presence_for_presets';
import * as migration_20261212_100542_staff_photo from './20261212_100542_staff_photo';
import * as migration_20261213_133322_case_review_alert from './20261213_133322_case_review_alert';
import * as migration_20261213_145355_case_decisions from './20261213_145355_case_decisions';
import * as migration_20261213_164717_meta_billing from './20261213_164717_meta_billing';
import * as migration_20261213_173405_meta_compare from './20261213_173405_meta_compare';
import * as migration_20261213_192938_report_default_period from './20261213_192938_report_default_period';
import * as migration_20261213_200751_member_suspend from './20261213_200751_member_suspend';
import * as migration_20261213_204352_member_extra_permissions from './20261213_204352_member_extra_permissions';
import * as migration_20261213_212620_monthly_share_split from './20261213_212620_monthly_share_split';
import * as migration_20261222_071651_procedure_gallery from './20261222_071651_procedure_gallery';
import * as migration_20261222_125412_doctor_profile from './20261222_125412_doctor_profile';
import * as migration_20261222_153833_reel_publish_at from './20261222_153833_reel_publish_at';
import * as migration_20261222_160917_temporary_access from './20261222_160917_temporary_access';

export const migrations = [
  {
    up: migration_20261123_231830_initial.up,
    down: migration_20261123_231830_initial.down,
    name: '20261123_231830_initial',
  },
  {
    up: migration_20261124_085133_maintenance_schedule.up,
    down: migration_20261124_085133_maintenance_schedule.down,
    name: '20261124_085133_maintenance_schedule',
  },
  {
    up: migration_20261124_220354_google_backups.up,
    down: migration_20261124_220354_google_backups.down,
    name: '20261124_220354_google_backups',
  },
  {
    up: migration_20261125_010000_admin_integrations.up,
    down: migration_20261125_010000_admin_integrations.down,
    name: '20261125_010000_admin_integrations',
  },
  {
    up: migration_20261126_033347_site_front.up,
    down: migration_20261126_033347_site_front.down,
    name: '20261126_033347_site_front',
  },
  {
    up: migration_20261126_101312_booking_sheet_link.up,
    down: migration_20261126_101312_booking_sheet_link.down,
    name: '20261126_101312_booking_sheet_link',
  },
  {
    up: migration_20261126_152616_reel_import.up,
    down: migration_20261126_152616_reel_import.down,
    name: '20261126_152616_reel_import',
  },
  {
    up: migration_20261126_154819_reel_placements.up,
    down: migration_20261126_154819_reel_placements.down,
    name: '20261126_154819_reel_placements',
  },
  {
    up: migration_20261126_155916_reel_platform_id.up,
    down: migration_20261126_155916_reel_platform_id.down,
    name: '20261126_155916_reel_platform_id',
  },
  {
    up: migration_20261126_160650_reel_more_placements.up,
    down: migration_20261126_160650_reel_more_placements.down,
    name: '20261126_160650_reel_more_placements',
  },
  {
    up: migration_20261126_165840_custom_sections_pages.up,
    down: migration_20261126_165840_custom_sections_pages.down,
    name: '20261126_165840_custom_sections_pages',
  },
  {
    up: migration_20261210_201249_team_invites_updates.up,
    down: migration_20261210_201249_team_invites_updates.down,
    name: '20261210_201249_team_invites_updates',
  },
  {
    up: migration_20261210_213507_security_activity_alerts.up,
    down: migration_20261210_213507_security_activity_alerts.down,
    name: '20261210_213507_security_activity_alerts',
  },
  {
    up: migration_20261210_215945_watermark_writing_visits.up,
    down: migration_20261210_215945_watermark_writing_visits.down,
    name: '20261210_215945_watermark_writing_visits',
  },
  {
    up: migration_20261211_111317_permission_overrides.up,
    down: migration_20261211_111317_permission_overrides.down,
    name: '20261211_111317_permission_overrides',
  },
  {
    up: migration_20261211_112735_finance_permission.up,
    down: migration_20261211_112735_finance_permission.down,
    name: '20261211_112735_finance_permission',
  },
  {
    up: migration_20261211_155619_report_sections.up,
    down: migration_20261211_155619_report_sections.down,
    name: '20261211_155619_report_sections',
  },
  {
    up: migration_20261211_191520_alert_events.up,
    down: migration_20261211_191520_alert_events.down,
    name: '20261211_191520_alert_events',
  },
  {
    up: migration_20261211_221313_security_hardening.up,
    down: migration_20261211_221313_security_hardening.down,
    name: '20261211_221313_security_hardening',
  },
  {
    up: migration_20261211_224107_payroll.up,
    down: migration_20261211_224107_payroll.down,
    name: '20261211_224107_payroll',
  },
  {
    up: migration_20261212_015539_shared_cases.up,
    down: migration_20261212_015539_shared_cases.down,
    name: '20261212_015539_shared_cases',
  },
  {
    up: migration_20261212_092726_security_alerts.up,
    down: migration_20261212_092726_security_alerts.down,
    name: '20261212_092726_security_alerts',
  },
  {
    up: migration_20261212_093914_staff_presence.up,
    down: migration_20261212_093914_staff_presence.down,
    name: '20261212_093914_staff_presence',
  },
  {
    up: migration_20261212_094000_presence_for_presets.up,
    down: migration_20261212_094000_presence_for_presets.down,
    name: '20261212_094000_presence_for_presets',
  },
  {
    up: migration_20261212_100542_staff_photo.up,
    down: migration_20261212_100542_staff_photo.down,
    name: '20261212_100542_staff_photo',
  },
  {
    up: migration_20261213_133322_case_review_alert.up,
    down: migration_20261213_133322_case_review_alert.down,
    name: '20261213_133322_case_review_alert',
  },
  {
    up: migration_20261213_145355_case_decisions.up,
    down: migration_20261213_145355_case_decisions.down,
    name: '20261213_145355_case_decisions',
  },
  {
    up: migration_20261213_164717_meta_billing.up,
    down: migration_20261213_164717_meta_billing.down,
    name: '20261213_164717_meta_billing',
  },
  {
    up: migration_20261213_173405_meta_compare.up,
    down: migration_20261213_173405_meta_compare.down,
    name: '20261213_173405_meta_compare',
  },
  {
    up: migration_20261213_192938_report_default_period.up,
    down: migration_20261213_192938_report_default_period.down,
    name: '20261213_192938_report_default_period',
  },
  {
    up: migration_20261213_200751_member_suspend.up,
    down: migration_20261213_200751_member_suspend.down,
    name: '20261213_200751_member_suspend',
  },
  {
    up: migration_20261213_204352_member_extra_permissions.up,
    down: migration_20261213_204352_member_extra_permissions.down,
    name: '20261213_204352_member_extra_permissions',
  },
  {
    up: migration_20261213_212620_monthly_share_split.up,
    down: migration_20261213_212620_monthly_share_split.down,
    name: '20261213_212620_monthly_share_split',
  },
  {
    up: migration_20261222_071651_procedure_gallery.up,
    down: migration_20261222_071651_procedure_gallery.down,
    name: '20261222_071651_procedure_gallery',
  },
  {
    up: migration_20261222_125412_doctor_profile.up,
    down: migration_20261222_125412_doctor_profile.down,
    name: '20261222_125412_doctor_profile',
  },
  {
    up: migration_20261222_153833_reel_publish_at.up,
    down: migration_20261222_153833_reel_publish_at.down,
    name: '20261222_153833_reel_publish_at',
  },
  {
    up: migration_20261222_160917_temporary_access.up,
    down: migration_20261222_160917_temporary_access.down,
    name: '20261222_160917_temporary_access'
  },
];
