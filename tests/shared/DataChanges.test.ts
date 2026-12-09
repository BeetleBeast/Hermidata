// A page hears about what other pages ( and the background ) wrote, so it can show it without a reload.

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const fake = vi.hoisted(() => {
    const state = { failWrites: false };
    const write = () => state.failWrites ? Promise.reject(new Error('QuotaExceededError')) : Promise.resolve();
    const db = {
        get: async () => undefined,
        put: write,
        delete: write,
        transaction: () => ({ done: Promise.resolve(), store: { get: async () => new Blob(['cover']), put: write, delete: write }, objectStore: () => ({ clear: write }) }),
    };
    return { state, db };
});

vi.mock('idb', () => ({ openDB: vi.fn(async () => fake.db) }));
vi.mock('../../scripts/shared/sync/syncClient', () => ({ pushToSync: vi.fn(), removeFromSync: vi.fn() }));

import * as db from '../../scripts/shared/db/db';
import { announceChange, onDataChanged, type ChangedStore } from '../../scripts/shared/db/changes';

/** Stands for another extension page: a channel of its own with the same name */
const otherPage = new BroadcastChannel('hermidata-changes');
const heardElsewhere: ChangedStore[] = [];
otherPage.onmessage = event => heardElsewhere.push((event as MessageEvent<ChangedStore>).data);

/** Long enough for a channel message to arrive */
const delivered = () => new Promise(resolve => setTimeout(resolve, 30));

beforeEach(async () => {
    await delivered();
    heardElsewhere.length = 0;
    fake.state.failWrites = false;
});

describe('every database write is announced to the other pages', () => {
    const entry = { id: 'a' } as never;
    const feed = { url: 'https://example.com/rss' } as never;
    const writes: [string, ChangedStore, () => Promise<unknown>][] = [
        ['putHermidata', 'hermidata', () => db.putHermidata(entry)],
        ['putAllHermidata', 'hermidata', () => db.putAllHermidata([entry])],
        ['deleteHermidata', 'hermidata', () => db.deleteHermidata('a')],
        ['putRawFeed', 'feeds', () => db.putRawFeed(feed)],
        ['putAllRawFeeds', 'feeds', () => db.putAllRawFeeds([feed])],
        ['deleteRawFeed', 'feeds', () => db.deleteRawFeed('u')],
        ['removeRawFeeds', 'feeds', () => db.removeRawFeeds(['u'])],
        ['dbSaveImage', 'images', () => db.dbSaveImage('a', new Blob())],
        ['dbSaveAllImages', 'images', () => db.dbSaveAllImages({ a: new Blob() })],
        ['dbUpdateImageKey', 'images', () => db.dbUpdateImageKey('a', 'b')],
        ['dbDeleteImage', 'images', () => db.dbDeleteImage('a')],
        ['putSettings', 'settings', () => db.putSettings({} as never)],
    ];

    it.each(writes)('%s announces %s', async (_name, store, write) => {
        await write();
        await delivered();
        expect(heardElsewhere).toEqual([store]);
    });

    it('says nothing about a write that failed', async () => {
        fake.state.failWrites = true;
        await db.putHermidata(entry).catch(() => {});
        await db.deleteHermidata('a');
        await delivered();
        expect(heardElsewhere).toEqual([]);
    });

    it('clearAllLibraryData announces every store it emptied', async () => {
        await db.clearAllLibraryData();
        await delivered();
        expect(heardElsewhere).toEqual(['hermidata', 'feeds', 'images', 'settings']);
    });

    it('says nothing when there was nothing to write', async () => {
        await db.putAllHermidata([]);
        await db.putAllRawFeeds([]);
        await db.removeRawFeeds([]);
        await delivered();
        expect(heardElsewhere).toEqual([]);
    });
});

describe('onDataChanged', () => {
    const stop: (() => void)[] = [];
    afterEach(() => {
        for (const unsubscribe of stop.splice(0)) unsubscribe();
    });

    function listen(options: Partial<Parameters<typeof onDataChanged>[1]> = {}) {
        const listener = vi.fn(async () => {});
        stop.push(onDataChanged(listener, { stores: ['hermidata'], delayMs: 40, ...options }));
        return listener;
    }
    const settled = () => new Promise(resolve => setTimeout(resolve, 150));

    it('calls once for a burst of writes', async () => {
        const listener = listen();
        for (let i = 0; i < 5; i++) otherPage.postMessage('hermidata');
        await settled();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('tells the refresh which of its stores changed since the last one', async () => {
        const listener = listen({ stores: ['hermidata', 'images'] });
        for (const store of ['hermidata', 'images', 'feeds', 'hermidata']) otherPage.postMessage(store);
        await settled();
        expect(listener).toHaveBeenLastCalledWith(new Set(['hermidata', 'images']));

        otherPage.postMessage('hermidata');
        await settled();
        expect(listener).toHaveBeenLastCalledWith(new Set(['hermidata']));
    });

    it('ignores stores the page does not show', async () => {
        const listener = listen();
        otherPage.postMessage('feeds');
        await settled();
        expect(listener).not.toHaveBeenCalled();
    });

    it('does not hear the writes of its own page', async () => {
        const listener = listen();
        announceChange('hermidata');
        await settled();
        expect(listener).not.toHaveBeenCalled();
    });

    it('waits while the page is busy, then calls', async () => {
        let busy = true;
        const listener = listen({ isBusy: () => busy });
        otherPage.postMessage('hermidata');
        await settled();
        expect(listener).not.toHaveBeenCalled();

        busy = false;
        await settled();
        expect(listener).toHaveBeenCalledTimes(1);
    });

    it('never runs two refreshes at once, and runs again for a write that came in meanwhile', async () => {
        let running = 0;
        let most = 0;
        const listener = vi.fn(async () => {
            most = Math.max(most, ++running);
            await new Promise(resolve => setTimeout(resolve, 100));
            running--;
        });
        stop.push(onDataChanged(listener, { stores: ['hermidata'], delayMs: 10 }));

        otherPage.postMessage('hermidata');
        await new Promise(resolve => setTimeout(resolve, 50));
        otherPage.postMessage('hermidata');
        await new Promise(resolve => setTimeout(resolve, 300));

        expect(listener).toHaveBeenCalledTimes(2);
        expect(most).toBe(1);
    });

    it('still refreshes when the busy check throws', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const listener = listen({ isBusy: () => { throw new Error('bad selector'); } });
        otherPage.postMessage('hermidata');
        await settled();
        expect(listener).toHaveBeenCalledTimes(1);
        error.mockRestore();
    });

    it('keeps listening after a refresh that threw', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const listener = listen();
        listener.mockRejectedValueOnce(new Error('render failed'));

        otherPage.postMessage('hermidata');
        await settled();
        otherPage.postMessage('hermidata');
        await settled();

        expect(listener).toHaveBeenCalledTimes(2);
        error.mockRestore();
    });

    it('stops calling once unsubscribed', async () => {
        const listener = listen();
        stop.splice(0).forEach(unsubscribe => unsubscribe());
        otherPage.postMessage('hermidata');
        await settled();
        expect(listener).not.toHaveBeenCalled();
    });
});
