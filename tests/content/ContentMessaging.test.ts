import { beforeEach, describe, expect, it, vi } from 'vitest';

const sendMessage = vi.hoisted(() => vi.fn());
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: { runtime: { sendMessage } } }));
vi.mock('../../scripts/shared/utils/ErrorMessage', () => ({ logConsoleError: vi.fn() }));

import { isDisconnected, sendToBackground } from '../../scripts/content/messaging';
import { logConsoleError } from '../../scripts/shared/utils/ErrorMessage';

beforeEach(() => vi.clearAllMocks());

describe('sendToBackground', () => {
    it('answers with what the background answered', async () => {
        sendMessage.mockResolvedValue({ status: 'ok' });
        await expect(sendToBackground({ type: 'X' })).resolves.toEqual({ status: 'ok' });
    });

    it('stays quiet when the background cannot be reached', async () => {
        sendMessage.mockRejectedValue(new Error('Could not establish connection. Receiving end does not exist.'));
        await expect(sendToBackground({ type: 'X' })).resolves.toBeUndefined();
        expect(logConsoleError).not.toHaveBeenCalled();
    });

    it('also catches a send that throws right away ( a reloaded extension )', async () => {
        sendMessage.mockImplementation(() => { throw new Error('Extension context invalidated.'); });
        await expect(sendToBackground({ type: 'X' })).resolves.toBeUndefined();
        expect(logConsoleError).not.toHaveBeenCalled();
    });

    it('logs an unexpected failure', async () => {
        sendMessage.mockRejectedValue(new Error('boom'));
        await expect(sendToBackground({ type: 'X' })).resolves.toBeUndefined();
        expect(logConsoleError).toHaveBeenCalledTimes(1);
    });
});

describe('isDisconnected', () => {
    it('knows the messages of a missing background', () => {
        expect(isDisconnected(new Error('The message port closed before a response was received.'))).toBe(true);
        expect(isDisconnected('Receiving end does not exist')).toBe(true);
        expect(isDisconnected(new Error('quota exceeded'))).toBe(false);
    });
});
