import { describe, expect, it, vi } from 'vitest';

const env = vi.hoisted(() => ({ tabs: [] as chrome.tabs.Tab[], lastError: undefined as { message: string } | undefined }));

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    ext: {
        tabs: { query: (_query: unknown, callback: (tabs: chrome.tabs.Tab[]) => void) => callback(env.tabs) },
        runtime: { get lastError() { return env.lastError; } },
    },
}));

import { getCurrentTabInfo } from '../../scripts/popup/core/currentTab';

const tab = (fields: Partial<chrome.tabs.Tab>) => fields as chrome.tabs.Tab;

describe('getCurrentTabInfo', () => {
    it('reads the title, address and chapter of the active tab', async () => {
        env.tabs = [tab({ title: 'Solo Leveling Chapter 4', url: 'https://novels.com/solo-leveling/chapter-4' })];
        await expect(getCurrentTabInfo()).resolves.toEqual({
            pageTitle: 'Solo Leveling Chapter 4',
            url: 'https://novels.com/solo-leveling/chapter-4',
            currentChapter: 4,
        });
    });

    it('rejects instead of hanging when there is no active tab', async () => {
        env.tabs = [];
        await expect(getCurrentTabInfo()).rejects.toThrow('Could not read the current tab.');
    });

    it('rejects with the browser error when the tab cannot be read', async () => {
        env.tabs = [tab({ url: 'https://novels.com/solo-leveling/chapter-4' })];
        env.lastError = { message: 'No tab with id' };
        await expect(getCurrentTabInfo()).rejects.toThrow('No tab with id');
        env.lastError = undefined;
    });
});
