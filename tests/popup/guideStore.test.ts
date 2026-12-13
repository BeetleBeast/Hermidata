import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PopupGuideStore } from '../../scripts/shared/db/Storage';

let stored: Record<string, unknown> = {};

beforeEach(() => {
    stored = {};
    const local = chrome.storage.local as unknown as Record<string, unknown>;
    local.get = vi.fn(async (key: string) => (key in stored ? { [key]: stored[key] } : {}));
    local.set = vi.fn(async (items: Record<string, unknown>) => void Object.assign(stored, items));
    local.remove = vi.fn(async (key: string) => void delete stored[key]);
});

describe('popup guide state', () => {
    it('is not waiting until it is started', async () => {
        expect(await PopupGuideStore.pending()).toBeNull();
    });

    it('starts with the question still to be answered, on this device only', async () => {
        await PopupGuideStore.start();
        expect(stored).toEqual({ popupGuide: { step: null } });
        expect(await PopupGuideStore.pending()).toEqual({ step: null });
    });

    it('remembers the step it is at', async () => {
        await PopupGuideStore.saveStep(3);
        expect(await PopupGuideStore.pending()).toEqual({ step: 3 });
    });

    it.each([{}, { step: -1 }, { step: 1.5 }, { step: 'two' }])('reads a broken value %j as not answered yet', async value => {
        stored.popupGuide = value;
        expect(await PopupGuideStore.pending()).toEqual({ step: null });
    });

    it('is gone once finished', async () => {
        await PopupGuideStore.start();
        await PopupGuideStore.finish();
        expect(await PopupGuideStore.pending()).toBeNull();
    });
});
