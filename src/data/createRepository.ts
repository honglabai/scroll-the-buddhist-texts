import type { AppRepository } from './repository';
import { SqliteRepository } from './sqliteRepository';

const isDevBuild =
  typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

export function createRepository(): AppRepository {
  return new SqliteRepository({ allowSyntheticInDev: isDevBuild });
}
