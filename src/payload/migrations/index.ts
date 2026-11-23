import * as migration_20261123_231830_initial from './20261123_231830_initial';

export const migrations = [
  {
    up: migration_20261123_231830_initial.up,
    down: migration_20261123_231830_initial.down,
    name: '20261123_231830_initial'
  },
];
