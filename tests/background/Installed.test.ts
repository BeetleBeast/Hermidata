import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../scripts/background/altTitleBackfill', () => ({}));
vi.mock('../../scripts/background/bookmarks', () => ({ updateCurrentBookmarkAndIcon: vi.fn() }));
vi.mock('../../scripts/background/feeds', () => ({ checkFeedsForUpdates: vi.fn() }));
vi.mock('../../scripts/background/notify', () => ({}));
vi.mock('../../scripts/background/picking', () => ({}));
vi.mock('../../scripts/background/ready', () => ({ whenReady: (run: unknown) => run, ready: Promise.resolve() }));
vi.mock('../../scripts/background/rssCache', () => ({}));
vi.mock('../../scripts/background/sheets', () => ({}));
vi.mock('../../scripts/background/syncSettings', () => ({}));
vi.mock('../../scripts/shared/db/Storage', () => ({
    PopupGuideStore: { start: vi.fn() },
    getSettings: vi.fn().mockResolvedValue(undefined),
}));

import { initInstalled } from '../../scripts/background/messaging';
import { PopupGuideStore } from '../../scripts/shared/db/Storage';

type InstallListener = (details: { reason: string }) => Promise<void>;

const openOptionsPage = vi.fn();
let onInstalled: InstallListener;

beforeEach(() => {
    vi.clearAllMocks();
    Object.assign(chrome.runtime, {
        openOptionsPage,
        getManifest: () => ({ version: '0.30.2' }),
        onInstalled: { addListener: (listener: InstallListener) => { onInstalled = listener; } },
        onStartup: { addListener: vi.fn() },
    });
    initInstalled();
});

describe('after install or update', () => {
    it('a new install leaves the popup guide waiting and opens nothing', async () => {
        await onInstalled({ reason: 'install' });
        expect(PopupGuideStore.start).toHaveBeenCalledOnce();
        expect(openOptionsPage).not.toHaveBeenCalled();
    });

    it('an update shows no guide and opens nothing', async () => {
        await onInstalled({ reason: 'update' });
        expect(PopupGuideStore.start).not.toHaveBeenCalled();
        expect(openOptionsPage).not.toHaveBeenCalled();
    });
});
