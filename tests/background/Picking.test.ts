import { describe, expect, it, vi } from 'vitest';

type Listener = (msg: unknown, sender: { tab?: { id: number } }, sendResponse: (response: unknown) => void) => void;
const runtime = vi.hoisted(() => ({ listener: null as Listener | null }));

vi.mock('../../scripts/shared/db/Storage', () => ({ saveHermidata: vi.fn() }));
vi.stubGlobal('chrome', { runtime: { onMessage: { addListener: (listener: Listener) => { runtime.listener = listener; } } } });

const { settlePick, waitForPick } = await import('../../scripts/background/picking');

const picked = { tag: 'h1', text: 'Solo Leveling' } as never;

function send(msg: unknown, tabId = 1): unknown {
    let answer: unknown;
    runtime.listener?.(msg, { tab: { id: tabId } }, response => { answer = response; });
    return answer;
}

describe('picks in a tab', () => {
    it('resolves with the picked element', async () => {
        const pick = waitForPick(1);
        expect(send({ action: 'elementPicked', data: picked })).toEqual({ status: 'ok' });
        await expect(pick).resolves.toBe(picked);
    });

    it('ends the first pick as cancelled when a second one starts in the same tab', async () => {
        const first = waitForPick(2);
        const second = waitForPick(2);
        await expect(first).resolves.toBeNull();

        send({ action: 'elementPicked', data: picked }, 2);
        await expect(second).resolves.toBe(picked);
    });

    it('answers "expired" when nothing waits for the pick ( the worker was restarted )', () => {
        expect(send({ action: 'elementPicked', data: picked }, 3)).toEqual({ status: 'expired' });
    });

    it('leaves a waiting pick alone on other messages from that tab', async () => {
        const pick = waitForPick(4);
        expect(send({ type: 'BUILD_AND_SAVE_FEEDS' }, 4)).toBeUndefined();
        expect(settlePick(4, null)).toBe(true);
        await expect(pick).resolves.toBeNull();
    });
});
