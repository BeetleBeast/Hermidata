import { afterEach, describe, expect, it, vi } from 'vitest';
import { LinkPageReader } from '../../scripts/background/linkPage';

const LINK = 'https://manga.com/solo-leveling/chapter-12';

type Page = { status?: number; type?: string | null; finalUrl?: string; home?: string };

const pageTitled = (title: string) => `<!doctype html><html><head><title>${title}</title></head><body>text</body></html>`;

/** The site answers with this body ( and its home page with another title ); a real Response has no settable url, so it is defined on it */
function siteAnswers(body: BodyInit | null, { status = 200, type = 'text/html; charset=utf-8', finalUrl = LINK, home = pageTitled('Manga.com - Read manga') }: Page = {}) {
    const answer = (content: BodyInit | null, url: string) => {
        const response = new Response(content, { status });
        if (type) response.headers.set('content-type', type);
        else response.headers.delete('content-type');
        Object.defineProperty(response, 'url', { value: url });
        return response;
    };
    const fetchMock = vi.fn(async (url: string, _options?: RequestInit) => url === new URL(url).origin + '/' && url !== LINK ? answer(home, url) : answer(body, finalUrl));
    vi.stubGlobal('fetch', fetchMock);
    return fetchMock;
}

afterEach(() => {
    vi.unstubAllGlobals();
    LinkPageReader.forgetHomePages();
});

describe('LinkPageReader.read', () => {
    it('reads the page title and the address after redirects', async () => {
        siteAnswers(pageTitled('\n  Solo Leveling   Chapter 12 '), { finalUrl: 'https://manga.com/read/solo-leveling/chapter-12' });
        expect(await LinkPageReader.read('https://short.link/x')).toEqual({
            url: 'https://manga.com/read/solo-leveling/chapter-12',
            pageTitle: 'Solo Leveling Chapter 12',
        });
    });

    it('sends no cookies', async () => {
        const fetchMock = siteAnswers(pageTitled('Solo Leveling Chapter 12'));
        await LinkPageReader.read(LINK);
        expect(fetchMock.mock.calls[0][1]).toMatchObject({ credentials: 'omit' });
    });

    it('decodes entities once', async () => {
        siteAnswers(pageTitled('Tom &amp; Jerry&#39;s &#x201C;Life&#8221; &amp;lt; &bogus; Chapter 3'));
        expect((await LinkPageReader.read(LINK)).pageTitle).toBe('Tom & Jerry\'s “Life” &lt; &bogus; Chapter 3');
    });

    it('reads the title in the charset the page declares after it', async () => {
        const head = new TextEncoder().encode('<html><head><title>');
        const sjis = new Uint8Array([0x93, 0xfa, 0x96, 0x7b]); // 日本
        const rest = new TextEncoder().encode(' Chapter 1</title><meta charset="shift_jis"></head>');
        siteAnswers(new Uint8Array([...head, ...sjis, ...rest]), { type: 'text/html' });
        expect((await LinkPageReader.read(LINK)).pageTitle).toBe('日本 Chapter 1');
    });

    it('stops downloading once it has the title', async () => {
        let chunks = 0;
        const endless = new ReadableStream<Uint8Array>({
            pull(controller) {
                controller.enqueue(new TextEncoder().encode(chunks++ ? 'x'.repeat(2_000) : pageTitled('Solo Leveling Chapter 12')));
            },
        });
        siteAnswers(endless);
        expect((await LinkPageReader.read(LINK)).pageTitle).toBe('Solo Leveling Chapter 12');
        expect(chunks).toBeLessThan(10);
    });

    it('gives up on a page that never gets to a title', async () => {
        const endless = new ReadableStream<Uint8Array>({ pull: c => c.enqueue(new Uint8Array(64 * 1024).fill(120)) });
        siteAnswers(endless);
        await expect(LinkPageReader.read(LINK)).rejects.toMatchObject({ problem: 'no-title' });
    });

    it.each([
        ['an error page', pageTitled('Not found'), { status: 404 }, 'unavailable'],
        ['a login page it was redirected to', pageTitled('Log in'), { finalUrl: 'https://manga.com/user/login?next=x' }, 'redirected'],
        ['the home page it was redirected to', pageTitled('Manga.com'), { finalUrl: 'https://manga.com/' }, 'redirected'],
        ['a file', 'PDF', { type: 'application/pdf' }, 'not-a-page'],
        ['a page without a title', '<html><body>hi</body></html>', {}, 'no-title'],
        ['a title that is only the site name', pageTitled('Manga.com'), {}, 'no-title'],
        ['a title that every page of the site has ( it fills in the real one with a script )', pageTitled('MangaFire - Read Manga Online Free'), { home: pageTitled('MangaFire - Read Manga Online Free') }, 'no-title'],
        ['a title that is only a chapter number', pageTitled('Chapter 12'), {}, 'no-title'],
        ['a title that is read as only a season and episode', pageTitled('[Season 3] Ep. 100 | Tower of God'), {}, 'no-title'],
    ] as const)('refuses %s', async (_name, body, page, problem) => {
        siteAnswers(body, page);
        await expect(LinkPageReader.read(LINK)).rejects.toMatchObject({ name: 'LinkPageError', problem });
    });

    it('accepts a link whose own address has "login" in it', async () => {
        const url = 'https://manga.com/login-of-the-gods/chapter-2';
        siteAnswers(pageTitled('Login of the Gods Chapter 2'), { finalUrl: url });
        expect((await LinkPageReader.read(url)).pageTitle).toBe('Login of the Gods Chapter 2');
    });

    it('still accepts a page when the home page cannot be read', async () => {
        vi.stubGlobal('fetch', vi.fn(async (url: string) => {
            if (url === LINK) return Object.defineProperty(new Response(pageTitled('Solo Leveling Chapter 12'), { headers: { 'content-type': 'text/html' } }), 'url', { value: LINK });
            throw new TypeError('Failed to fetch');
        }));
        expect((await LinkPageReader.read(LINK)).pageTitle).toBe('Solo Leveling Chapter 12');
    });

    it('asks a site for its home page only once', async () => {
        const fetchMock = siteAnswers(pageTitled('Solo Leveling Chapter 12'));
        await LinkPageReader.read(LINK);
        fetchMock.mockClear();
        await LinkPageReader.read(LINK);
        expect(fetchMock.mock.calls.map(call => call[0])).toEqual([LINK]);
    });

    it('refuses a site that does not answer', async () => {
        vi.stubGlobal('fetch', vi.fn(async () => { throw new TypeError('Failed to fetch'); }));
        await expect(LinkPageReader.read(LINK)).rejects.toMatchObject({ problem: 'unavailable' });
    });

    it('never requests a link that is not a web page', async () => {
        const fetchMock = siteAnswers(pageTitled('x'));
        await expect(LinkPageReader.read('mailto:a@b.c')).rejects.toMatchObject({ problem: 'not-a-page' });
        expect(fetchMock).not.toHaveBeenCalled();
    });
});
