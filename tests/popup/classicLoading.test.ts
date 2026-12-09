import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { revealClassic, setClassicLoading } from '../../scripts/popup/frontend/classicLoading';

/** The popup tests run in node: just enough of an element for the loading state */
function fakeElement() {
    const attributes = new Map<string, string>();
    return {
        attributes,
        dataset: {} as Record<string, string>,
        setAttribute: (name: string, value: string) => void attributes.set(name, value),
        toggleAttribute: (name: string, force: boolean) => void (force ? attributes.set(name, '') : attributes.delete(name)),
    };
}

const main = fakeElement();
const fields = [fakeElement(), fakeElement(), fakeElement()];

beforeEach(() => {
    vi.stubGlobal('document', {
        querySelector: (selector: string) => selector === '.HDClassic .main' ? main : null,
        querySelectorAll: (selector: string) => selector === '.HDClassic .autoInput' ? fields : [],
    });
});

afterEach(() => {
    vi.unstubAllGlobals();
    for (const element of [main, ...fields]) {
        element.attributes.clear();
        element.dataset = {};
    }
});

describe('setClassicLoading', () => {
    it('marks the form busy and every field as loading and unusable', () => {
        setClassicLoading(true);

        expect(main.attributes.get('aria-busy')).toBe('true');
        for (const field of fields) {
            expect(field.dataset.loading).toBe('true');
            expect(field.attributes.has('inert')).toBe(true);
        }
    });

    it('clears all of it again, so the form is usable after a load or a failed load', () => {
        setClassicLoading(true);
        setClassicLoading(false);

        expect(main.attributes.get('aria-busy')).toBe('false');
        for (const field of fields) {
            expect(field.dataset.loading).toBe('false');
            expect(field.attributes.has('inert')).toBe(false);
        }
    });

    it('does nothing when the classic form is not on the page', () => {
        vi.stubGlobal('document', { querySelector: () => null, querySelectorAll: () => [] });

        expect(() => setClassicLoading(true)).not.toThrow();
    });
});

/** A document with view transitions: the update only runs once the test lets the browser take its snapshot */
function stubViewTransitions() {
    const classes = new Set<string>();
    let takeSnapshot!: () => void;
    let endAnimation!: () => void;
    const snapshot = new Promise<void>(resolve => takeSnapshot = resolve);
    const animation = new Promise<void>(resolve => endAnimation = resolve);
    vi.stubGlobal('document', {
        ...document,
        documentElement: { classList: { add: (name: string) => void classes.add(name), remove: (name: string) => void classes.delete(name) } },
        startViewTransition: (update: () => void) => {
            const updateCallbackDone = snapshot.then(update);
            return { updateCallbackDone, ready: updateCallbackDone, finished: updateCallbackDone.then(() => animation) };
        },
    });
    return { classes, takeSnapshot, endAnimation };
}

describe('revealClassic', () => {
    it('fills the form and ends loading inside one view transition, so the bars dissolve into the values', async () => {
        const { classes, takeSnapshot, endAnimation } = stubViewTransitions();
        const fill = vi.fn();
        setClassicLoading(true);

        const revealed = revealClassic(fill);

        // the old snapshot is not taken yet: the bars must still be there
        expect(fill).not.toHaveBeenCalled();
        expect(main.attributes.get('aria-busy')).toBe('true');
        expect(classes.has('classic-revealing')).toBe(true);

        takeSnapshot();
        await revealed;

        expect(fill).toHaveBeenCalledOnce();
        expect(main.attributes.get('aria-busy')).toBe('false');

        endAnimation();
        await vi.waitFor(() => expect(classes.has('classic-revealing')).toBe(false));
    });

    it('passes on a failure to fill the form and leaves no transition class behind', async () => {
        const { classes, takeSnapshot } = stubViewTransitions();

        const revealed = revealClassic(() => { throw new Error('broken item'); });
        takeSnapshot();

        await expect(revealed).rejects.toThrow('broken item');
        await vi.waitFor(() => expect(classes.has('classic-revealing')).toBe(false));
    });

    it('fills the form at once in a browser without view transitions', async () => {
        const fill = vi.fn();
        setClassicLoading(true);

        await revealClassic(fill);

        expect(fill).toHaveBeenCalledOnce();
        expect(main.attributes.get('aria-busy')).toBe('false');
    });
});
