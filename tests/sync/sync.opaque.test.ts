// Remote entries a device cannot migrate ( e.g. from a newer HERMIDATA_VERSION ) are published again as they are,
// never dropped from the remote, until a device that understands them changes them.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import type { Hermidata } from '../../scripts/shared/types';
import { FakeCloud, FakeRemote, makeDevice, makeNovel, packSnapshot, readSnapshot, resetDevices, settle } from './sync.testKit';

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: {} }));   // tests inject their own APIs

beforeEach(() => {
    resetDevices();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00.000Z'));
});
afterEach(() => vi.useRealTimers());

/** A device on this version: an entry of any other version cannot be migrated. */
const currentVersionOnly = (h: Hermidata) => (h.version === 13 ? h : null);

/** An entry as a newer build writes it: another version and a field this build does not know. */
const fromNewerBuild = (i: number, updated: string) =>
    ({ ...makeNovel(i, { updated }), version: 14, futureField: { kept: true } }) as unknown as Hermidata;

const remoteEntry = async (remote: FakeRemote, id: string) => (await readSnapshot(remote.blob!)).e.find(e => e.id === id);

/** A remote already holding `entries`, and an older device that joins it with its own library. */
async function olderDeviceJoins(entries: Hermidata[], local: Hermidata[]) {
    const remote = new FakeRemote();
    remote.publish(await packSnapshot({ e: entries, t: {} }));
    const device = makeDevice(new FakeCloud(), 'old', local, { backend: remote.connect(), prepareRemote: currentVersionOnly });
    await device.start();
    return { remote, device };
}

describe('remote entries this device cannot migrate', () => {
    it('stay on the remote when this device publishes its own changes', async () => {
        const future = fromNewerBuild(3, '2026-11-10T00:00:00.000Z');
        const { remote, device } = await olderDeviceJoins([makeNovel(1), future], [makeNovel(2)]);

        device.edit(makeNovel(2).id, h => { h.meta.notes = 'edited here'; });
        await settle();

        expect(remote.writes).toBeGreaterThan(0);
        expect(await remoteEntry(remote, future.id)).toMatchObject({ version: 14, futureField: { kept: true } });
        expect(device.db.has(future.id)).toBe(false);            // never written to this device's library
        expect(device.notices.errors).toEqual([]);
    });

    it('a newer copy from a newer build is not replaced by the older copy this device holds', async () => {
        const mine = makeNovel(3, { updated: '2026-11-01T00:00:00.000Z' });
        const theirs = fromNewerBuild(3, '2026-11-10T00:00:00.000Z');
        const { remote, device } = await olderDeviceJoins([theirs], [mine, makeNovel(4)]);

        device.edit(makeNovel(4).id, h => { h.meta.notes = 'unrelated edit'; });
        await settle();

        expect(await remoteEntry(remote, mine.id)).toMatchObject({ version: 14, futureField: { kept: true } });
        expect(device.db.get(mine.id)).toMatchObject({ version: 13, meta: { updated: mine.meta.updated } });   // keeps the copy it can read
    });

    it('a later edit on this device wins over it, like any other conflict', async () => {
        const mine = makeNovel(3, { updated: '2026-11-01T00:00:00.000Z' });
        const { remote, device } = await olderDeviceJoins([fromNewerBuild(3, '2026-11-10T00:00:00.000Z')], [mine]);

        device.edit(mine.id, h => { h.meta.notes = 'edited after the newer build'; });   // stamped 2026-11-16
        await settle();

        expect(await remoteEntry(remote, mine.id)).toMatchObject({ version: 13, meta: { notes: 'edited after the newer build' } });
    });

    it('a later delete on this device removes it from the remote', async () => {
        const mine = makeNovel(3, { updated: '2026-11-01T00:00:00.000Z' });
        const { remote, device } = await olderDeviceJoins([fromNewerBuild(3, '2026-11-10T00:00:00.000Z')], [mine]);

        device.remove(mine.id);
        await settle();

        const snapshot = await readSnapshot(remote.blob!);
        expect(snapshot.e.map(e => e.id)).not.toContain(mine.id);
        expect(snapshot.t[mine.id]).toBeGreaterThan(0);
    });

    it('a device whose migration throws treats the entry the same way', async () => {
        const future = fromNewerBuild(3, '2026-11-10T00:00:00.000Z');
        const remote = new FakeRemote();
        remote.publish(await packSnapshot({ e: [future], t: {} }));
        const device = makeDevice(new FakeCloud(), 'old', [makeNovel(1)], {
            backend: remote.connect(),
            prepareRemote: h => { if (h.version !== 13) throw new Error('unknown version'); return h; },
        });
        await device.start();

        expect(await remoteEntry(remote, future.id)).toMatchObject({ version: 14 });
        expect(await remoteEntry(remote, makeNovel(1).id)).toBeDefined();
        expect(device.notices.errors).toEqual([]);
    });
});
