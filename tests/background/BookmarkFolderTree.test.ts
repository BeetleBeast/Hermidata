import { describe, expect, it, vi } from 'vitest';

const folder = (id: string, title: string, children: unknown[]) => ({ id, title, children });
const page = (id: string, url: string) => ({ id, title: id, url });

vi.hoisted(() => {
    vi.stubGlobal('chrome', { bookmarks: {}, runtime: {} });
});

import { getBookmarkFolderTree } from '../../scripts/background/bookmarks';
import { ext } from '../../scripts/shared/utils/BrowserCompat';

describe('getBookmarkFolderTree', () => {
    it('lists the folders under the tree root, counting only the web pages each holds itself', async () => {
        const root = folder('0', '', [
            folder('1', 'Bookmarks bar', [
                page('a', 'https://site.com/a'),
                page('separator', 'data:'),
                page('script', 'javascript:void(0)'),
                folder('10', '', [page('b', 'http://site.com/b'), page('c', 'https://site.com/c')]),
            ]),
            page('loose', 'https://site.com/loose'),
        ]);
        Object.assign(ext.bookmarks, { getTree: (done: (nodes: unknown[]) => void) => done([root]) });

        expect(await getBookmarkFolderTree()).toEqual([
            { id: '1', title: 'Bookmarks bar', count: 1, children: [{ id: '10', title: '(unnamed folder)', count: 2, children: [] }] },
        ]);
    });
});
