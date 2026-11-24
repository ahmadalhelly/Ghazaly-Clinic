import * as migration_20261123_231830_initial from './20261123_231830_initial';
import * as migration_20261124_085133_maintenance_schedule from './20261124_085133_maintenance_schedule';

export const migrations = [
  {
    up: migration_20261123_231830_initial.up,
    down: migration_20261123_231830_initial.down,
    name: '20261123_231830_initial',
  },
  {
    up: migration_20261124_085133_maintenance_schedule.up,
    down: migration_20261124_085133_maintenance_schedule.down,
    name: '20261124_085133_maintenance_schedule'
  },
];
