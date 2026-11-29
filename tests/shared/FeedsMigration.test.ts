import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Hermidata, RawFeed } from '../../scripts/shared/types';

const fake = vi.hoisted(() => ({
    flags: new Map<string, unknown>(),
    db: {
        get: async (_store: string, key: string) => fake.flags.get(key),
        put: async (_store: string, value: unknown, key: string) => { fake.flags.set(key, value); },
    },
}));

// explicit mocks: db.ts and the migration import each other, so the originals cannot be spread in here
vi.mock('../../scripts/shared/db/db', () => ({
    getDb: vi.fn(async () => fake.db),
    getAllHermidata: vi.fn(),
    getAllHermidataWithRss: vi.fn(async (all: Record<string, Hermidata>) =>
        Object.fromEntries(Object.entries(all).filter(([, h]) => h.rss.length > 0))),
    readAllHermidata: vi.fn(),
    readAllRawFeeds: vi.fn(),
    removeRawFeeds: vi.fn(),
}));
vi.mock('../../scripts/shared/db/Storage', () => ({
    getAllRawFeeds: vi.fn(),
    getHermidataViaKey: vi.fn(),
    moveHermidata: vi.fn(),
    removeHermidata: vi.fn(),
    setAllHermidata: vi.fn(),
    setAllRawFeeds: vi.fn(),
}));

import { readAllHermidata, readAllRawFeeds, removeRawFeeds } from '../../scripts/shared/db/db';
import { setAllHermidata, setAllRawFeeds } from '../../scripts/shared/db/Storage';
import { HermidataMigration } from '../../scripts/shared/migration/Hermidata';

const FLAG = 'migrated_Feeds_V2';
const item = { title: 'Series Chapter 5', link: 'https://site.com/series/5', pubDate: new Date(0), guid: 'g5' };

/** An entry with one V1 feed on it ( no id yet ), read on `url`. */
function entry(id: string, url: string, latestItem: unknown = item): Hermidata {
    return {
        id, title: 'Series',
        chapter: { bookmarkInUse: 'bm', bookmarks: { bm: { url } } },
        rss: [{ title: 'Feed', url: 'https://site.com/rss', image: null, domain: 'site.com', lastFetched: null, latestItem }],
    } as unknown as Hermidata;
}
const rawFeedV1 = (url: string, items: unknown[] = [item]) =>
    ({ title: 'Feed', url, domain: 'site.com', lastFetched: '', lastBuildDate: new Date(0), image: '', items, lastToken: null }) as unknown as RawFeed;

function library(entries: Hermidata[], rawFeeds: RawFeed[]) {
    vi.mocked(readAllHermidata).mockResolvedValue(Object.fromEntries(entries.map(h => [h.id, h])));
    vi.mocked(readAllRawFeeds).mockResolvedValue(Object.fromEntries(rawFeeds.map(f => [f.url, f])));
}

beforeEach(() => {
    vi.clearAllMocks();
    fake.flags.clear();
    vi.mocked(setAllHermidata).mockResolvedValue(undefined);
    vi.mocked(setAllRawFeeds).mockResolvedValue(undefined);
    vi.mocked(removeRawFeeds).mockResolvedValue(undefined);
});

describe('HermidataMigration.migrateFeedsToLatest', () => {
    it('migrates feeds and raw feeds, then marks itself done', async () => {
        library([entry('a', 'https://site.com/series/1')], [rawFeedV1('https://site.com/rss')]);

        await HermidataMigration.migrateFeedsToLatest();

        expect(vi.mocked(setAllRawFeeds).mock.calls[0][0]).toEqual([expect.objectContaining({ url: 'https://site.com/rss', id: expect.any(String), latestItem: expect.objectContaining({ link: item.link }) })]);
        expect(vi.mocked(setAllHermidata).mock.calls[0][0][0].rss[0]).toMatchObject({ id: expect.any(String), latestItem: { link: item.link } });
        expect(fake.flags.get(FLAG)).toBe(true);
    });

    it('is not marked done when a write fails, and the failure reaches the caller', async () => {
        library([entry('a', 'https://site.com/series/1')], []);
        vi.mocked(setAllHermidata).mockRejectedValue(new Error('QuotaExceededError'));

        await expect(HermidataMigration.migrateFeedsToLatest()).rejects.toThrow('QuotaExceededError');
        expect(fake.flags.has(FLAG)).toBe(false);
    });

    it('waits for its writes before marking itself done', async () => {
        library([entry('a', 'https://site.com/series/1')], []);
        let finishWrite!: () => void;
        vi.mocked(setAllHermidata).mockReturnValue(new Promise<void>(resolve => { finishWrite = resolve; }));

        const running = HermidataMigration.migrateFeedsToLatest();
        await new Promise(resolve => setTimeout(resolve, 0));
        expect(fake.flags.has(FLAG)).toBe(false);

        finishWrite();
        await running;
        expect(fake.flags.get(FLAG)).toBe(true);
    });

    it('a library that cannot be read removes nothing and stays to do', async () => {
        vi.mocked(readAllHermidata).mockRejectedValue(new Error('read failed'));
        vi.mocked(readAllRawFeeds).mockResolvedValue({ 'https://site.com/rss': rawFeedV1('https://site.com/rss') });

        await expect(HermidataMigration.migrateFeedsToLatest()).rejects.toThrow('read failed');
        expect(removeRawFeeds).not.toHaveBeenCalled();
        expect(fake.flags.has(FLAG)).toBe(false);
    });

    it('bad data is handled per item instead of stopping the migration', async () => {
        library(
            [
                entry('bad-url', 'not a url'),
                entry('no-item', 'https://site.com/series/2', null),
                entry('fine', 'https://site.com/series/3'),
            ],
            [rawFeedV1('https://site.com/rss', []), rawFeedV1('also not a url'), rawFeedV1('https://other.com/rss')],
        );

        await HermidataMigration.migrateFeedsToLatest();

        // a raw feed without items and one on a site no entry is on go; one with an unreadable url is left alone
        expect(vi.mocked(removeRawFeeds).mock.calls[0][0].sort()).toEqual(['https://other.com/rss', 'https://site.com/rss']);
        const saved = vi.mocked(setAllHermidata).mock.calls[0][0];
        expect(saved.map(h => h.id).sort()).toEqual(['bad-url', 'fine']);   // 'no-item' has nothing to migrate it with
        expect(fake.flags.get(FLAG)).toBe(true);
    });
});
