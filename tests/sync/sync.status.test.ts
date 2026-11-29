// The status Settings shows: `ok: true` only when the remote holds this device's library.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createEncryption } from '../../scripts/shared/sync/libraryCrypto';
import { SYNC_STATUS_KEY } from '../../scripts/shared/sync/syncConfig';
import type { SyncStatus } from '../../scripts/shared/types';
import { FakeCloud, FakeRemote, makeDevice, makeNovel, packSnapshot, readSnapshot, resetDevices, settle } from './sync.testKit';

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: {} }));   // tests inject their own APIs

const PASS = 'correct horse battery';
type Device = ReturnType<typeof makeDevice>;

beforeEach(() => {
    resetDevices();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00.000Z'));
});
afterEach(() => vi.useRealTimers());

const status = (d: Device) => d.local.data[SYNC_STATUS_KEY] as SyncStatus | undefined;

async function join(remote: FakeRemote, id: string, novels = [makeNovel(1)]) {
    const device = makeDevice(new FakeCloud(), id, novels, { backend: remote.connect() });
    await device.start();
    return device;
}

describe('sync status', () => {
    it('is ok after a write', async () => {
        const remote = new FakeRemote();
        const a = await join(remote, 'A');

        expect(remote.writes).toBe(1);
        expect(status(a)).toEqual({ ok: true, lastSyncAt: expect.any(Number) });
    });

    it('is ok when the reachable remote already holds everything', async () => {
        const remote = new FakeRemote();
        const a = await join(remote, 'A');
        const writes = remote.writes;

        a.refreshRss(makeNovel(1).id);           // only the per-device cache changes: nothing new to publish
        await settle();

        expect(remote.writes).toBe(writes);
        expect(status(a)?.ok).toBe(true);
    });

    it('is not ok while the remote is encrypted and this device has no key', async () => {
        const remote = new FakeRemote();
        const a = await join(remote, 'A');
        const { header, key } = await createEncryption(PASS, { iterations: 1_000 });
        await a.keyStore.set(header.kid, key);
        await a.sync.setEncryption(header);

        const b = await join(remote, 'B', [makeNovel(2)]);
        b.edit(makeNovel(2).id, h => { h.meta.notes = 'not published'; });
        await settle();

        expect(b.notices.locked).toBe(1);
        expect(status(b)?.ok).toBe(false);
    });

    it('is not ok while the remote cannot be read, and the edit is published once it can', async () => {
        const remote = new FakeRemote();
        remote.publish('not a snapshot');
        const a = await join(remote, 'A');
        expect(status(a)?.ok).toBe(false);
        expect(remote.blob).toBe('not a snapshot');                 // never written over

        remote.publish(await packSnapshot({ e: [makeNovel(5)], t: {} }));
        await settle();

        expect(status(a)?.ok).toBe(true);
        expect((await readSnapshot(remote.blob!)).e.map(e => e.id).sort()).toEqual([makeNovel(1).id, makeNovel(5).id]);
    });

    it('is not ok when the library is too big to publish, also after the next pull', async () => {
        const remote = new FakeRemote(10);                         // nothing fits
        const a = await join(remote, 'A');

        expect(a.notices.tooBig.length).toBe(1);
        expect(status(a)?.ok).toBe(false);

        a.sync.refresh();
        await settle();
        expect(status(a)?.ok).toBe(false);
        expect(a.notices.tooBig.length).toBe(1);                   // a pull does not try again: only a change can help
    });
});
