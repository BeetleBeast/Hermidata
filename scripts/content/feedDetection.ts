import { logConsoleError } from "../shared/utils/ErrorMessage";
import { sendToBackground } from "./messaging";
type RawScrappedFeed = {
    title: string;
    url: string;
    domain: string;
    lastFetched: string;
    lastBuildDateStr: string;
    image: string;
    latestItem: RawScrapedItem;
    lastToken: string | null;
};

type RawScrapedItem  = {
    title: string;
    link: string;
    pubDate: Date;
    guid: string;
};

export class FeedDetection {

    public async addFeedToGlobalMain(): Promise<void> {
        try {
            // 1. Head detection (cheapest — no network)
            let partials: Partial<RawScrappedFeed>[] = await this.getRssFeedsInHead();
    
            // 2. Body link detection (no network)
            partials = await this.getRssFeedsInBody(partials);
    
            // 3. Default path probing (network, only if nothing found yet)
            partials = await this.getRssFeedsFromDefaultPaths(partials);
    
            if (!partials.length) return;
    
            // 4. Normalize metadata (no network)
            const normalized = partials
                .map(f => { try { return this.normalizeFeedData(f) } catch { return null } })
                .filter(Boolean) as Partial<RawScrappedFeed>[];
    
            // 5. Send to background for fetching + parsing
            //    (background script handles CSP issues)
            await sendToBackground({
                type: 'BUILD_AND_SAVE_FEEDS',
                data: normalized
            });
        } catch (err) {
            logConsoleError('[Hermidata] addFeedToGlobalMain failed:', err);
        }
    }
    // ============================================================
    // Detection
    // ============================================================
    
    private async getRssFeedsInHead(): Promise<Partial<RawScrappedFeed>[]> {
        const rssLinks = [
            ...document.querySelectorAll(
                'link[rel="alternate"][type="application/rss+xml"], link[rel="alternate"][type="application/atom+xml"]'
            )
        ];
        return rssLinks.flatMap(link => {
            const url = resolveHref(link.getAttribute('href'));
            return url && !this.isSelfLink(url) ? [{ title: link.getAttribute('title') || document.title, url }] : [];
        });
    }

    /** A "feed" link pointing at the current page is an HTML page, not a feed. */
    private isSelfLink(url: string): boolean {
        const strip = (u: string) => u.split('#')[0].replace(/\/+$/, '');
        return strip(url) === strip(location.href);
    }
    
    private async getRssFeedsInBody(feeds: Partial<RawScrappedFeed>[]): Promise<Partial<RawScrappedFeed>[]> {
        const existing = new Set(feeds.map(f => f.url));
        const anchorCandidates = [...document.querySelectorAll<HTMLAnchorElement>('a[href*="rss"], a[href*="feed"], a[href$=".xml"]')];
    
        for (const a of anchorCandidates) {
            const text = (a.textContent || '').toLowerCase();
            const href = a.getAttribute('href');
            if (!href) continue;
    
            const isRssLike =
                text.includes('rss') ||
                text.includes('feed') ||
                /\/(rss|feed|atom)(\.xml)?$/i.test(href);
    
            if (!isRssLike) continue;
    
            const fullUrl = resolveHref(href);
            if (!fullUrl || this.isSelfLink(fullUrl)) continue;
            if (!existing.has(fullUrl)) {
                existing.add(fullUrl);
                feeds.push({
                    title: a.textContent?.trim() || document.title,
                    url: fullUrl
                });
            }
        }
    
        return feeds;
    }
    
    /**
     * Only called if head + body detection found nothing.
     * Probes common RSS paths — avoids unnecessary network requests on every page.
     */
    private async getRssFeedsFromDefaultPaths(feeds: Partial<RawScrappedFeed>[]): Promise<Partial<RawScrappedFeed>[]> {
        if (feeds.length > 0) return feeds; // ← skip if we already found something
    
        const possiblePaths = ['/feed', '/rss', '/atom.xml', '/rss.xml'];
        const existing = new Set(feeds.map(f => f.url));
    
        for (const path of possiblePaths) {
            const testUrl = new URL(path, location.origin).href;
            if (existing.has(testUrl)) continue;
    
            try {
                // no cookies: a probe of a guessed address should not carry the user's session
                const response = await fetch(testUrl, { method: 'HEAD', credentials: 'omit' });
                const contentType = response.headers.get('Content-Type') || '';
                if (response.ok && contentType.includes('xml') && !contentType.includes('html')) {
                    feeds.push({ title: document.title, url: testUrl });
                    break; // one is enough
                }
            } catch {
                // CORS / 404 — expected, ignore
            }
        }
    
        return feeds;
    }
    
    // ============================================================
    // Fetch + parse
    // ============================================================
    
    private normalizeFeedData(feed: Partial<RawScrappedFeed>): Partial<RawScrappedFeed> {
        if (!feed.url || !feed.title) throw new Error(`Feed missing url or title: ${JSON.stringify(feed)}`);
        const domain = new URL(feed.url).hostname.replace(/^www\./, '');
        return {
            title: feed.title.trim(),
            url: feed.url,
            domain,
        };
    }
}

/** An href as an absolute address, resolved like the page resolves it ( <base> included ); null when it is not one */
export function resolveHref(href: string | null): string | null {
    if (!href) return null;
    try {
        return new URL(href, document.baseURI).href;
    } catch {
        return null;
    }
}
