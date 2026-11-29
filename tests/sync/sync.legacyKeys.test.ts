// Browser sync removes the per-novel keys of the previous sync design, but never Settings or the old
// standalone sheet URL, which a startup migration moves into Settings first.

import { describe, it, expect, vi } from 'vitest';
import { BrowserSyncBackend, LEGACY_SHEET_URL_KEY } from '../../scripts/shared/sync/BrowserSyncBackend';
import { FakeCloud } from './sync.testKit';

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: {} }));   // tests inject their own APIs

describe('BrowserSyncBackend legacy keys', () => {
    it('removes old per-novel keys on a write, and keeps Settings and the sheet URL', async () => {
        const cloud = new FakeCloud();
        cloud.area.data = {
            Settings: { version: 1 },
            [LEGACY_SHEET_URL_KEY]: 'https://docs.google.com/spreadsheets/d/abc',
            '123456': { title: 'an entry of the previous sync design' },
        };
        const backend = new BrowserSyncBackend(cloud.apiForDevice(), async () => 'A');

        await backend.write('snapshot');

        expect(cloud.area.data[LEGACY_SHEET_URL_KEY]).toBe('https://docs.google.com/spreadsheets/d/abc');
        expect(cloud.area.data['Settings']).toEqual({ version: 1 });
        expect(cloud.area.data['123456']).toBeUndefined();
    });
});
