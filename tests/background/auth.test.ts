import { beforeEach, describe, expect, it, vi } from 'vitest';

const browser = vi.hoisted(() => ({
    stored: {} as Record<string, unknown>,
    finishSignIn: [] as Array<(redirectUrl: string) => void>,
}));

vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({
    ext: {
        storage: {
            local: {
                get: vi.fn(async () => ({ ...browser.stored })),
                set: vi.fn(async (items: Record<string, unknown>) => { Object.assign(browser.stored, items); }),
                remove: vi.fn(async (keys: string[]) => { for (const key of keys) delete browser.stored[key]; }),
            },
        },
        identity: {
            getRedirectURL: () => 'https://ext.example/',
            launchWebAuthFlow: vi.fn((_options: unknown, callback: (redirectUrl: string) => void) => {
                browser.finishSignIn.push(callback);
            }),
        },
        runtime: { lastError: undefined },
    },
}));

import { ext } from '../../scripts/shared/utils/BrowserCompat';
import { clearToken, getToken } from '../../scripts/background/auth';

const signedIn = (token: string) => `https://ext.example/#access_token=${token}&expires_in=3600`;

beforeEach(() => {
    browser.stored = {};
    browser.finishSignIn = [];
    vi.mocked(ext.identity.launchWebAuthFlow).mockClear();
});

describe('getToken', () => {
    it('opens one sign-in window for parallel calls without a valid token', async () => {
        const calls = [getToken(), getToken(), getToken()];
        await vi.waitFor(() => expect(browser.finishSignIn).toHaveLength(1));
        browser.finishSignIn[0](signedIn('new'));

        expect(await Promise.all(calls)).toEqual(['new', 'new', 'new']);
        expect(ext.identity.launchWebAuthFlow).toHaveBeenCalledTimes(1);
    });

    it('signs in again after a finished sign-in, once its token is cleared', async () => {
        const first = getToken();
        await vi.waitFor(() => expect(browser.finishSignIn).toHaveLength(1));
        browser.finishSignIn[0](signedIn('first'));
        await first;

        await clearToken();
        const second = getToken();
        await vi.waitFor(() => expect(browser.finishSignIn).toHaveLength(2));
        browser.finishSignIn[1](signedIn('second'));

        expect(await second).toBe('second');
    });

    it('reuses a stored token that has not expired', async () => {
        browser.stored = { googleAccessToken: 'kept', googleTokenExpiry: Date.now() + 60_000 };
        expect(await getToken()).toBe('kept');
        expect(ext.identity.launchWebAuthFlow).not.toHaveBeenCalled();
    });
});

describe('clearToken', () => {
    it('drops the stored token and its expiry', async () => {
        browser.stored = { googleAccessToken: 'revoked', googleTokenExpiry: Date.now() + 60_000 };
        await clearToken();
        expect(browser.stored).toEqual({});
    });
});
