import * as migration_20261123_231830_initial from './20261123_231830_initial'
import * as migration_20261124_085133_maintenance_schedule from './20261124_085133_maintenance_schedule'
import * as migration_20261124_220354_google_backups from './20261124_220354_google_backups'
import * as migration_20261125_010000_admin_integrations from './20261125_010000_admin_integrations'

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
]
