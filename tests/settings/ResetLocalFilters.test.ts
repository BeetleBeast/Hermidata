// Settings asks the background to forget the RSS popup's filters after a tag, type or status changes. Both ends run
// here as they are, so they have to agree on the reply.

import { describe, expect, it, vi } from 'vitest';

const local = vi.hoisted(() => ({ items: {} as Record<string, unknown> }));

vi.mock('../../scripts/shared/utils/BrowserCompat', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/utils/BrowserCompat')>(),
    ext: {
        runtime: {
            sendMessage: (_message: unknown, reply: (response: unknown) => void) => handleLocalFilterReset(reply),
        },
        storage: {
            local: {
                get: (key: string, done: (result: Record<string, unknown>) => void) => done({ [key]: local.items[key] }),
                remove: (key: string) => void delete local.items[key],
            },
        },
    },
}));

import { handleLocalFilterReset } from '../../scripts/background/rssCache';
import { Build } from '../../scripts/settings/build';

describe('resetting the local filters', () => {
    it('removes the saved RSS filters and reports success to Settings', async () => {
        local.items.lastFilter = { include: { Tag: ['gone'] }, exclude: {}, sort: 'Alphabet' };
        const reset = Reflect.get(Build.prototype, 'ResetLocalFilters') as () => Promise<boolean>;

        await expect(reset.call({})).resolves.toBe(true);
        expect(local.items.lastFilter).toBeUndefined();
    });
});
