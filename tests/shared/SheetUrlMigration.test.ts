import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../../scripts/shared/constants';
import type { Settings } from '../../scripts/shared/types';

const fake = vi.hoisted(() => ({
    settings: null as Settings | null,
    sync: {} as Record<string, unknown>,
    failSettingsWrite: false,
}));

vi.mock('../../scripts/shared/db/db', () => ({
    getSettings: vi.fn(async () => fake.settings),
    putSettings: vi.fn(async (s: Settings) => {
        if (fake.failSettingsWrite) throw new Error('write failed');
        fake.settings = s;
    }),
}));
vi.mock('../../scripts/shared/sync/syncClient', () => ({ pushToSync: vi.fn(), removeFromSync: vi.fn() }));
vi.mock('../../scripts/shared/sync/syncConfig', () => ({ loadSyncConfig: vi.fn(async () => ({ kind: 'browser' })) }));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    ext: {
        runtime: {},
        storage: {
            local: {},
            sync: {
                get: async (key: string) => (key in fake.sync ? { [key]: fake.sync[key] } : {}),
                set: async (items: Record<string, unknown>) => { Object.assign(fake.sync, items); },
                remove: async (key: string) => { delete fake.sync[key]; },
            },
        },
    },
}));

import { migrateStandaloneSheetUrl } from '../../scripts/shared/db/Storage';

const URL_ = 'https://docs.google.com/spreadsheets/d/abc';
const withSheet = (url: string): Settings =>
    ({ ...defaultSettings, AccountAndConnections: { ...defaultSettings.AccountAndConnections, spreadsheetUrl: url } }) as Settings;

beforeEach(() => {
    fake.settings = { ...defaultSettings } as Settings;
    fake.sync = {};
    fake.failSettingsWrite = false;
});

describe('migrateStandaloneSheetUrl', () => {
    it('moves the old key into Settings, then removes it', async () => {
        fake.sync = { spreadsheetUrl: URL_ };

        expect(await migrateStandaloneSheetUrl()).toBe(URL_);

        expect(fake.settings?.AccountAndConnections.spreadsheetUrl).toBe(URL_);
        expect(fake.sync).not.toHaveProperty('spreadsheetUrl');
    });

    it('keeps the old key when Settings could not be saved', async () => {
        fake.sync = { spreadsheetUrl: URL_ };
        fake.failSettingsWrite = true;

        await migrateStandaloneSheetUrl();

        expect(fake.sync.spreadsheetUrl).toBe(URL_);
    });

    it('a URL already in Settings wins, and the old key goes', async () => {
        fake.settings = withSheet('https://docs.google.com/spreadsheets/d/newer');
        fake.sync = { spreadsheetUrl: URL_ };

        await migrateStandaloneSheetUrl();

        expect(fake.settings.AccountAndConnections.spreadsheetUrl).toBe('https://docs.google.com/spreadsheets/d/newer');
        expect(fake.sync).not.toHaveProperty('spreadsheetUrl');
    });

    it('does nothing without the old key', async () => {
        expect(await migrateStandaloneSheetUrl()).toBe('');
        expect(fake.settings?.AccountAndConnections.spreadsheetUrl).toBe(defaultSettings.AccountAndConnections.spreadsheetUrl);
    });
});
