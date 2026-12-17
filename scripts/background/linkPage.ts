import type { LinkPage } from "../shared/types";
import { LinkPageError } from "../shared/utils/dedicatedErrors";
import { isWebBookmark, TrimTitle } from "../shared/utils/StringOutput";

/**
 * Reads the title of a page that is not open, for "Save to Hermidata" on a link.
 * Runs in the background, which is a service worker in Chrome: no DOMParser here.
 */
export class LinkPageReader {
    private static readonly FETCH_TIMEOUT_MS = 20_000;
    private static readonly MAX_BYTES = 512 * 1024;  // the title is in the head: a page without one by now has none worth waiting for
    private static readonly MIN_BYTES = 1024;        // a page must declare its charset within this, also when that is after the title
    private static readonly CLOSING_TITLE = /<\/title\s*>/i;

    /** The link's address after redirects, and the title of the page there. Throws LinkPageError when either cannot be trusted */
    public static async read(link: string): Promise<LinkPage> {
        if (!isWebBookmark(link)) throw new LinkPageError(link, 'not-a-page');

        const abort = new AbortController();
        const timer = setTimeout(() => abort.abort(new Error(`no answer within ${this.FETCH_TIMEOUT_MS / 1000}s`)), this.FETCH_TIMEOUT_MS);
        try {
            const { url, html } = await this.download(link, abort.signal);
            const pageTitle = this.findTitle(html);
            if (!this.namesAWork(pageTitle, url) || await this.isSharedBySite(url, pageTitle, abort.signal)) throw new LinkPageError(link, 'no-title');
            return { url, pageTitle };
        } catch (error) {
            if (error instanceof LinkPageError) throw error;
            throw new LinkPageError(link, 'unavailable', { cause: error });
        } finally {
            clearTimeout(timer);
            abort.abort(); // the rest of the page is not needed
        }
    }

    private static async download(link: string, signal: AbortSignal): Promise<{ url: string; html: string }> {
        const response = await fetch(link, { credentials: 'omit', signal });
        if (!response.ok) throw new LinkPageError(link, 'unavailable', { cause: new Error(`HTTP ${response.status}`) });

        const url = response.url || link;
        if (this.leadsElsewhere(link, url)) throw new LinkPageError(link, 'redirected');

        const contentType = response.headers.get('content-type') ?? '';
        if (contentType && !/html/i.test(contentType)) throw new LinkPageError(link, 'not-a-page');
        return { url, html: await this.readHead(response, contentType) };
    }

    /** The title of each site's home page, kept for as long as the background runs */
    private static readonly homeTitles = new Map<string, Promise<string | undefined>>();

    public static forgetHomePages(): void {
        this.homeTitles.clear();
    }

    /**
     * A page that fills in its title with a script ( MangaFire ) is served with the title of the whole site, for every link.
     * That title says nothing about the work, so it is not one. A home page that cannot be read says nothing either way.
     */
    private static async isSharedBySite(url: string, pageTitle: string, signal: AbortSignal): Promise<boolean> {
        const { origin, pathname } = new URL(url);
        if (pathname === '/') return false;

        let home = this.homeTitles.get(origin);
        if (!home) {
            home = this.readHomeTitle(origin, signal);
            this.homeTitles.set(origin, home);
            void home.then(title => { if (title === undefined) this.homeTitles.delete(origin); }); // try again next time
        }
        return (await home)?.toLowerCase() === pageTitle.toLowerCase();
    }

    private static async readHomeTitle(origin: string, signal: AbortSignal): Promise<string | undefined> {
        try {
            const response = await fetch(`${origin}/`, { credentials: 'omit', signal });
            if (!response.ok) return undefined;
            return this.findTitle(await this.readHead(response, response.headers.get('content-type') ?? '')) || undefined;
        } catch {
            return undefined;
        }
    }

    /** Redirected to a login or home page: what is there is not what the link was for */
    private static leadsElsewhere(link: string, finalUrl: string): boolean {
        const from = new URL(link).pathname;
        const to = new URL(finalUrl).pathname;
        const isLogin = (path: string) => /\/(?:log|sign)[-_]?in(?:\.\w+)?(?:\/|$)/i.test(path);
        return (isLogin(to) && !isLogin(from)) || (to === '/' && from !== '/');
    }

    /** The page up to its title ( or MAX_BYTES ), in the charset of the response or the page itself */
    private static async readHead(response: Response, contentType: string): Promise<string> {
        const reader = response.body?.getReader();
        if (!reader) return '';

        const latin1 = new TextDecoder('latin1'); // one character per byte: enough to find tags in any charset used on the web
        const chunks: Uint8Array[] = [];
        let size = 0;
        let markup = '';
        while (size < this.MAX_BYTES && !(size >= this.MIN_BYTES && this.CLOSING_TITLE.test(markup))) {
            const { done, value } = await reader.read();
            if (done) break;
            chunks.push(value);
            size += value.length;
            markup += latin1.decode(value);
        }

        const bytes = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) {
            bytes.set(chunk, offset);
            offset += chunk.length;
        }
        const charset = /charset=["']?([\w-]+)/i.exec(contentType)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(markup)?.[1];
        return this.decoderFor(charset).decode(bytes);
    }

    private static decoderFor(charset: string | undefined): TextDecoder {
        try { return new TextDecoder(charset); }
        catch { return new TextDecoder(); } // a charset that does not exist
    }

    private static findTitle(html: string): string {
        const title = /<title\b[^>]*>([\s\S]*?)<\/title\s*>/i.exec(html)?.[1] ?? '';
        return this.decodeEntities(title).replace(/\s+/g, ' ').trim();
    }

    private static readonly NAMED_ENTITIES: Record<string, string> = {
        amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ',
        ndash: '–', mdash: '—', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”', hellip: '…', middot: '·', bull: '•', raquo: '»', laquo: '«',
    };

    private static decodeEntities(text: string): string {
        return text.replace(/&(?:#x([\da-f]+)|#(\d+)|(\w+));/gi, (entity, hex?: string, decimal?: string, name?: string) => {
            if (name) return this.NAMED_ENTITIES[name.toLowerCase()] ?? entity;
            const codePoint = hex ? Number.parseInt(hex, 16) : Number(decimal);
            return codePoint > 0 && codePoint <= 0x10FFFF ? String.fromCodePoint(codePoint) : entity;
        });
    }

    /** Not just the site's name ( a page that fills in its title with a script ) or a chapter number */
    private static namesAWork(pageTitle: string, url: string): boolean {
        const title = TrimTitle.trimTitle(pageTitle, url).title;
        const withoutTags = title.replace(/\[[^\]]*\]/g, '').trim(); // "[Season 3] Ep. 100"
        if (!withoutTags || /^(?:chapter|chap|ch|episode|ep)\.?\s*[\d.]+$/i.test(withoutTags)) return false;

        const plain = (text: string) => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
        const host = new URL(url).hostname.replace(/^www\./, '');
        return ![host, ...host.split('.')].some(name => plain(name) === plain(title));
    }
}
