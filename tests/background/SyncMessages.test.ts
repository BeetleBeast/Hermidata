import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../scripts/shared/sync/sync.engine', () => ({
    pushLocalChange: vi.fn(),
    recordLocalDelete: vi.fn(),
    refreshSync: vi.fn(),
    replaceUnreadableSync: vi.fn(),
    setSyncEncryption: vi.fn(),
    switchSyncBackend: vi.fn(),
    wipeAllData: vi.fn(),
}));
vi.mock('../../scripts/background/rssCache', () => ({
    handleRefreshRssBadge: vi.fn(),
    rebuildRssCache: vi.fn(),
}));

import { pushLocalChange, recordLocalDelete, wipeAllData } from '../../scripts/shared/sync/sync.engine';
import { handleRefreshRssBadge, rebuildRssCache } from '../../scripts/background/rssCache';
import { handleSyncLocalChange, handleSyncRecordDelete, handleWipeAllData } from '../../scripts/background/syncSettings';

describe('sync messages from pages', () => {
    beforeEach(() => vi.clearAllMocks());

    it('a local change makes the background engine push', () => {
        handleSyncLocalChange();
        expect(pushLocalChange).toHaveBeenCalledOnce();
    });

    it('a delete is recorded by the background engine', () => {
        handleSyncRecordDelete('gone');
        expect(recordLocalDelete).toHaveBeenCalledWith('gone');
    });

    it('a delete without an id is refused, so no empty tombstone is written', () => {
        expect(() => handleSyncRecordDelete(undefined)).toThrow();
        expect(() => handleSyncRecordDelete('')).toThrow();
        expect(recordLocalDelete).not.toHaveBeenCalled();
    });

    it('deleting all data erases the stores, then refreshes what the background still holds in memory', async () => {
        const respond = vi.fn();
        await handleWipeAllData(respond);
        expect(wipeAllData).toHaveBeenCalledOnce();
        expect(rebuildRssCache).toHaveBeenCalledOnce();
        expect(handleRefreshRssBadge).toHaveBeenCalledOnce();
        expect(respond).toHaveBeenCalledWith({ success: true });
    });

    it('a failed erase is reported to the page and leaves the cache alone', async () => {
        vi.mocked(wipeAllData).mockRejectedValueOnce(new Error('storage is locked'));
        const respond = vi.fn();
        await handleWipeAllData(respond);
        expect(respond).toHaveBeenCalledWith({ success: false, error: 'storage is locked' });
        expect(rebuildRssCache).not.toHaveBeenCalled();
    });
});
