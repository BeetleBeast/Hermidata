import type { PickedElementData, RuntimeMessage } from "../content/picker";
import { saveHermidata } from "../shared/db/Storage";
import type { Hermidata, PickResultResponse } from "../shared/types";
import { HermidataModel } from "../shared/utils/HermidataSelector";
import { getMultipleTitles, TrimTitle } from "../shared/utils/StringOutput";



const pendingPicks = new Map<number, (result: PickedElementData | null) => void>();

chrome.runtime.onMessage.addListener((msg: RuntimeMessage, sender, sendResponse) => {
    const tabId = sender.tab?.id;
    if (tabId === undefined || (msg.action !== "elementPicked" && msg.action !== "pickingCancelled")) return;

    const settled = settlePick(tabId, msg.action === "elementPicked" ? msg.data : null);
    // nothing waits for it when the worker was stopped during the pick: the page asks the user to pick again
    sendResponse({ status: settled ? "ok" : "expired" } satisfies PickResultResponse);
});

/** Ends the pick waiting in this tab with its result; false when no pick waits there */
export function settlePick(tabId: number, result: PickedElementData | null): boolean {
    const resolve = pendingPicks.get(tabId);
    if (!resolve) return false;
    pendingPicks.delete(tabId);
    resolve(result);
    return true;
}

/** Waits for the pick in this tab; a pick still waiting there ends as cancelled */
export function waitForPick(tabId: number): Promise<PickedElementData | null> {
    settlePick(tabId, null);
    return new Promise<PickedElementData | null>((resolve) => pendingPicks.set(tabId, resolve));
}


class ElementPicker {

    public async init(entry: HermidataModel, tabId: number) {

        if (!entry) return;

        // start picking
        const picked = await this.getPickerElement(tabId);
        if (!picked) {
            console.log('picker cancelled');
            return;
        }
        // get all new alt. titles
        const newTitle = getMultipleTitles(picked);
        if (!newTitle) return;
        
        // normalize titles
        entry = this.normalizeTitles(newTitle, entry);

        // Save to storage
        await saveHermidata(entry.id, entry.toJSON());
    }

    private normalizeTitles(newTitle: string[], entry: HermidataModel) {
        // Normalize and deduplicate
        for (let i = 0; i < newTitle.length; i++) {
            const trimmed = TrimTitle.trimTitle(newTitle[i], entry.GetUrl()).title;
            entry.meta.altTitles = Array.from(
                new Set([...(entry.meta.altTitles || []), trimmed])
            );
        }
        return entry;
    }

    private async getPickerElement(tabId: number): Promise<PickedElementData | null> {
        await chrome.tabs.sendMessage(tabId, { action: "startPicking" });

        return waitForPick(tabId);
    }
}


export async function handleStartPickingFlow(entry: Hermidata, tabId: number) {

    const hermidata = new HermidataModel(entry);

    const picker = new ElementPicker();

    await picker.init(hermidata, tabId);
}