import { beforeEach, describe, expect, it, vi } from 'vitest';
import { HERMIDATA_VERSION } from '../../scripts/shared/constants';
import type { Hermidata } from '../../scripts/shared/types';

// In-memory stand-in for the IndexedDB stores db.ts uses, whose writes can be made to fail
const fake = vi.hoisted(() => {
    const stores = new Map<string, Map<string, unknown>>();
    const storeOf = (name: string) => {
        if (!stores.has(name)) stores.set(name, new Map());
        return stores.get(name)!;
    };
    const state = { failWrites: false, committed: [] as string[] };
    const write = (apply: () => void) => {
        if (state.failWrites) return Promise.reject(new Error('QuotaExceededError'));
        apply();
        return Promise.resolve();
    };
    const put = (name: string, value: unknown, key?: string) =>
        write(() => storeOf(name).set(key ?? (value as { id: string }).id, value));
    const remove = (name: string, key: string) => write(() => storeOf(name).delete(key));
    const db = {
        get: async (name: string, key: string) => storeOf(name).get(key),
        getAll: async (name: string) => [...storeOf(name).values()],
        put,
        delete: remove,
        transaction: (name: string) => {
            let settle!: () => void;
            const done = new Promise<void>((resolve, reject) => {
                settle = () => (state.failWrites ? reject(new Error('transaction aborted')) : resolve());
            });
            // the transaction commits once the test's microtasks ran, like a real one after its last request
            queueMicrotask(() => queueMicrotask(() => { state.committed.push(name); settle(); }));
            return {
                done,
                store: {
                    get: async (key: string) => storeOf(name).get(key),
                    put: (value: unknown, key?: string) => put(name, value, key),
                    delete: (key: string) => remove(name, key),
                },
            };
        },
    };
    return { stores, storeOf, db, state, syncData: {} as Record<string, unknown> };
});

vi.mock('idb', () => ({ openDB: vi.fn(async () => fake.db) }));
vi.mock('../../scripts/shared/sync/syncClient', () => ({ pushToSync: vi.fn(), removeFromSync: vi.fn() }));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    ext: { storage: { sync: { get: (_keys: null, cb: (data: Record<string, unknown>) => void) => cb(fake.syncData) } } },
}));

import { dbUpdateImageKey, migrateFromChromeStorage, migrateHermidataToLatest, putAllHermidata, putAllRawFeeds, putHermidata } from '../../scripts/shared/db/db';
import { pushToSync } from '../../scripts/shared/sync/syncClient';
import { HermidataMigration } from '../../scripts/shared/migration/Hermidata';

const entry = (id: string, version = HERMIDATA_VERSION) => ({ id, version, title: id }) as unknown as Hermidata;
const migrationFlag = `migrated_Hermidata_v${HERMIDATA_VERSION}`;
type MigrationResult = ReturnType<typeof HermidataMigration.migrateAllHermidataToLatest>;
const migrated = (old: unknown, ok = true) =>
    ({ result: ok ? { ...(old as Hermidata), version: HERMIDATA_VERSION } : old, isMigratedSuccessfully: ok }) as MigrationResult;

beforeEach(() => {
    fake.stores.clear();
    fake.state.failWrites = false;
    fake.state.committed = [];
    fake.syncData = {};
    vi.restoreAllMocks();
    vi.mocked(pushToSync).mockClear();
});

describe('writes report failures to the caller', () => {
    it('putHermidata rejects, and does not tell sync about a change that was not stored', async () => {
        fake.state.failWrites = true;
        await expect(putHermidata(entry('a'))).rejects.toThrow();
        expect(pushToSync).not.toHaveBeenCalled();
    });

    it('putAllHermidata and putAllRawFeeds reject when the transaction fails', async () => {
        fake.state.failWrites = true;
        await expect(putAllHermidata([entry('a')])).rejects.toThrow();
        await expect(putAllRawFeeds([{ url: 'https://example.com/rss' } as never])).rejects.toThrow();
    });

    it('migrateFromChromeStorage rejects instead of waiting forever when its write fails', async () => {
        fake.syncData = { old: { title: 'Old entry' } };
        fake.state.failWrites = true;
        await expect(migrateFromChromeStorage()).rejects.toThrow();
    });
});

describe('dbUpdateImageKey', () => {
    it('resolves after the move is committed', async () => {
        const blob = new Blob(['cover']);
        fake.storeOf('images').set('old', blob);

        await dbUpdateImageKey('old', 'new');

        expect(fake.state.committed).toContain('images');
        expect(fake.storeOf('images').get('new')).toBe(blob);
        expect(fake.storeOf('images').has('old')).toBe(false);
    });

    it('rejects when the move fails', async () => {
        fake.storeOf('images').set('old', new Blob(['cover']));
        fake.state.failWrites = true;
        await expect(dbUpdateImageKey('old', 'new')).rejects.toThrow();
    });
});

describe('migrateHermidataToLatest', () => {
    /** One entry migrates, the other one cannot. */
    function seedOldEntries() {
        fake.storeOf('hermidata').set('ok', entry('ok', 12));
        fake.storeOf('hermidata').set('bad', entry('bad', 12));
        return vi.spyOn(HermidataMigration, 'migrateAllHermidataToLatest').mockImplementation(old => migrated(old, (old as Hermidata).id === 'ok'));
    }

    it('is not marked done while an entry failed, and the next start only retries that one', async () => {
        const migrate = seedOldEntries();

        await migrateHermidataToLatest();
        expect(fake.storeOf('settings').get(migrationFlag)).toBeUndefined();
        expect(fake.storeOf('hermidata').get('ok')).toMatchObject({ version: HERMIDATA_VERSION });

        migrate.mockClear();
        await migrateHermidataToLatest();
        expect(migrate.mock.calls.map(([h]) => (h as Hermidata).id)).toEqual(['bad']);
    });

    it('is marked done once every entry made it', async () => {
        const migrate = seedOldEntries();
        await migrateHermidataToLatest();

        migrate.mockImplementation(old => migrated(old));
        await migrateHermidataToLatest();

        expect(fake.storeOf('settings').get(migrationFlag)).toBe(true);
    });

    it('is not marked done when storing the migrated entries fails', async () => {
        seedOldEntries();
        fake.state.failWrites = true;

        await expect(migrateHermidataToLatest()).rejects.toThrow();
        expect(fake.storeOf('settings').get(migrationFlag)).toBeUndefined();
    });
});
