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

  it('rejects incomplete backup JSON without erasing existing personal records', async () => {
    const repo = new SqliteRepository({ allowSyntheticInDev: true });
    await repo.initialize(OPEN_CONTENT_PACK);
    const work = (await repo.getWorks())[0];
    const seg = (await repo.getSegmentsForWork(work.id))[0];
    const ed = (await repo.getEditionsForWork(work.id))[0];
    await repo.toggleBookmark('local', seg.id, ed.id);
    await repo.saveNote('local', seg.id, '소중한 수행 기록');

    // Missing required arrays (bookmarks/notes/...) and settings
    const incompleteBackup = { version: 1, profileId: 'local', exportedAt: '2026-01-01T00:00:00Z' } as any;
    await expect(repo.importPersonalData(incompleteBackup)).rejects.toThrow(/불완전/);

    // Existing records must remain completely intact
    expect((await repo.getBookmarks('local')).length).toBe(1);
    expect((await repo.getNotes('local')).length).toBe(1);
  });

  it('serializes concurrent writes and resumes progress remapping after interrupted pack upgrade', async () => {
    const repo = new SqliteRepository({ allowSyntheticInDev: true });
    await repo.initialize(OPEN_CONTENT_PACK);
    const work = (await repo.getWorks())[0];
    const segs = await repo.getSegmentsForWork(work.id);
    const ed = (await repo.getEditionsForWork(work.id))[0];

    // Run concurrent writes to verify serialized execution without nested transaction errors
    await Promise.all([
      repo.toggleBookmark('local', segs[0].id, ed.id),
      repo.saveNote('local', segs[0].id, '메모 1'),
      repo.saveNote('local', segs[1].id, '메모 2'),
      repo.saveReadingProgress({
        profileId: 'local',
        workId: work.id,
        editionId: ed.id,
        segmentId: 'legacy-interrupted-seg',
        offset: 0,
        mode: 'sequential',
        updatedAt: '2026-12-01T00:00:00Z',
      }),
    ]);

    // Simulate crash between publicDb commit and privateDb remapping:
    // publicDb has the new alignment & pack version, privateDb has NOT recorded migrated_content_pack_version
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pubDb = await require('expo-sqlite').openDatabaseAsync('scripture_public.db');
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const privDb = await require('expo-sqlite').openDatabaseAsync('personal_private.db');
    await pubDb.runAsync(
      "INSERT OR REPLACE INTO segment_alignment (from_id, to_id, relationship) VALUES ('legacy-interrupted-seg', ?, '1:1')",
      segs[2].id
    );
    await privDb.runAsync("DELETE FROM settings WHERE key = 'migrated_content_pack_version'");

    // Second launch sees matching public pack_meta version, yet detects missing private migration marker & remaps
    const repoAfterRestart = new SqliteRepository({ allowSyntheticInDev: true });
    await repoAfterRestart.initialize(OPEN_CONTENT_PACK);

    const remapped = await repoAfterRestart.getReadingProgress('local', work.id, 'sequential');
    expect(remapped?.segmentId).toBe(segs[2].id);

    // Batch text fetch & search verification
    const textMap = await repoAfterRestart.getSegmentTextsForEdition(ed.id);
    expect(textMap.size).toBeGreaterThan(0);
    const searchHits = await repoAfterRestart.searchSegments('마음', undefined, 'ko');
    expect(searchHits.length).toBeGreaterThan(0);
  });
});
