import { readFileSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PopupGuide } from '../../scripts/popup/frontend/guide';
import { GUIDE_QUESTION, GUIDE_STEPS, makePracticeItem } from '../../scripts/shared/constants';
import { PopupGuideStore } from '../../scripts/shared/db/Storage';
import { getUnread } from '../../scripts/shared/utils/Unread';
import type { GuideHost, GuideView, PopupGuideState } from '../../scripts/shared/types/popup';

vi.mock('../../scripts/shared/db/Storage', () => ({
    PopupGuideStore: {
        pending: vi.fn(),
        saveStep: vi.fn().mockResolvedValue(undefined),
        finish: vi.fn().mockResolvedValue(undefined),
    },
}));

/** The popup tests run in node: just enough of an element for the guide */
class FakeElement {
    open = false;
    hidden = false;
    disabled = false;
    size = 20;
    value = '';
    textContent = '';
    style: Record<string, string> = {};
    dataset: Record<string, string> = {};
    offsetWidth = 300;
    offsetHeight = 150;
    /** What the page itself does when this is clicked */
    real = vi.fn();
    private listeners = new Map<string, (() => void)[]>();
    readonly selector: string;

    constructor(selector: string) { this.selector = selector; }
    addEventListener(type: string, listener: () => void) { this.listeners.set(type, [...(this.listeners.get(type) ?? []), listener]); }
    emit(type: string) { for (const listener of this.listeners.get(type) ?? []) listener(); }
    closest(selector: string) { return selector === this.selector ? this : null; }
    matches(selector: string) { return selector === ':popover-open' && this.open; }
    getBoundingClientRect() { return { top: 10, left: 10, width: this.size, height: this.size }; }
    setAttribute() {}
    focus() {}
    click() { userEvent('click', this); }
    showPopover() { this.open = true; }
    hidePopover() { this.open = false; }
}

/** An event as it reaches the page: the guide's guard first, then the page's own handler unless it was stopped */
function userEvent(type: string, target: FakeElement, key?: string) {
    const event = { type, target, key, prevented: false, stopped: false, preventDefault() { this.prevented = true; }, stopPropagation() { this.stopped = true; } };
    for (const guard of guards.get(type) ?? []) guard(event);
    if (!event.stopped && type === 'click') target.real();
    return event;
}

const PANEL_TRIGGERS: Record<string, string> = {
    '#openBookmarkMenu': '#bookmark-menu',
    '#addNewBookmarkBtn-Menu': '#bookmark-add-marker',
    '.bookmarkMenuBtn': '#bookmark-manager',
};

let elements: Map<string, FakeElement>;
let guards: Map<string, ((event: unknown) => void)[]>;
let host: GuideHost & { showView: ReturnType<typeof vi.fn<(view: GuideView) => unknown>> };
const reload = vi.fn();

const el = (selector: string) => {
    let element = elements.get(selector);
    if (!element) {
        element = new FakeElement(selector);
        elements.set(selector, element);
        const panel = PANEL_TRIGGERS[selector];
        if (panel) element.real.mockImplementation(() => el(panel).showPopover());
    }
    return element;
};
const stepOf = (title: string) => GUIDE_STEPS.findIndex(step => step.title === title);
const count = () => el('#popupGuide-count').textContent;
const counted = (step: number) => `${step + 1} of ${GUIDE_STEPS.length}`;
const settle = () => new Promise(resolve => setTimeout(resolve, 0));
const press = async (button: 'skip' | 'back' | 'next') => {
    el(`#popupGuide-${button}`).emit('click');
    await settle();
};
const click = async (selector: string) => {
    const event = userEvent('click', el(selector));
    await settle();
    return event;
};
const open = async (waiting: PopupGuideState | null) => {
    vi.mocked(PopupGuideStore.pending).mockResolvedValue(waiting);
    await new PopupGuide(host).startIfPending();
};
/** Opens the popup on a guide that was accepted before and closed at this step */
const start = (title: string) => open({ step: stepOf(title) });

beforeEach(() => {
    vi.clearAllMocks();
    elements = new Map();
    guards = new Map();
    host = { showView: vi.fn(), showPracticeMarker: vi.fn(), showPracticeFeed: vi.fn() };
    vi.stubGlobal('document', {
        querySelector: (selector: string) => selector === '#popupGuide:popover-open'
            ? (el('#popupGuide').open ? el('#popupGuide') : null)
            : el(selector),
    });
    vi.stubGlobal('window', {
        innerWidth: 800,
        innerHeight: 500,
        location: { reload },
        addEventListener: (type: string, listener: (event: unknown) => void) => guards.set(type, [...(guards.get(type) ?? []), listener]),
        removeEventListener: (type: string, listener: (event: unknown) => void) => guards.set(type, (guards.get(type) ?? []).filter(other => other !== listener)),
    });
});

afterEach(() => vi.unstubAllGlobals());

describe('the steps of the popup guide', () => {
    it('only name parts the popup has', () => {
        const html = readFileSync('pages/popup.html', 'utf-8');
        const known = (selector: string) => selector.startsWith('#')
            ? html.includes(`id="${selector.slice(1)}"`)
            : new RegExp(`class="[^"]*\\b${selector.slice(1)}\\b`).test(html);
        const named = GUIDE_STEPS.flatMap(step => [...step.targets, step.anchor ?? step.targets[0], step.press ?? step.targets[0]]);
        expect(named.filter(selector => !known(selector))).toEqual([]);
    });

    it('highlight the button they ask the user to press', () => {
        expect(GUIDE_STEPS.filter(step => step.press && !step.targets.includes(step.press))).toEqual([]);
    });

    it('have a practice item with a chapter that counts as new', () => {
        expect(getUnread(makePracticeItem())?.newCount).toBe(2);
    });
});

describe('the popup guide', () => {
    it('stays away when it is not waiting', async () => {
        await open(null);
        expect(PopupGuide.isOpen).toBe(false);
    });

    it('first asks whether to start', async () => {
        await open({ step: null });
        expect(el('#popupGuide-title').textContent).toBe(GUIDE_QUESTION.title);
        expect(el('#popupGuide-skip').textContent).toBe('No');
        expect(el('#popupGuide-next').textContent).toBe('Yes');
        expect(el('#popupGuide-back').hidden).toBe(true);
        expect(count()).toBe('');
    });

    it('starts at the first step on Yes', async () => {
        await open({ step: null });
        await press('next');
        expect(count()).toBe(counted(0));
        expect(PopupGuideStore.saveStep).toHaveBeenLastCalledWith(0);
    });

    it('is gone for good on No, without reloading a popup it never changed', async () => {
        await open({ step: null });
        await press('skip');
        expect(PopupGuideStore.finish).toHaveBeenCalledOnce();
        expect(PopupGuide.isOpen).toBe(false);
        expect(reload).not.toHaveBeenCalled();
    });

    it('asks again when the stored step no longer exists', async () => {
        await open({ step: 400 });
        expect(el('#popupGuide-title').textContent).toBe(GUIDE_QUESTION.title);
    });

    it('keeps the step as Next and Back move it', async () => {
        await start('Title and chapter');
        await press('next');
        expect(PopupGuideStore.saveStep).toHaveBeenLastCalledWith(1);
        await press('back');
        expect(PopupGuideStore.saveStep).toHaveBeenLastCalledWith(0);
    });

    it('waits for the user to press the highlighted button, and keeps the page from acting on it', async () => {
        await start('RSS');
        expect(el('#popupGuide-next').hidden).toBe(true);
        await click('#HDRssBtn');
        expect(el('#HDRssBtn').real).not.toHaveBeenCalled();
        expect(count()).toBe(counted(stepOf('RSS') + 1));
    });

    it('blocks every other control', async () => {
        await start('RSS');
        await click('#notes');
        expect(el('#notes').real).not.toHaveBeenCalled();
        expect(count()).toBe(counted(stepOf('RSS')));
    });

    it('blocks typing, lets Tab through, and leaves Escape to close the popup', async () => {
        await start('RSS');
        expect(userEvent('keydown', el('#notes'), 'a').prevented).toBe(true);
        expect(userEvent('keydown', el('#notes'), 'Tab').prevented).toBe(false);
        const escape = userEvent('keydown', el('#notes'), 'Escape');
        expect([escape.prevented, escape.stopped]).toEqual([false, true]);
        expect(userEvent('keydown', el('#HDRssBtn'), 'Enter').prevented).toBe(false);
    });

    it.each(['disabled', 'not on screen'])('offers Next when the button to press is %s', async state => {
        if (state === 'disabled') el('#HDRssBtn').disabled = true;
        else el('#HDRssBtn').size = 0;
        await start('RSS');
        expect(el('#popupGuide-next').hidden).toBe(false);
    });

    it('opens the marker window a step is about, and closes it again after', async () => {
        await start('Markers');
        await click('#openBookmarkMenu');
        expect(el('#bookmark-menu').open).toBe(true);
        await press('back');
        expect(el('#bookmark-menu').open).toBe(false);
    });

    it('can resume inside a marker window', async () => {
        await start('Marker manager');
        expect(el('#bookmark-manager').open).toBe(true);
        expect(host.showPracticeMarker).toHaveBeenCalled();
    });

    it('fills the add marker form with an example', async () => {
        await start('Name it');
        expect(el('#bookmarkLabelInput').value).toBe('Reread');
    });

    it('brings out "Save as separate item", which a new user would not see', async () => {
        await start('Save as separate item');
        expect(el('.saveActions').dataset.separate).toBe('primary');
    });

    it('switches to RSS view, with practice data, and back', async () => {
        await start('RSS');
        await click('#HDRssBtn');
        expect(host.showView).toHaveBeenLastCalledWith('rss');
        expect(el('#subscribeBtn').disabled).toBe(false);
        await press('next');
        expect(host.showPracticeFeed).toHaveBeenCalled();
    });

    it('explains Save and Save as separate item without asking for a press', async () => {
        await start('Save');
        expect(el('#popupGuide-next').hidden).toBe(false);
        await press('next');
        expect(el('#popupGuide-next').hidden).toBe(false);
    });

    it.each(['Done', 'Skip'])('is finished for good by %s, and reloads the popup to drop the practice data', async button => {
        if (button === 'Done') {
            await start('Back to Classic');
            await click('#HDClassicBtn');
            await press('next');
        } else {
            await start('Name it');
            await press('skip');
        }
        expect(PopupGuideStore.finish).toHaveBeenCalledOnce();
        expect(PopupGuide.isOpen).toBe(false);
        expect(reload).toHaveBeenCalledOnce();
    });

    it('does not reload a popup that only showed real parts', async () => {
        await start('Settings');
        await press('next');
        expect(reload).not.toHaveBeenCalled();
    });

    it('carries on when RSS view cannot be opened', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        host.showView.mockImplementation(view => view === 'rss' ? Promise.reject(new Error('no feeds')) : undefined);
        await start('The bottom row');
        expect(count()).toBe(counted(stepOf('The bottom row')));
        await press('skip');
        expect(PopupGuide.isOpen).toBe(false);
        error.mockRestore();
    });

    it('keeps its buttons working when a step cannot be drawn', async () => {
        const error = vi.spyOn(console, 'error').mockImplementation(() => {});
        const root = el('#popupGuide');
        // the first showPopover opens the guide, the second is the redraw of the step
        vi.spyOn(root, 'showPopover').mockImplementationOnce(() => { root.open = true; }).mockImplementationOnce(() => { throw new Error('cannot draw'); });
        await start('Title and chapter');
        await press('next');
        expect(count()).toBe(counted(stepOf('Title and chapter') + 1));
        error.mockRestore();
    });

    it('moves one step for a double press while the view is still switching', async () => {
        let opened = () => {};
        host.showView.mockImplementation(view => view === 'rss' ? new Promise<void>(resolve => { opened = resolve; }) : undefined);
        await start('RSS');
        userEvent('click', el('#HDRssBtn'));
        userEvent('click', el('#HDRssBtn'));
        await settle();
        opened();
        await settle();
        expect(count()).toBe(counted(stepOf('Subscribe')));
    });
});
