/**
 * Regression test for the native (Android/iOS) SQLite repository.
 * Runs the real SqliteRepository against a real SQLite engine (node:sqlite),
 * mocking only the expo-sqlite async API surface.
 *
 * Guards against: "no such table: works" on first launch (Google Play 1.0.0 bug).
 */
/* eslint-disable @typescript-eslint/no-explicit-any */

jest.mock('expo-sqlite', () => {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const { DatabaseSync } = require('node:sqlite');
  const dbs = new Map<string, any>();
  const wrap = (raw: any) => ({
    execAsync: async (sql: string) => raw.exec(sql),
    runAsync: async (sql: string, ...params: any[]) => {
      const r = raw.prepare(sql).run(...params.flat());
      return { changes: Number(r.changes), lastInsertRowId: Number(r.lastInsertRowid) };
    },
    getAllAsync: async (sql: string, ...params: any[]) => raw.prepare(sql).all(...params.flat()),
    getFirstAsync: async (sql: string, ...params: any[]) => raw.prepare(sql).get(...params.flat()) ?? null,
    withTransactionAsync: async (fn: () => Promise<void>) => {
      raw.exec('BEGIN');
      try {
        await fn();
        raw.exec('COMMIT');
      } catch (e) {
        raw.exec('ROLLBACK');
        throw e;
      }
    },
    closeAsync: async () => raw.close(),
  });
  return {
    openDatabaseAsync: async (name: string) => {
      if (!dbs.has(name)) dbs.set(name, wrap(new DatabaseSync(':memory:')));
      return dbs.get(name);
    },
    __reset: () => dbs.clear(),
  };
});

import { SqliteRepository } from '../src/data/sqliteRepository';
import { OPEN_CONTENT_PACK } from '../src/data/openContentPack';

describe('SqliteRepository (native) first launch', () => {
  beforeEach(() => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    require('expo-sqlite').__reset();
  });

  it('initializes fresh databases without "no such table" errors and loads all verse cards', async () => {
    const repo = new SqliteRepository({ allowSyntheticInDev: true });
    await expect(repo.initialize(OPEN_CONTENT_PACK)).resolves.toBeUndefined();

    const works = await repo.getWorks();
    expect(works.length).toBeGreaterThan(0);
    const editions = await repo.getAllEditions();
    expect(editions.length).toBeGreaterThan(0);

    const work = works[0];
    const segments = await repo.getSegmentsForWork(work.id);
    expect(segments.length).toBeGreaterThanOrEqual(1000);

    const koEdition = editions.find((e) => e.workId === work.id && e.lang === 'ko' && !e.isOriginal);
    expect(koEdition).toBeDefined();
    const text = await repo.getSegmentText(segments[0].id, koEdition!.id);
    expect(text?.text.length).toBeGreaterThan(0);

    const settings = await repo.getSettings();
    expect(settings).toBeDefined();
  });

  it('re-initializes (second app launch) idempotently', async () => {
    const repo1 = new SqliteRepository({ allowSyntheticInDev: true });
    await repo1.initialize(OPEN_CONTENT_PACK);
    const repo2 = new SqliteRepository({ allowSyntheticInDev: true });
    await expect(repo2.initialize(OPEN_CONTENT_PACK)).resolves.toBeUndefined();
    expect((await repo2.getWorks()).length).toBeGreaterThan(0);
  });

  it('persists personal data (bookmarks, progress) in the private DB', async () => {
    const repo = new SqliteRepository({ allowSyntheticInDev: true });
    await repo.initialize(OPEN_CONTENT_PACK);
    const work = (await repo.getWorks())[0];
    const seg = (await repo.getSegmentsForWork(work.id))[0];
    const ed = (await repo.getEditionsForWork(work.id))[0];
    expect(await repo.toggleBookmark('local', seg.id, ed.id)).toBe(true);
    expect((await repo.getBookmarks('local')).length).toBe(1);
  });
});
