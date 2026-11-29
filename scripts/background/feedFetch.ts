import type { FeedFetchResult, FeedHttpMeta } from "../shared/types/index";
import { retryAfterMs } from "../shared/utils/RetryAfter";

/*
Fetching a feed, shared by the feed check ( feeds.ts ) and feed discovery ( rssCache.ts ).
Runs in the background, which is a service worker in Chrome: no DOMParser here.
*/

const FETCH_TIMEOUT_MS = 20_000;           // one hanging feed must not hold the feed lock for the whole check
const MAX_RATE_LIMIT_WAIT_MS = 30_000;     // a longer Retry-After is not waited out: the 429 goes back to the caller
const DEFAULT_RATE_LIMIT_WAIT_MS = 10_000; // a 429 without a readable Retry-After

async function fetchWithRetry(url: string, headers: HeadersInit, retries: number, waitOnRateLimit: boolean): Promise<Response> {
    for (let attempt = 1; ; attempt++) {
        const res = await fetchWithTimeout(url, headers);
        const wait = res.status === 429 && waitOnRateLimit && attempt < retries ? rateLimitWait(res) : undefined;
        if (wait === undefined) return res;
        console.warn(`[Hermidata] 429 on ${url}, waiting ${wait}ms`);
        await new Promise(r => setTimeout(r, wait));
    }
}

/** How long to wait out a 429; undefined when the server asks for longer than a feed check should wait */
function rateLimitWait(res: Response): number | undefined {
    const wait = retryAfterMs(res.headers.get("retry-after")) ?? DEFAULT_RATE_LIMIT_WAIT_MS;
    return wait <= MAX_RATE_LIMIT_WAIT_MS ? wait : undefined;
}

/** The timeout covers the headers and the body: aborting after the body is read does nothing */
function fetchWithTimeout(url: string, headers: HeadersInit): Promise<Response> {
    const controller = new AbortController();
    setTimeout(() => controller.abort(new Error(`no answer within ${FETCH_TIMEOUT_MS / 1000}s`)), FETCH_TIMEOUT_MS);
    return fetch(url, { headers, signal: controller.signal });
}

export function looksLikeHtml(text: string): boolean {
    return /^\s*(<!doctype\s+html|<html[\s>])/i.test(text);
}

/**
 * GETs a feed; with saved validators an unchanged feed answers 304 and comes back as 'unchanged'.
 * A short 429 is waited out and tried again, unless `waitOnRateLimit` is false: then it comes back as 'failed' with what it asked for.
 * Throws when the feed cannot be reached or does not answer in time.
 */
export async function fetchFeedText(url: string, savedMeta: FeedHttpMeta = { etag: null, lastModified: null }, options: { waitOnRateLimit?: boolean } = {}): Promise<FeedFetchResult> {
    const headers: Record<string, string> = {};
    if (savedMeta.etag) headers["If-None-Match"] = savedMeta.etag;
    else if (savedMeta.lastModified) headers["If-Modified-Since"] = savedMeta.lastModified;

    const response = await fetchWithRetry(url, headers, 3, options.waitOnRateLimit ?? true);
    if (response.status === 304) return { status: 'unchanged' };
    if (!response.ok) {
        console.warn(`[Hermidata] Feed GET failed: ${url} (${response.status})`);
        return { status: 'failed', httpStatus: response.status, retryAfterMs: retryAfterMs(response.headers.get('retry-after')) };
    }
    return {
        status: 'ok',
        text: await response.text(),
        meta: {
            etag: response.headers.get("etag"),
            lastModified: response.headers.get("last-modified"),
        },
    };
}
