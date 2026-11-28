import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchFeedText } from '../../scripts/background/feedFetch';

afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

const tooMany = (seconds: string) => new Response('', { status: 429, headers: { 'Retry-After': seconds } });

describe('fetchFeedText on a 429', () => {
    it('comes back at once with what it asked for, when the caller does not want to wait', async () => {
        const fetcher = vi.fn(async () => tooMany('30'));
        vi.stubGlobal('fetch', fetcher);

        const result = await fetchFeedText('https://api.example.com/rss', { etag: null, lastModified: null }, { waitOnRateLimit: false });

        expect(result).toEqual({ status: 'failed', httpStatus: 429, retryAfterMs: 30_000 });
        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it('waits it out and tries again by default ( the feed check )', async () => {
        vi.useFakeTimers();
        const fetcher = vi.fn()
            .mockResolvedValueOnce(tooMany('2'))
            .mockResolvedValueOnce(new Response('<rss/>', { status: 200 }));
        vi.stubGlobal('fetch', fetcher);

        const pending = fetchFeedText('https://api.example.com/rss');
        await vi.advanceTimersByTimeAsync(2_000);
        const result = await pending;

        expect(fetcher).toHaveBeenCalledTimes(2);
        expect(result.status).toBe('ok');
    });
});

describe('fetchFeedText rate limits and timeouts', () => {
    it('reads an HTTP-date Retry-After', async () => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
        const fetcher = vi.fn()
            .mockResolvedValueOnce(new Response('', { status: 429, headers: { 'Retry-After': 'Thu, 01 Jan 2026 00:00:05 GMT' } }))
            .mockResolvedValueOnce(new Response('<rss/>', { status: 200 }));
        vi.stubGlobal('fetch', fetcher);

        const pending = fetchFeedText('https://api.example.com/rss');
        await vi.advanceTimersByTimeAsync(4_000);
        expect(fetcher).toHaveBeenCalledTimes(1);
        await vi.advanceTimersByTimeAsync(1_000);

        expect((await pending).status).toBe('ok');
        expect(fetcher).toHaveBeenCalledTimes(2);
    });

    it('does not wait out a long Retry-After: the 429 goes back to the caller', async () => {
        const fetcher = vi.fn(async () => tooMany('3600'));
        vi.stubGlobal('fetch', fetcher);

        const result = await fetchFeedText('https://api.example.com/rss');

        expect(result).toEqual({ status: 'failed', httpStatus: 429, retryAfterMs: 3_600_000 });
        expect(fetcher).toHaveBeenCalledTimes(1);
    });

    it('does not wait after the last attempt', async () => {
        vi.useFakeTimers();
        const fetcher = vi.fn(async () => tooMany('1'));
        vi.stubGlobal('fetch', fetcher);

        const pending = fetchFeedText('https://api.example.com/rss');
        await vi.advanceTimersByTimeAsync(2_000);

        expect(await pending).toMatchObject({ status: 'failed', httpStatus: 429 });
        expect(fetcher).toHaveBeenCalledTimes(3);
    });

    it('gives up on a feed that never answers, and the feed lock moves on', async () => {
        vi.useFakeTimers();
        vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_, reject) => {
            init.signal!.addEventListener('abort', () => reject(init.signal!.reason));
        })));
        const { withFeedLock } = await import('../../scripts/background/feedLock');

        const hanging = withFeedLock(() => fetchFeedText('https://slow.example.com/rss'));
        const next = withFeedLock(async () => 'next ran');
        const settled = expect(hanging).rejects.toThrow('no answer within 20s');
        await vi.advanceTimersByTimeAsync(20_000);

        await settled;
        expect(await next).toBe('next ran');
    });
});
