import { afterEach, describe, expect, it, vi } from 'vitest';
import { resolveHref } from '../../scripts/content/feedDetection';

afterEach(() => vi.unstubAllGlobals());

describe('resolveHref', () => {
    it('resolves against the base of the page, not its origin', () => {
        vi.stubGlobal('document', { baseURI: 'https://site.com/novels/solo-leveling/' });
        expect(resolveHref('feed.xml')).toBe('https://site.com/novels/solo-leveling/feed.xml');
    });

    it('skips an href that is not an address instead of throwing', () => {
        vi.stubGlobal('document', { baseURI: 'https://site.com/' });
        expect(resolveHref('http://[broken')).toBeNull();
        expect(resolveHref('')).toBeNull();
        expect(resolveHref(null)).toBeNull();
    });
});
