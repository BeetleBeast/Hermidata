import { cullRawFeeds } from "../rss/load";
import type { Hermidata } from "../shared/types";
import { ext } from "../shared/utils/BrowserCompat";
import { ConsoleMessage, logConsoleError } from "../shared/utils/ErrorMessage";

const CULL_DELAY_MS = 5_000;               // let the UI settle first
const CULL_COOLDOWN_MS = 60 * 60 * 1000;   // at most once per hour
const BUSY_RETRY_MS = 30_000;              // retry delay if a sync is running
const MAX_BUSY_RETRIES = 5;
/** In storage.local, not memory: the service worker restarts on every alarm, and each start schedules a cull */
const LAST_CULL_KEY = "lastFeedCullAt";

let isCulling = false;
let delayTimer: ReturnType<typeof setTimeout> | undefined;

/**
 * Schedule a background cull of raw feeds. Safe to call as often as you like
 * (e.g. after every sync): repeated calls are debounced and rate limited.
 *
 * @param getAllHermidata  reads the *current* Hermidata when the cull runs
 * @param isBusy           return true while a sync/fetch is running
 */
export function scheduleCull(getAllHermidata: () => Promise<Record<string, Hermidata>>, isBusy: () => boolean = () => false) {
    schedule(getAllHermidata, isBusy, CULL_DELAY_MS, 0);
}

function schedule(getAllHermidata: () => Promise<Record<string, Hermidata>>, isBusy: () => boolean, delayMs: number, busyRetries: number) {
    // debounce: replace any pending schedule
    clearTimeout(delayTimer);
    delayTimer = setTimeout(() => {
        delayTimer = undefined;
        runCull(getAllHermidata, isBusy, busyRetries).catch(err => logConsoleError("[Hermidata] feed cull failed", err));
    }, delayMs);
}

async function runCull(getAllHermidata: () => Promise<Record<string, Hermidata>>, isBusy: () => boolean, busyRetries: number): Promise<void> {
    if (isCulling) return;
    isCulling = true;
    try {
        if (!await isCooledDown()) return;
        // a sync is running: back off and try again later
        if (isBusy()) {
            if (busyRetries < MAX_BUSY_RETRIES) schedule(getAllHermidata, isBusy, BUSY_RETRY_MS, busyRetries + 1);
            return;
        }
        await cull(getAllHermidata);
    } finally {
        isCulling = false;
    }
}

async function isCooledDown(): Promise<boolean> {
    const stored = await ext.storage.local.get(LAST_CULL_KEY);
    return Date.now() - (Number(stored[LAST_CULL_KEY]) || 0) >= CULL_COOLDOWN_MS;
}

async function cull(getAllHermidata: () => Promise<Record<string, Hermidata>>): Promise<void> {
    try {
        // a failed read throws here and culls nothing: with no items every feed would look unused
        await cullRawFeeds(await getAllHermidata());
    } catch (err) {
        // never let housekeeping errors reach the user
        new ConsoleMessage("cullRawFeeds failed", undefined, {
            details: err instanceof Error ? [err.message] : [err]
        }).sendMessage();
    }
    // set even on failure so a broken cull can't retry in a loop
    await ext.storage.local.set({ [LAST_CULL_KEY]: Date.now() });
}
