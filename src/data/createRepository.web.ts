import { InMemoryRepository } from './inMemoryRepository';
import type { AppRepository } from './repository';

const isDevBuild =
  typeof __DEV__ !== 'undefined' ? __DEV__ : process.env.NODE_ENV !== 'production';

export function createRepository(): AppRepository {
  return new InMemoryRepository({ allowSyntheticInDev: isDevBuild });
}
