// Folder Mapping only applies to browser bookmarks: it is closed while that save target is off.

import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { defaultSettings } from '../../scripts/shared/constants';

const store = vi.hoisted(() => ({ settings: undefined as unknown }));

vi.mock('../../scripts/shared/db/Storage', async (importOriginal) => ({
    ...await importOriginal<typeof import('../../scripts/shared/db/Storage')>(),
    dbAccess: class {
        getSettings = async () => structuredClone(store.settings);
        setSettings = async (settings: unknown) => { store.settings = structuredClone(settings); };
    },
}));

import { BuildController } from '../../scripts/settings/controller';
import { ExtensionBehavior } from '../../scripts/settings/build/ExtensionBehavior';

let navButton: { disabled: boolean; addEventListener: () => void };
let reason: { hidden: boolean };

beforeEach(() => {
    store.settings = structuredClone(defaultSettings);
    navButton = { disabled: false, addEventListener: () => {} };
    reason = { hidden: true };
    const elements: Record<string, unknown> = { '#openFolderMapping': navButton, '#folderMappingUnavailable': reason };
    vi.stubGlobal('document', Object.assign(new EventTarget(), {
        querySelector: (selector: string) => elements[selector] ?? null,
        querySelectorAll: () => [],
    }));
});

async function toggleBookmarkTarget(behaviour: ExtensionBehavior, checked: boolean) {
    await Reflect.get(behaviour, 'SaveTarget').call(behaviour, { target: { checked, value: 'Bookmark' } });
}

describe('the Folder Mapping section', () => {
    it('closes and opens with the Browser bookmark toggle', async () => {
        const controller = new BuildController();
        Reflect.get(controller, 'bindEvents').call(controller);
        const behaviour = new ExtensionBehavior();

        await toggleBookmarkTarget(behaviour, false);
        expect(navButton.disabled).toBe(true);
        expect(reason.hidden).toBe(false);

        await toggleBookmarkTarget(behaviour, true);
        expect(navButton.disabled).toBe(false);
        expect(reason.hidden).toBe(true);
    });

    it('starts closed when the saved settings have the toggle off', () => {
        const controller = new BuildController();
        Reflect.get(controller, 'bindEvents').call(controller);
        const behaviour = new ExtensionBehavior();
        const settings = structuredClone(defaultSettings);
        settings.ExtensionBehaviour.SaveTarget.BrowserBookmark = false;

        Reflect.get(behaviour, 'setValueOptionSaveTarget').call(behaviour, settings);

        expect(navButton.disabled).toBe(true);
        expect(reason.hidden).toBe(false);
    });

    it('says next to the navigation button why it is closed', () => {
        const html = readFileSync(new URL('../../pages/settings.html', import.meta.url), 'utf8');
        expect(html).toMatch(/id="openFolderMapping"[^>]*aria-describedby="folderMappingUnavailable"/);
        expect(html).toMatch(/id="folderMappingUnavailable"[^>]*hidden>[^<]*Browser bookmark/);
    });
});
