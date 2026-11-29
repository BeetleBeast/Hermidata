import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Hermidata } from '../../scripts/shared/types';

const browser = vi.hoisted(() => ({ stored: {} as Record<string, unknown> }));
const { cullRawFeeds } = vi.hoisted(() => ({ cullRawFeeds: vi.fn(async () => {}) }));

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    ext: {
        storage: {
            local: {
                get: vi.fn(async (key: string) => ({ [key]: browser.stored[key] })),
                set: vi.fn(async (items: Record<string, unknown>) => { Object.assign(browser.stored, items); }),
            },
        },
    },
}));
vi.mock('../../scripts/rss/load', () => ({ cullRawFeeds }));

/** A fresh module per test: what a service worker restart gives, memory starts empty */
async function startWorker() {
    vi.resetModules();
    return (await import('../../scripts/background/culling')).scheduleCull;
}

const library = (title: string) => ({ [title]: { id: title, title } as Hermidata });

beforeEach(() => {
    vi.useFakeTimers();
    browser.stored = {};
    cullRawFeeds.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('scheduleCull', () => {
    it('culls once per hour, also across service worker restarts', async () => {
        (await startWorker())(async () => library('a'));
        await vi.advanceTimersByTimeAsync(5_000);
        expect(cullRawFeeds).toHaveBeenCalledTimes(1);

        // the next alarm wakes a new worker ten minutes later
        await vi.advanceTimersByTimeAsync(10 * 60_000);
        (await startWorker())(async () => library('a'));
        await vi.advanceTimersByTimeAsync(5_000);
        expect(cullRawFeeds).toHaveBeenCalledTimes(1);

        await vi.advanceTimersByTimeAsync(60 * 60_000);
        (await startWorker())(async () => library('a'));
        await vi.advanceTimersByTimeAsync(5_000);
        expect(cullRawFeeds).toHaveBeenCalledTimes(2);
    });

    it('culls against the library as it is when the cull runs, not when it was scheduled', async () => {
        let current = library('old');
        (await startWorker())(async () => current);
        current = library('new');
        await vi.advanceTimersByTimeAsync(5_000);
        expect(cullRawFeeds).toHaveBeenCalledWith(library('new'));
    });

    it('culls nothing when the library cannot be read', async () => {
        (await startWorker())(async () => { throw new Error('db closed'); });
        await vi.advanceTimersByTimeAsync(5_000);
        expect(cullRawFeeds).not.toHaveBeenCalled();
    });

    it('waits while a sync is busy, then culls', async () => {
        let busy = true;
        (await startWorker())(async () => library('a'), () => busy);
        await vi.advanceTimersByTimeAsync(5_000);
        expect(cullRawFeeds).not.toHaveBeenCalled();
        busy = false;
        await vi.advanceTimersByTimeAsync(30_000);
        expect(cullRawFeeds).toHaveBeenCalledTimes(1);
    });
});
