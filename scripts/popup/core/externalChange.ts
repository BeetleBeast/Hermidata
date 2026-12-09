import type { Hermidata } from "../../shared/types";

type Plain = Record<string, unknown>;

const isPlain = (value: unknown): value is Plain => typeof value === 'object' && value !== null && !Array.isArray(value);

/** Same stored value; key order does not matter */
export function isSameValue(a: unknown, b: unknown): boolean {
    if (a === b) return true;
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((value, i) => isSameValue(value, b[i]));
    if (!isPlain(a) || !isPlain(b)) return false;
    return [...new Set([...Object.keys(a), ...Object.keys(b)])].every(key => isSameValue(a[key], b[key]));
}

/** Three-way merge: what `mine` left as `base` had it follows `theirs`, what it changed stays */
function merge(mine: unknown, base: unknown, theirs: unknown): unknown {
    if (isSameValue(mine, base)) return theirs;
    if (!isPlain(mine) || !isPlain(base) || !isPlain(theirs)) return mine;

    const keys = new Set([...Object.keys(mine), ...Object.keys(theirs)]);
    return Object.fromEntries([...keys]
        .map(key => [key, merge(mine[key], base[key], theirs[key])] as const)
        .filter(([, value]) => value !== undefined));
}

/**
 * Brings the popup's working copy up to date with a change saved elsewhere.
 * `base` is the saved item the copy was made from, `fresh` the saved item as it is now.
 * The chapter and address of the marker in use always stay: they belong to the open tab.
 */
export function mergeExternalChange(working: Hermidata, base: Hermidata, fresh: Hermidata): Hermidata {
    const merged = structuredClone(merge(working, base, fresh)) as Hermidata;

    const used = working.chapter.bookmarkInUse;
    const mine = working.chapter.bookmarks[used];
    if (mine) {
        const kept = merged.chapter.bookmarks[used] ?? structuredClone(mine); // removed elsewhere: still the one open here
        merged.chapter.bookmarks[used] = { ...kept, current: mine.current, url: mine.url };
        merged.chapter.bookmarkInUse = used;
    }
    return merged;
}

/** Offers these options, keeping the picked one: also when they no longer list it, so a save does not change the item */
export function showOptions(select: HTMLSelectElement, options: readonly string[]): void {
    const picked = select.value;
    const wanted = !picked || options.includes(picked) ? [...options] : [...options, picked];
    if (isSameValue(Array.from(select.options, option => option.value), wanted)) return;

    select.replaceChildren(...wanted.map(value => {
        const option = document.createElement('option');
        option.value = value;
        option.textContent = value;
        return option;
    }));
    select.value = picked || wanted[0];
}
