// The engine keeps no copy of a library key: what Settings removes from the key store stops working in the background too.

import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createEncryption, unlockWithPassphrase } from '../../scripts/shared/sync/libraryCrypto';
import { FakeCloud, FakeRemote, makeDevice, makeNovel, resetDevices, settle } from './sync.testKit';

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: {} }));   // tests inject their own APIs

const PASS = 'correct horse battery';

beforeEach(() => {
    resetDevices();
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'] });
    vi.setSystemTime(new Date('2026-11-16T12:00:00.000Z'));
});
afterEach(() => vi.useRealTimers());

describe('library keys', () => {
    it('a key removed from the key store is not used any more', async () => {
        const remote = new FakeRemote();
        const novel = makeNovel(1);
        const a = makeDevice(new FakeCloud(), 'A', [novel], { backend: remote.connect() });
        const b = makeDevice(new FakeCloud(), 'B', [], { backend: remote.connect() });
        await a.start();
        const { header, key } = await createEncryption(PASS, { iterations: 1_000 });
        await a.keyStore.set(header.kid, key);
        await a.sync.setEncryption(header);

        await b.keyStore.set(header.kid, await unlockWithPassphrase(header, PASS));
        await b.start();
        expect(b.db.has(novel.id)).toBe(true);                      // B could open the library
        expect(b.notices.locked).toBe(0);

        await b.keyStore.delete(header.kid);                        // what Settings does, from its own page
        a.edit(novel.id, h => { h.meta.notes = 'sealed edit'; });
        await settle();

        expect(b.notices.locked).toBe(1);
        expect(b.db.get(novel.id)!.meta.notes).toBe('');
    });
});
