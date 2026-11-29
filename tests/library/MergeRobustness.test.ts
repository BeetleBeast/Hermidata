import { afterEach, describe, expect, it, vi } from 'vitest';

const migration = vi.hoisted(() => ({ merge: vi.fn() }));
vi.mock('../../scripts/shared/migration/Hermidata', () => ({
    HermidataMigration: { mergeTwoHermidataWithConfiguration: migration.merge, mergeHermidata: vi.fn() },
}));
vi.mock('../../scripts/shared/utils/ErrorMessage', () => ({ logConsoleError: vi.fn() }));

import { HermidataMerge } from '../../scripts/library/build/merge';
import type { Hermidata } from '../../scripts/shared/types';

type MergeInternals = {
    records: Record<'A' | 'B', Hermidata> | null;
    keep: 'A' | 'B';
    conflicts: unknown[];
    dialogConfirm: { disabled: boolean; textContent: string };
    dialogError: { hidden: boolean; textContent: string };
    syncKeepState: () => void;
    confirmMerge: () => Promise<void>;
    selectedItems: unknown[];
};

/** A merge dialog with two records open, without building the library page */
function openDialog(): MergeInternals {
    const merge = Object.create(HermidataMerge.prototype) as MergeInternals;
    return Object.assign(merge, {
        records: { A: { id: 'a', title: 'A' } as Hermidata, B: { id: 'b', title: 'B' } as Hermidata },
        keep: 'A',
        conflicts: [],
        dialogConfirm: { disabled: false, textContent: 'Merge' },
        dialogError: { hidden: true, textContent: '' },
        syncKeepState() { this.dialogConfirm.textContent = 'Merge'; },
    });
}

afterEach(() => vi.unstubAllGlobals());

describe('HermidataMerge.confirmMerge', () => {
    it('shows the error and frees the button when the merge throws', async () => {
        migration.merge.mockRejectedValueOnce(new Error('IndexedDB closed'));
        const merge = openDialog();

        await merge.confirmMerge();

        expect(merge.dialogConfirm).toEqual({ disabled: false, textContent: 'Merge' });
        expect(merge.dialogError.hidden).toBe(false);
        expect(merge.dialogError.textContent).toMatch(/Merging failed/);
    });
});

describe('HermidataMerge selection', () => {
    it('only counts the ticked entries the filters show', () => {
        const shown = { style: { display: '' } };
        const hidden = { style: { display: 'none' } };
        vi.stubGlobal('document', { querySelectorAll: () => [shown, hidden, shown] });

        expect(openDialog().selectedItems).toEqual([shown, shown]);
    });
});
