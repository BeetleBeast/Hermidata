// Conflict rules ( docs/sync.md, "Conflict rules" ): every device picks the same winner, ties included,
// and a snapshot with bad entries or tombstones is read without them.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Hermidata } from '../../scripts/shared/types';
import { FakeCloud, FakeRemote, makeDevice, makeNovel, packSnapshot, readSnapshot, resetDevices, settle } from './sync.testKit';

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: {} }));   // tests inject their own APIs

const SAME_TIME = '2026-11-10T00:00:00.000Z';

beforeEach(() => {
    resetDevices();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00.000Z'));
});
afterEach(() => vi.useRealTimers());

const withNotes = (notes: string): Hermidata => {
    const h = makeNovel(1, { updated: SAME_TIME });
    h.meta.notes = notes;
    return h;
};

/** Two devices holding different copies of one entry, edited at the same time; `first` publishes first. */
async function tie(first: string, second: string) {
    const remote = new FakeRemote();
    const a = makeDevice(new FakeCloud(), 'A', [withNotes(first)], { backend: remote.connect() });
    const b = makeDevice(new FakeCloud(), 'B', [withNotes(second)], { backend: remote.connect() });
    await a.start();
    await b.start();
    await settle();
    const published = (await readSnapshot(remote.blob!)).e[0].meta.notes;
    return { notesA: a.db.get(withNotes('').id)!.meta.notes, notesB: b.db.get(withNotes('').id)!.meta.notes, published };
}

describe('conflict rules', () => {
    it('equal edit times with different content converge on one copy', async () => {
        const { notesA, notesB, published } = await tie('from A', 'from B');

        expect(notesA).toBe(notesB);
        expect(published).toBe(notesA);
    });

    it('the winner of a tie does not depend on which device published first', async () => {
        const one = await tie('from A', 'from B');
        resetDevices();
        const other = await tie('from B', 'from A');

        expect(one.published).toBe(other.published);
    });

    it('the later edit still wins, whatever the content', async () => {
        const remote = new FakeRemote();
        const later = makeNovel(1, { updated: '2026-11-12T00:00:00.000Z' });
        later.meta.notes = 'a';                                    // would lose a tie
        const a = makeDevice(new FakeCloud(), 'A', [withNotes('z')], { backend: remote.connect() });
        const b = makeDevice(new FakeCloud(), 'B', [later], { backend: remote.connect() });
        await a.start();
        await b.start();
        await settle();

        expect(a.db.get(later.id)!.meta.notes).toBe('a');
    });

    it('a deletion at the same time as the edit keeps the entry, and drops the tombstone', async () => {
        const novel = makeNovel(1, { updated: SAME_TIME });
        const remote = new FakeRemote();
        remote.publish(await packSnapshot({ e: [], t: { [novel.id]: Date.parse(SAME_TIME) } }));
        const device = makeDevice(new FakeCloud(), 'A', [novel], { backend: remote.connect() });
        await device.start();

        expect(device.db.has(novel.id)).toBe(true);
        const snapshot = await readSnapshot(remote.blob!);
        expect(snapshot.e.map(e => e.id)).toEqual([novel.id]);
        expect(snapshot.t).toEqual({});
    });

    it('a deletion after the edit removes the entry', async () => {
        const novel = makeNovel(1, { updated: SAME_TIME });
        const remote = new FakeRemote();
        remote.publish(await packSnapshot({ e: [], t: { [novel.id]: Date.parse(SAME_TIME) + 1 } }));
        const device = makeDevice(new FakeCloud(), 'A', [novel, makeNovel(2)], { backend: remote.connect() });
        await device.start();

        expect(device.db.has(novel.id)).toBe(false);
    });
});

describe('reading a snapshot', () => {
    it('skips entries without an id and tombstones that are not times, and merges the rest', async () => {
        const good = makeNovel(1);
        const remote = new FakeRemote();
        remote.publish(await packSnapshot({
            e: [good, { title: 'no id' }, 'junk', null, { id: '' }],
            t: { gone: 'yesterday', [makeNovel(9).id]: Date.parse('2026-11-15T00:00:00.000Z') },
        }));
        const device = makeDevice(new FakeCloud(), 'A', [makeNovel(2)], { backend: remote.connect() });
        await device.start();

        expect(device.list().map(h => h.id)).toEqual([good.id, makeNovel(2).id]);
        expect(device.notices.errors).toEqual([]);
        const snapshot = await readSnapshot(remote.blob!);
        expect(snapshot.e.map(e => e.id)).toEqual([good.id, makeNovel(2).id]);
        expect(Object.keys(snapshot.t)).toEqual([makeNovel(9).id]);
    });

    it('a payload without an entry list is unreadable: nothing is merged and nothing is written over it', async () => {
        const remote = new FakeRemote();
        const bad = await packSnapshot({ e: 'not a list', t: {} });
        remote.publish(bad);
        const device = makeDevice(new FakeCloud(), 'A', [makeNovel(1)], { backend: remote.connect() });
        await device.start();

        expect(remote.blob).toBe(bad);
        expect(device.notices.errors).toContain('[Sync] could not decode remote snapshot');
    });
});
