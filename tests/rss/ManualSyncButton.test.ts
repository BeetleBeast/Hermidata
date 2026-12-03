// "Manual sync" shows a spinner, like the classic Save button, from the click until the background answers.

import { describe, expect, it, vi } from 'vitest';

const page = vi.hoisted(() => ({
    elements: new Map<string, unknown>(),
    sendMessage: vi.fn(),
}));

vi.mock('../../scripts/rss/build', () => ({ RssBuild: class {} }));
vi.mock('../../scripts/rss/load', () => ({ clearNotifications: vi.fn(), getHermidataNotification: vi.fn() }));
vi.mock('../../scripts/rss/build/feed', () => ({ refreshNotificationSection: vi.fn() }));
vi.mock('../../scripts/shared/utils/StringOutput', () => ({ openLink: vi.fn() }));
vi.mock('../../scripts/shared/utils/ErrorMessage', () => ({ logConsoleError: vi.fn() }));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    ext: { runtime: { sendMessage: page.sendMessage, onMessage: { addListener: vi.fn(), hasListener: () => false } } },
}));

class FakeButton extends EventTarget {
    textContent = '';
    disabled = false;
    readonly dataset: Record<string, string> = {};
    readonly attributes: Record<string, string> = {};
    setAttribute(name: string, value: string) { this.attributes[name] = value; }
}

vi.stubGlobal('document', { querySelector: (selector: string) => page.elements.get(selector) ?? null });
vi.stubGlobal('chrome', { runtime: { sendMessage: vi.fn(), getManifest: () => ({ version: '1.0.0' }) } });

import { Footer } from '../../scripts/rss/build/footer';

function pressManualSync(): FakeButton {
    for (const selector of ['#clear-notifications', '.library-btn', '#RSS-latest-sync-div', '#lastSync', '#RSS-sync-Manual', '#version']) {
        page.elements.set(selector, new FakeButton());
    }
    new (Footer as unknown as new () => Footer)().makeFooterSection();
    const button = page.elements.get('#RSS-sync-Manual') as FakeButton;
    button.dispatchEvent(new Event('click'));
    return button;
}

const state = (button: FakeButton) => [button.dataset.syncing, button.attributes['aria-busy'], button.disabled];

describe('the manual sync button', () => {
    it('spins until the sync is done', async () => {
        let answer: () => void = () => {};
        page.sendMessage.mockReturnValue(new Promise<void>(resolve => { answer = resolve; }));

        const button = pressManualSync();
        expect(state(button)).toEqual(['true', 'true', true]);

        answer();
        await vi.waitFor(() => expect(state(button)).toEqual(['false', 'false', false]));
    });

    it('stops spinning when the background cannot be reached', async () => {
        page.sendMessage.mockRejectedValue(new Error('no receiver'));

        const button = pressManualSync();

        await vi.waitFor(() => expect(state(button)).toEqual(['false', 'false', false]));
    });
});
