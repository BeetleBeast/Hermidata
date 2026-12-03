// The popup's "Manual sync" shows a spinner until the background answers, so every press has to be answered.

import { describe, expect, it, vi } from 'vitest';

const check = vi.hoisted(() => ({ finish: () => {} }));

vi.mock('../../scripts/shared/utils/Log', () => ({ debugLog: vi.fn(), debugGroup: vi.fn(), debugGroupEnd: vi.fn() }));
vi.mock('../../scripts/shared/utils/ErrorMessage', () => ({ logConsoleError: vi.fn() }));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: { runtime: { sendMessage: vi.fn(async () => {}) } } }));
vi.mock('../../scripts/shared/db/Storage', () => ({}));
vi.mock('../../scripts/shared/sync/syncAlarms', () => ({}));
vi.mock('../../scripts/shared/utils/StringOutput', () => ({}));
vi.mock('../../scripts/background/parseXML', () => ({}));
vi.mock('../../scripts/background/feedFetch', () => ({}));
vi.mock('../../scripts/background/rawFeed', () => ({}));
// the check itself: running until the test finishes it
vi.mock('../../scripts/background/feedLock', () => ({ withFeedLock: () => new Promise<void>(resolve => { check.finish = resolve; }) }));
vi.mock('../../scripts/background/mangaUpdatesFeedLinker', () => ({ kickMangaUpdatesFeeds: vi.fn() }));
vi.mock('../../scripts/background/altTitles', () => ({}));
vi.mock('../../scripts/rss/load', () => ({}));
vi.mock('../../scripts/background/rssCache', () => ({}));
vi.mock('../../scripts/background/rssNotify', () => ({}));

import { handleReloadRss } from '../../scripts/background/feeds';

describe('manual sync answers the popup', () => {
    it('once the check is done, and right away when it was checked just before', async () => {
        const first = vi.fn();
        handleReloadRss(first);
        expect(first).not.toHaveBeenCalled();

        check.finish();
        await vi.waitFor(() => expect(first).toHaveBeenCalledOnce());

        const skipped = vi.fn();
        handleReloadRss(skipped);
        expect(skipped).toHaveBeenCalledOnce();
    });
});
