import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { postgresAdapter } from '@payloadcms/db-postgres'
import { lexicalEditor } from '@payloadcms/richtext-lexical'
import { ar } from '@payloadcms/translations/languages/ar'
import { buildConfig } from 'payload'
import sharp from 'sharp'

import { getEnv } from '@/lib/env'

import { Alerts } from './collections/Alerts'
import { Articles } from './collections/Articles'
import { AuditEntries } from './collections/AuditEntries'
import { BackupRuns } from './collections/BackupRuns'
import { BookingDrafts } from './collections/BookingDrafts'
import { CaseStudies } from './collections/CaseStudies'
import { Deployments } from './collections/Deployments'
import { Faqs } from './collections/Faqs'
import { Invites } from './collections/Invites'
import { LoginEvents } from './collections/LoginEvents'
import { Media } from './collections/Media'
import { Pages } from './collections/Pages'
import { CaseDecisions } from './collections/CaseDecisions'
import { PayrollMonths } from './collections/PayrollMonths'
import { Payslips } from './collections/Payslips'
import { ProcedureCategories } from './collections/ProcedureCategories'
import { Procedures } from './collections/Procedures'
import { Reels } from './collections/Reels'
import { Roles } from './collections/Roles'
import { SiteSections } from './collections/SiteSections'
import { StaffPresence } from './collections/StaffPresence'
import { Users } from './collections/Users'
import { Visits } from './collections/Visits'
import { Appearance } from './globals/Appearance'
import { BookingSettings } from './globals/BookingSettings'
import { Home } from './globals/Home'
import { Integrations } from './globals/Integrations'
import { Marketing } from './globals/Marketing'
import { Noor } from './globals/Noor'
import { Notifications } from './globals/Notifications'
import { Security } from './globals/Security'
import { Payroll } from './globals/Payroll'
import { ReportTargets } from './globals/ReportTargets'
import { Watermark } from './globals/Watermark'
import { withSecondStep } from './access/second-step'
import { SiteSettings } from './globals/SiteSettings'
import { SiteUpdate } from './globals/SiteUpdate'
import { expireConsents } from './jobs/expire-consents'
import { recoverBookingDrafts } from './jobs/recover-booking-drafts'
import { pruneLogs } from './jobs/prune-logs'
import { syncMetaBillingTask } from './jobs/sync-meta-billing'
import { withAuditTrail } from './hooks/record-change'
import { migrations } from './migrations'
import { seedFreshInstall } from './seed/site-content'

const dirname = path.dirname(fileURLToPath(import.meta.url))
const env = getEnv()
const tracked = withSecondStep(
  withAuditTrail({
    collections: [
      Users,
      Roles,
      Invites,
      Procedures,
      ProcedureCategories,
      CaseStudies,
      Reels,
      SiteSections,
      Pages,
      Articles,
      Faqs,
      Media,
      BookingDrafts,
      BackupRuns,
      Deployments,
      LoginEvents,
      AuditEntries,
      Alerts,
      Visits,
      Payslips,
      PayrollMonths,
      CaseDecisions,
      StaffPresence,
    ],
    globals: [
      Home,
      SiteSettings,
      Appearance,
      Noor,
      Marketing,
      Notifications,
      BookingSettings,
      Integrations,
      SiteUpdate,
      Security,
      Watermark,
      ReportTargets,
      Payroll,
    ],
  }),
)
const view = (file: string, name: string) => `@/payload/admin/views/${file}#${name}`

export default buildConfig({
  secret: env.PAYLOAD_SECRET,
  serverURL: env.SITE_URL,
  db: postgresAdapter({
    pool: { connectionString: env.DATABASE_URL },
    migrationDir: path.resolve(dirname, 'migrations'),
    prodMigrations: migrations,
  }),
  editor: lexicalEditor(),
  sharp,
  graphQL: { disable: true },
  cors: [env.SITE_URL],
  csrf: [env.SITE_URL],
  upload: { limits: { fileSize: 50 * 1024 * 1024 } },
  typescript: { outputFile: path.resolve(dirname, '../payload-types.ts') },

  i18n: {
    supportedLanguages: { ar },
    fallbackLanguage: 'ar',
    translations: { ar: { validation: { lessThanMin: 'أقل رقم مسموح {{min}}', greaterThanMax: 'أكبر رقم مسموح {{max}}' } } },
  },
  localization: {
    locales: [
      { code: 'ar', label: 'العربية', rtl: true },
      { code: 'en', label: 'English' },
    ],
    defaultLocale: 'ar',
    fallback: true,
  },

  admin: {
    user: Users.slug,
    avatar: 'default',
    importMap: { baseDir: path.resolve(dirname, '..') },
    meta: { titleSuffix: ' · لوحة الغزالي', icons: [{ url: '/favicon.ico' }] },
    theme: 'all',
    components: {
      Nav: '@/payload/admin/shell/Rail#Rail',
      actions: ['@/payload/admin/shell/HeaderActions#HeaderActions'],
      graphics: { Logo: '@/payload/admin/shell/Brand#LoginLogo', Icon: '@/payload/admin/shell/Brand#HeaderIcon' },
      afterLogin: ['@/payload/admin/components/ForgotPasswordNotice#ForgotPasswordNotice', '@/payload/admin/components/GoogleSignIn#GoogleSignIn'],
      views: {
        dashboard: { Component: view('Overview', 'Overview') },
        bookings: { Component: view('Bookings', 'BookingsView'), path: '/bookings', meta: { title: 'الحجوزات' } },
        leads: { Component: view('Leads', 'LeadsView'), path: '/leads', meta: { title: 'العملاء' } },
        noor: { Component: view('Noor', 'NoorView'), path: '/noor', meta: { title: 'نور' } },
        content: { Component: view('Content', 'ContentView'), path: '/content', meta: { title: 'المحتوى' } },
        reels: { Component: view('Content', 'ReelsView'), path: '/reels', meta: { title: 'الريلز' } },
        schedule: { Component: view('Schedule', 'ScheduleView'), path: '/schedule', meta: { title: 'الفروع والمواعيد' } },
        appearance: { Component: view('Appearance', 'AppearanceView'), path: '/appearance', meta: { title: 'المظهر' } },
        seo: { Component: view('Seo', 'SeoView'), path: '/seo', meta: { title: 'السيو واللغات' } },
        marketing: { Component: view('Marketing', 'MarketingView'), path: '/marketing', meta: { title: 'التسويق والحملات' } },
        reports: { Component: view('Reports', 'ReportsView'), path: '/reports', meta: { title: 'تقارير الأداء' } },
        budget: { Component: view('Budget', 'BudgetView'), path: '/budget', meta: { title: 'التقارير المالية' } },
        payroll: { Component: view('Payroll', 'PayrollView'), path: '/payroll', meta: { title: 'المرتبات والكوميشن' } },
        integrations: { Component: view('Integrations', 'IntegrationsView'), path: '/integrations', meta: { title: 'التكاملات' } },
        notifications: { Component: view('Notifications', 'NotificationsView'), path: '/notifications', meta: { title: 'الإشعارات والرسائل' } },
        team: { Component: view('Team', 'TeamView'), path: '/team', meta: { title: 'الفريق والصلاحيات' } },
        settings: { Component: view('Settings', 'SettingsView'), path: '/settings', meta: { title: 'الإعدادات العامة' } },
        backups: { Component: view('Backups', 'BackupsView'), path: '/backups', meta: { title: 'النسخ الاحتياطي' } },
        activity: { Component: view('Activity', 'ActivityView'), path: '/activity', meta: { title: 'سجل النشاط' } },
        updates: { Component: view('Updates', 'UpdatesView'), path: '/updates', meta: { title: 'تحديث الموقع' } },
        watermark: { Component: view('Watermark', 'WatermarkView'), path: '/watermark', meta: { title: 'العلامة المائية' } },
        writing: { Component: view('Writing', 'WritingView'), path: '/writing', meta: { title: 'مساعد الكتابة' } },
        stats: { Component: view('Stats', 'StatsView'), path: '/stats', meta: { title: 'زيارات الموقع' } },
      },
    },
  },

  collections: tracked.collections,
  globals: tracked.globals,

  // Loaded lazily so the Payload CLI, which runs this file outside Next's bundler, never touches the Notion SDK.
  onInit: async (payload) => {
    const { connectNotionToken } = await import('./integrations/notion-token')
    connectNotionToken(payload)
    await seedFreshInstall(payload)
  },

  jobs: {
    tasks: [recoverBookingDrafts, expireConsents, pruneLogs, syncMetaBillingTask],
    autoRun: [
      { cron: '* * * * *', queue: 'frequent' },
      { cron: '15 3 * * *', queue: 'daily' },
    ],
  },
})
