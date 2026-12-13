// "Show the guide again" in Settings: the popup offers the guide the next time it opens

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const local = vi.hoisted(() => ({ data: {} as Record<string, unknown> }));

vi.mock('../../scripts/shared/utils/BrowserCompat', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/utils/BrowserCompat')>(),
    ext: { storage: { local: { set: async (items: Record<string, unknown>) => { Object.assign(local.data, items); } } } },
}));

import { ExtensionBehavior } from '../../scripts/settings/build/ExtensionBehavior';

class FakeElement {
    style = { color: '' };
    textContent = '';
    click: (() => void) | undefined;
    addEventListener(type: string, listener: () => void) { if (type === 'click') this.click = listener; }
    querySelectorAll() { return []; }
}

let elements: Record<string, FakeElement>;
const element = (selector: string) => elements[selector] ??= new FakeElement();

beforeEach(() => {
    vi.useFakeTimers();
    elements = {};
    local.data = {};
    vi.stubGlobal('document', Object.assign(new EventTarget(), { querySelector: element, querySelectorAll: () => [] }));
    vi.stubGlobal('window', new EventTarget());
    vi.stubGlobal('HTMLElement', FakeElement);
});
afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

describe('the button that shows the popup guide again', () => {
    it('has the popup ask about the guide again and says so', async () => {
        const section = new ExtensionBehavior();
        Reflect.get(section, 'bindEvents').call(section);

        element('#showPopupGuide').click!();
        await vi.advanceTimersByTimeAsync(0);

        expect(local.data).toEqual({ popupGuide: { step: null } });
        expect(element('#popupGuideStatus').textContent).toBe('The popup offers the guide the next time you open it.');
    });
});
