// IndexedDB has no change event, so every write says which store it changed. Extension pages and the background
// share one origin, so a BroadcastChannel reaches all of them. A channel never hears its own messages, so with one
// channel per context nobody is told about what it wrote itself. A page's writes through `dbAccess` run in the
// background though, so the page does hear about those: a refresh must never write in answer to what it shows.

import { logConsoleError } from "../utils/ErrorMessage";

export type ChangedStore = 'hermidata' | 'feeds' | 'images' | 'settings';

export type ChangeListenerOptions = {
    stores: readonly ChangedStore[];
    /** True while a refresh would get in the user's way: it is then held back until this turns false */
    isBusy?: () => boolean;
    /** How long to wait after a write for more to follow, so a burst of them is one refresh */
    delayMs?: number;
}

const CHANNEL_NAME = 'hermidata-changes';
const DEFAULT_DELAY_MS = 500;

let sharedChannel: BroadcastChannel | null = null;

function channel(): BroadcastChannel | null {
    if (sharedChannel || typeof BroadcastChannel === 'undefined') return sharedChannel;
    sharedChannel = new BroadcastChannel(CHANNEL_NAME);
    // node only ( tests, benches ): an open channel must not keep the process running
    (sharedChannel as { unref?: () => void }).unref?.();
    return sharedChannel;
}

/** Call after a write was stored */
export function announceChange(store: ChangedStore): void {
    channel()?.postMessage(store);
}

/** The user is in a dialog, prompt or popover: redrawing the page would pull it out from under them */
export function hasOpenOverlay(): boolean {
    return document.documentElement.classList.contains('prompt-open') // customConfirm / customPrompt
        || document.querySelector('dialog[open], :popover-open') !== null;
}

/**
 * Calls `refresh` after another page or the background wrote to one of `stores`, with the ones that changed.
 * Returns the unsubscribe.
 */
export function onDataChanged(refresh: (changed: ReadonlySet<ChangedStore>) => unknown, { stores, isBusy, delayMs = DEFAULT_DELAY_MS }: ChangeListenerOptions): () => void {
    const source = channel();
    if (!source) return () => {};

    let timer: ReturnType<typeof setTimeout> | undefined;
    let running = false;
    let stopped = false;
    let changed = new Set<ChangedStore>();

    const schedule = () => {
        clearTimeout(timer);
        timer = setTimeout(run, delayMs);
    };
    const run = async () => {
        // one refresh at a time: a write that came in during one gets its own afterwards
        if (running || isPageBusy()) return schedule();
        running = true;
        const stored = changed;
        changed = new Set();
        try {
            await refresh(stored);
        } catch (error) {
            logConsoleError('[Changes] refreshing after a change failed:', error);
        } finally {
            running = false;
        }
    };
    // a failing check must not hold the refresh back for good
    const isPageBusy = (): boolean => {
        try {
            return isBusy?.() ?? false;
        } catch (error) {
            logConsoleError('[Changes] checking whether the page is busy failed:', error);
            return false;
        }
    };
    const onMessage = (event: Event) => {
        const store = (event as MessageEvent<ChangedStore>).data;
        if (stopped || !stores.includes(store)) return;
        changed.add(store);
        schedule();
    };

    source.addEventListener('message', onMessage);
    return () => {
        stopped = true;
        clearTimeout(timer);
        source.removeEventListener('message', onMessage);
    };
}
