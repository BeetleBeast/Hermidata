import { GUIDE_QUESTION, GUIDE_STEPS } from "../../shared/constants";
import { PopupGuideStore } from "../../shared/db/Storage";
import type { GuideBubble, GuideHost, GuidePanel, GuidePractice, GuideRect, GuideSide, GuideSize, GuideStep } from "../../shared/types/popup";
import { logConsoleError } from "../../shared/utils/ErrorMessage";
import { getElement, setElement } from "../../shared/utils/Selection";

/** Space between the bubble and what it points at, and between the bubble and the popup's edge */
const GAP = 10;
const EDGE = 8;
/** How far a hole reaches past the part it shows */
const PADDING = 4;
/** How far the shade reaches past the view, so the outline around the holes does not show around the popup too */
const BLEED = 2;
/** Each marker window, and the button of the popup that opens and fills it */
const PANELS: Record<GuidePanel, { panel: string; trigger: string }> = {
    menu: { panel: '#bookmark-menu', trigger: '#openBookmarkMenu' },
    add: { panel: '#bookmark-add-marker', trigger: '#addNewBookmarkBtn-Menu' },
    manager: { panel: '#bookmark-manager', trigger: '.bookmarkMenuBtn' },
};
/** What the user does to the popup: none of it reaches the page while the guide is up, except through the guide */
const GUARDED_EVENTS = ['pointerdown', 'mousedown', 'mouseup', 'click', 'dblclick', 'contextmenu', 'keydown'] as const;

/**
 * The walk through the popup: a layer on top of everything that shades all but the part it is talking about.
 * The user presses the real buttons, but nothing they press reaches the page: the guide moves on and puts the result
 * on screen itself, with made-up data where there is none, so nothing is ever saved. It waits in storage until it is
 * skipped or done, so closing the popup only pauses it.
 */
export class PopupGuide {
    /** The step on screen, or null while asking whether to start */
    private step: number | null = null;
    /** A step still being shown: a second press meanwhile would skip one */
    private busy = false;
    /** The guide is clicking a button of the popup itself, which the guard must let through */
    private performing = false;
    /** Practice data was put on screen: the popup is reloaded afterwards to drop it */
    private hasPractised = false;
    private readonly host: GuideHost;
    private readonly reposition = () => this.draw();
    private readonly guard = (event: Event) => this.filter(event);

    constructor(host: GuideHost) {
        this.host = host;
    }

    static get isOpen(): boolean {
        return getElement('#popupGuide:popover-open') !== null;
    }

    /** Opens the guide when it is waiting to be shown: with the question first, or where it was closed */
    async startIfPending(): Promise<void> {
        const waiting = await PopupGuideStore.pending();
        const root = getElement<HTMLElement>('#popupGuide');
        if (!waiting || !root) return;

        getElement('#popupGuide-next')?.addEventListener('click', () => void this.next());
        getElement('#popupGuide-back')?.addEventListener('click', () => void this.back());
        getElement('#popupGuide-skip')?.addEventListener('click', () => void this.finish());
        for (const type of GUARDED_EVENTS) window.addEventListener(type, this.guard, true);
        window.addEventListener('resize', this.reposition);
        root.showPopover();

        const { step } = waiting;
        if (step !== null && step < GUIDE_STEPS.length) await this.show(step);
        else await this.ask();
    }

    private async next(): Promise<void> {
        if (this.step === null) await this.show(0);
        else if (this.step < GUIDE_STEPS.length - 1) await this.show(this.step + 1);
        else await this.finish();
    }

    private async back(): Promise<void> {
        if (this.step) await this.show(this.step - 1);
    }

    /** Offers the guide: Yes starts it, No means it never returns on its own */
    private async ask(): Promise<void> {
        this.step = null;
        const { title, text } = GUIDE_QUESTION;
        this.write({ title, text, count: '', hasBack: false, skip: 'No', next: 'Yes' });
        await this.place();
    }

    private async show(step: number): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        this.step = step;
        const { view, panel, practice, title, text } = GUIDE_STEPS[step];

        this.write({
            title,
            text,
            count: `${step + 1} of ${GUIDE_STEPS.length}`,
            hasBack: step > 0,
            skip: 'Skip',
            next: step === GUIDE_STEPS.length - 1 ? 'Done' : 'Next',
        });

        // beside a marker window there is only room for a narrower bubble
        setElement<HTMLElement>('#popupGuide', el => el.dataset.panel = String(Boolean(panel)));

        await PopupGuideStore.saveStep(step).catch(error => logConsoleError('[Guide] could not keep the step', error));
        try {
            await this.host.showView(view);
            this.setPanel(panel);
            for (const item of practice ?? []) await this.rehearse(item);
        } catch (error) {
            // the step is still explained, only without what it wanted to show
            logConsoleError('[Guide] could not set up the step', error);
        }
        try {
            await this.place();
        } catch (error) {
            logConsoleError('[Guide] could not draw the step', error);
        } finally {
            // otherwise Next, Back and Skip would stop working until the popup is closed
            this.busy = false;
        }
    }

    private async finish(): Promise<void> {
        if (this.busy) return;
        this.busy = true;
        await PopupGuideStore.finish().catch(error => logConsoleError('[Guide] could not finish', error));
        for (const type of GUARDED_EVENTS) window.removeEventListener(type, this.guard, true);
        window.removeEventListener('resize', this.reposition);
        getElement<HTMLElement>('#popupGuide')?.hidePopover();
        if (this.hasPractised) window.location.reload();
    }

    /** Opens the marker window a step is about and closes the others, through the popup's own buttons */
    private setPanel(wanted: GuidePanel | undefined): void {
        for (const [name, { panel }] of Object.entries(PANELS)) {
            const element = getElement<HTMLElement>(panel);
            if (name !== wanted && element?.matches(':popover-open')) element.hidePopover();
        }
        if (!wanted || getElement(PANELS[wanted].panel)?.matches(':popover-open')) return;
        this.performing = true;
        getElement<HTMLButtonElement>(PANELS[wanted].trigger)?.click();
        this.performing = false;
    }

    /** Puts made-up state on screen. Doing it again changes nothing, so a step can be shown twice */
    private async rehearse(practice: GuidePractice): Promise<void> {
        this.hasPractised = true;
        if (practice === 'same-title') setElement<HTMLElement>('.saveActions', el => el.dataset.separate = 'primary');
        if (practice === 'marker') this.host.showPracticeMarker();
        if (practice === 'marker-form') {
            setElement<HTMLInputElement>('#bookmarkLabelInput', el => el.value = 'Reread');
            setElement<HTMLInputElement>('#bookmarkChapterInput', el => el.value = '3');
            setElement<HTMLElement>('#bookmarkColorInput', el => el.style.backgroundColor = '#c98bdb');
        }
        if (practice === 'feed') await this.host.showPracticeFeed();
        if (practice === 'feed-found') setElement<HTMLButtonElement>('#subscribeBtn', el => el.disabled = false);
    }

    /** Only the guide's own buttons work; pressing the button a step asks for moves to the next one */
    private filter(event: Event): void {
        if (this.performing) return;
        const target = event.target as Element | null;
        const isOn = (selector: string) => Boolean(target?.closest?.(selector));
        if (isOn('.popupGuide-bubble')) return;

        const key = event.type === 'keydown' ? (event as KeyboardEvent).key : null;
        if (key === 'Tab') return;
        // the browser closes the popup on Escape, which pauses the guide
        if (key === 'Escape') return event.stopPropagation();

        const press = this.pressable();
        if (press && isOn(press)) {
            if (event.type !== 'click' && (key === null || key === 'Enter' || key === ' ')) return;
            if (event.type === 'click') void this.next();
        }
        event.preventDefault();
        event.stopPropagation();
    }

    /** The button the step on screen waits for; null when it has none, or it cannot be pressed right now */
    private pressable(): string | null {
        const press = this.current?.press;
        if (!press || !PopupGuide.holeFor(press)) return null;
        return getElement<HTMLButtonElement>(press)?.disabled ? null : press;
    }

    private get current(): GuideStep | undefined {
        return this.step === null ? undefined : GUIDE_STEPS[this.step];
    }

    /** The bubble's words and buttons */
    private write(bubble: GuideBubble): void {
        setElement('#popupGuide-title', el => el.textContent = bubble.title);
        setElement('#popupGuide-text', el => el.textContent = bubble.text);
        setElement('#popupGuide-count', el => el.textContent = bubble.count);
        setElement<HTMLElement>('#popupGuide-back', el => el.hidden = !bubble.hasBack);
        setElement('#popupGuide-skip', el => el.textContent = bubble.skip);
        setElement('#popupGuide-next', el => el.textContent = bubble.next);
    }

    private async place(): Promise<void> {
        await PopupGuide.painted();
        // a marker window opened after the guide would lie on top of it
        const root = getElement<HTMLElement>('#popupGuide');
        root?.hidePopover();
        root?.showPopover();
        const press = this.pressable();
        setElement<HTMLElement>('#popupGuide-next', el => el.hidden = press !== null);
        this.draw();
        getElement<HTMLElement>(press ?? '#popupGuide-next')?.focus();
    }

    /** Cuts the holes around what the step is about, and puts the bubble next to them */
    private draw(): void {
        const view = { width: window.innerWidth, height: window.innerHeight };
        const step = this.current;
        const holes = (step?.targets ?? [])
            .map(target => PopupGuide.holeFor(target))
            .filter(hole => hole !== null);
        setElement<SVGPathElement>('.popupGuide-shade path', el => el.setAttribute('d', GuideLayout.maskPath(view, holes)));

        const bubble = getElement<HTMLElement>('.popupGuide-bubble');
        if (!bubble) return;
        const size = { width: bubble.offsetWidth, height: bubble.offsetHeight };
        const beside = (step?.anchor ? PopupGuide.holeFor(step.anchor) : null) ?? GuideLayout.around(holes);
        const { top, left } = GuideLayout.placeBubble(beside, size, view, step?.side);
        bubble.style.top = `${top}px`;
        bubble.style.left = `${left}px`;
    }

    /** The hole that shows a part, or null when the part is not on screen ( a hidden one has no size ) */
    private static holeFor(selector: string): GuideRect | null {
        const rect = getElement(selector)?.getBoundingClientRect();
        if (!rect || rect.width <= 0 || rect.height <= 0) return null;
        return {
            top: Math.round(rect.top) - PADDING,
            left: Math.round(rect.left) - PADDING,
            width: Math.round(rect.width) + PADDING * 2,
            height: Math.round(rect.height) + PADDING * 2,
        };
    }

    /** Resolves once a change of view has been laid out */
    private static painted(): Promise<void> {
        if (typeof requestAnimationFrame !== 'function') return Promise.resolve();
        return new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())));
    }
}

export class GuideLayout {
    /** An SVG path over the whole view with a hole for every rectangle ( fill-rule evenodd ) */
    static maskPath(view: GuideSize, holes: GuideRect[]): string {
        const cuts = GuideLayout.joinOverlapping(holes)
            .map(({ top, left, width, height }) => `M${left} ${top}h${width}v${height}h-${width}Z`);
        const shade = `M-${BLEED} -${BLEED}H${view.width + BLEED}V${view.height + BLEED}H-${BLEED}Z`;
        return shade + cuts.join('');
    }

    /** The smallest rectangle around them all, or null when there are none */
    static around(rects: GuideRect[]): GuideRect | null {
        if (rects.length === 0) return null;
        const top = Math.min(...rects.map(rect => rect.top));
        const left = Math.min(...rects.map(rect => rect.left));
        return {
            top,
            left,
            width: Math.max(...rects.map(rect => rect.left + rect.width)) - left,
            height: Math.max(...rects.map(rect => rect.top + rect.height)) - top,
        };
    }

    /** On the preferred side of what it points at, else on one with room, else at the edge farthest from it */
    static placeBubble(around: GuideRect | null, bubble: GuideSize, view: GuideSize, preferred?: GuideSide): { top: number; left: number } {
        const within = (value: number, size: number, limit: number) => Math.max(EDGE, Math.min(value, limit - size - EDGE));
        const middle = {
            top: within((view.height - bubble.height) / 2, bubble.height, view.height),
            left: within((view.width - bubble.width) / 2, bubble.width, view.width),
        };
        if (!around) return middle;

        const centred = within(around.left + (around.width - bubble.width) / 2, bubble.width, view.width);
        const level = within(around.top, bubble.height, view.height);
        const below = around.top + around.height + GAP;
        const above = around.top - GAP - bubble.height;
        const right = around.left + around.width + GAP;
        const left = around.left - GAP - bubble.width;
        const spots: Record<GuideSide, { top: number; left: number; fits: boolean }> = {
            below: { top: below, left: centred, fits: below + bubble.height <= view.height - EDGE },
            above: { top: above, left: centred, fits: above >= EDGE },
            right: { top: level, left: right, fits: right + bubble.width <= view.width - EDGE },
            left: { top: level, left, fits: left >= EDGE },
        };
        const order: GuideSide[] = ['below', 'above', 'right', 'left'];
        const side = (preferred ? [preferred, ...order] : order).find(candidate => spots[candidate].fits);
        if (side) return { top: spots[side].top, left: spots[side].left };
        const inUpperHalf = around.top + around.height / 2 < view.height / 2;
        const farEdge = inUpperHalf ? view.height - bubble.height - EDGE : EDGE;
        return { top: within(farEdge, bubble.height, view.height), left: middle.left };
    }

    private static joinOverlapping(rects: GuideRect[]): GuideRect[] {
        const joined: GuideRect[] = [];
        for (let rect of rects) {
            let index = joined.findIndex(other => GuideLayout.overlap(rect, other));
            while (index !== -1) {
                rect = GuideLayout.around([rect, ...joined.splice(index, 1)])!;
                index = joined.findIndex(other => GuideLayout.overlap(rect, other));
            }
            joined.push(rect);
        }
        return joined;
    }

    private static overlap(a: GuideRect, b: GuideRect): boolean {
        return a.left < b.left + b.width && b.left < a.left + a.width
            && a.top < b.top + b.height && b.top < a.top + a.height;
    }
}
