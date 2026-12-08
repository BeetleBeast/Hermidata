import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ICON_FLAG_COLOUR, ICON_LETTER_COLOUR, ICON_PATHS } from '../../scripts/shared/constants/icon';
import { setDynamicIcon } from '../../scripts/shared/utils/StringOutput';

const { setIcon } = vi.hoisted(() => ({ setIcon: vi.fn() }));
vi.mock('../../scripts/shared/utils/BrowserCompat', () => ({ ext: { action: { setIcon } } }));

/** Colours each path was painted with, in drawing order */
let painted: Map<string, unknown[]>;

class FakePath {
    readonly d: string;
    constructor(d: string) { this.d = d; }
}

class FakeCanvas {
    getContext() {
        const paint = (path: FakePath, colour: unknown) => painted.set(path.d, [...(painted.get(path.d) ?? []), colour]);
        const ctx = {
            fillStyle: '' as unknown,
            strokeStyle: '' as unknown,
            setTransform: () => {},
            createLinearGradient: () => ({ addColorStop: () => {} }),
            fill: (path: FakePath) => paint(path, ctx.fillStyle),
            stroke: (path: FakePath) => paint(path, ctx.strokeStyle),
            getImageData: () => ({}),
        };
        return ctx;
    }
}

const letterPaths = [...ICON_PATHS.letter, ICON_PATHS.hairline];

describe('setDynamicIcon', () => {
    beforeEach(() => {
        painted = new Map();
        setIcon.mockClear();
        vi.stubGlobal('Path2D', FakePath);
        vi.stubGlobal('OffscreenCanvas', FakeCanvas);
    });

    it('draws a grey letter without a flag for an untracked page', async () => {
        await setDynamicIcon({ state: 'untracked' }, 1);

        for (const d of letterPaths) expect(painted.get(d)).toContain(ICON_LETTER_COLOUR);
        expect(painted.has(ICON_PATHS.flag)).toBe(false);
        expect(painted.has(ICON_PATHS.ties)).toBe(false);
    });

    it('keeps the letter grey and colours the flag for another chapter of a tracked title', async () => {
        await setDynamicIcon({ state: 'title', colour: '#aa3366' }, 1);

        for (const d of letterPaths) expect(painted.get(d)).toContain(ICON_LETTER_COLOUR);
        for (const d of [ICON_PATHS.flag, ICON_PATHS.ties]) expect(painted.get(d)).toContain('#aa3366');
    });

    it('paints the letter and the flag in the bookmark colour on the tracked chapter', async () => {
        await setDynamicIcon({ state: 'chapter', colour: '#aa3366' }, 1);

        for (const d of [...letterPaths, ICON_PATHS.flag, ICON_PATHS.ties]) {
            expect(painted.get(d)).toContain('#aa3366');
            expect(painted.get(d)).not.toContain(ICON_LETTER_COLOUR);
        }
    });

    it('falls back to the default colour when the bookmark has none', async () => {
        await setDynamicIcon({ state: 'chapter' }, 1);

        for (const d of [...letterPaths, ICON_PATHS.flag]) expect(painted.get(d)).toContain(ICON_FLAG_COLOUR);
        expect(setIcon).toHaveBeenCalledWith(expect.objectContaining({ tabId: 1 }));
    });
});
