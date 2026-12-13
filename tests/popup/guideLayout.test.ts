import { describe, expect, it } from 'vitest';
import { GuideLayout } from '../../scripts/popup/frontend/guide';
import { GUIDE_STEPS } from '../../scripts/shared/constants';

const view = { width: 800, height: 500 };
const bubble = { width: 300, height: 150 };

describe('the shade with a hole per highlighted part', () => {
    it('covers the whole view when there is nothing to show', () => {
        expect(GuideLayout.maskPath(view, [])).toBe('M-2 -2H802V502H-2Z');
    });

    it('cuts one hole per part', () => {
        const path = GuideLayout.maskPath(view, [{ top: 10, left: 20, width: 100, height: 30 }, { top: 200, left: 20, width: 50, height: 40 }]);
        expect(path).toBe('M-2 -2H802V502H-2ZM20 10h100v30h-100ZM20 200h50v40h-50Z');
    });

    it('joins parts that overlap, which would otherwise be shaded again where they cross', () => {
        const path = GuideLayout.maskPath(view, [{ top: 10, left: 10, width: 100, height: 30 }, { top: 20, left: 100, width: 100, height: 30 }]);
        expect(path).toBe('M-2 -2H802V502H-2ZM10 10h190v40h-190Z');
    });
});

describe('where the bubble goes', () => {
    const inside = (spot: { top: number; left: number }) => {
        expect(spot.top).toBeGreaterThanOrEqual(8);
        expect(spot.left).toBeGreaterThanOrEqual(8);
        expect(spot.top + bubble.height).toBeLessThanOrEqual(view.height - 8);
        expect(spot.left + bubble.width).toBeLessThanOrEqual(view.width - 8);
    };

    it('goes below the part, centred on it', () => {
        const spot = GuideLayout.placeBubble({ top: 20, left: 300, width: 200, height: 40 }, bubble, view);
        expect(spot).toEqual({ top: 70, left: 250 });
    });

    it.each([
        ['right', { top: 100, left: 410 }],
        ['left', { top: 100, left: 90 }],
    ] as const)('takes the %s side when the step asks for it', (side, expected) => {
        const spot = GuideLayout.placeBubble({ top: 100, left: 400, width: 0, height: 20 }, bubble, view, side);
        expect(spot).toEqual(expected);
    });

    it('goes above when the step asks for it, though there is room below', () => {
        const spot = GuideLayout.placeBubble({ top: 300, left: 300, width: 200, height: 40 }, bubble, view, 'above');
        expect(spot).toEqual({ top: 140, left: 250 });
    });

    it('takes another side when the asked one has no room', () => {
        const spot = GuideLayout.placeBubble({ top: 20, left: 780, width: 20, height: 40 }, bubble, view, 'right');
        expect(spot).toEqual({ top: 70, left: 492 });
    });

    it('goes above when there is no room below', () => {
        const spot = GuideLayout.placeBubble({ top: 400, left: 300, width: 200, height: 40 }, bubble, view);
        expect(spot).toEqual({ top: 240, left: 250 });
    });

    it('goes beside a part that takes the whole height', () => {
        const spot = GuideLayout.placeBubble({ top: 20, left: 20, width: 100, height: 460 }, bubble, view);
        expect(spot).toEqual({ top: 20, left: 130 });
    });

    it('stays in view next to a part at the edge', () => {
        inside(GuideLayout.placeBubble({ top: 0, left: 780, width: 20, height: 20 }, bubble, view));
        inside(GuideLayout.placeBubble({ top: 0, left: 0, width: 20, height: 20 }, bubble, view));
    });

    it.each([
        [{ top: 0, left: 0, width: 800, height: 400 }, 342],
        [{ top: 100, left: 0, width: 800, height: 400 }, 8],
    ])('keeps to the far edge when the part leaves no side free', (around, top) => {
        expect(GuideLayout.placeBubble(around, bubble, view)).toEqual({ top, left: 250 });
    });

    it('sits in the middle when there is no part to point at', () => {
        expect(GuideLayout.placeBubble(null, bubble, view)).toEqual({ top: 175, left: 250 });
    });

    it('keeps its top edge on screen in a popup shorter than itself', () => {
        const spot = GuideLayout.placeBubble({ top: 10, left: 10, width: 50, height: 20 }, bubble, { width: 800, height: 100 });
        expect(spot.top).toBe(8);
    });
});

describe('the steps about a marker window', () => {
    const windows = { menu: '#bookmark-menu', add: '#bookmark-add-marker', manager: '#bookmark-manager' };

    it('puts the bubble beside the window', () => {
        for (const step of GUIDE_STEPS.filter(step => step.panel)) {
            expect([step.title, step.anchor, step.side]).toEqual([step.title, windows[step.panel!], 'right']);
        }
    });

    it('has room there next to the widest window of a full size popup', () => {
        // the windows start 10px in and are at most 480px wide, the narrow bubble is 286px
        const spot = GuideLayout.placeBubble({ top: 46, left: 6, width: 488, height: 250 }, { width: 286, height: 150 }, { width: 800, height: 305 }, 'right');
        expect(spot).toEqual({ top: 46, left: 504 });
    });
});
