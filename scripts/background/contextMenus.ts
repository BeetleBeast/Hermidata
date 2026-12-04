import { debugLog } from "../shared/utils/Log";
import { logConsoleError } from "../shared/utils/ErrorMessage";
import { ext } from "../shared/utils/BrowserCompat";
import type { Settings } from "../shared/types/index";
import { getCurrentDate } from "./feeds";
import { handleSaveNovel } from "./rssCache";
import { getTitleAndChapterFromUrl } from "../shared/utils/StringOutput";
import { HermidataModel } from "../shared/utils/HermidataSelector";
import { getSettings } from "../shared/db/Storage";
import { ready, whenReady } from "./ready";

export function initContextMenus() {
    ext.contextMenus.onClicked.addListener(whenReady((info) => {
        if (info.menuItemId === "Hermidata") {
            getSettings().then(settings => {
                if (settings.ExtensionBehaviour.AllowContextMenu) createContextMenu(info, settings);
            }).catch(err => logConsoleError('[Background - Context Menu] Failed to load settings:', err));
        }
    }));
    // the menu follows the setting: at every start ( after migrations ) and whenever the settings are saved or synced
    ext.storage.onChanged.addListener(changes => { if ('Settings' in changes) void refreshContextMenu(); });
    void ready.then(refreshContextMenu, () => {});
}

let menuUpdate: Promise<void> = Promise.resolve();

/** Queued, so two quick setting changes cannot interleave their removeAll and create ( a duplicate id error ) */
function refreshContextMenu(): Promise<void> {
    menuUpdate = menuUpdate.then(applyContextMenuSetting)
        .catch(err => logConsoleError('[Background - Context Menu] Failed to update the menu:', err));
    return menuUpdate;
}

async function applyContextMenuSetting(): Promise<void> {
    const settings = await getSettings();
    await ext.contextMenus.removeAll();
    if (!settings.ExtensionBehaviour.AllowContextMenu) return;
    ext.contextMenus.create({ id: "Hermidata", title: "Save to Hermidata", contexts: ["link"] });
}

function createContextMenu(info: chrome.contextMenus.OnClickData, Settings: Settings) {
    // Send tab info to your saving logic
    
    if (!info.linkUrl) return
    fetch(info.linkUrl, { method: "HEAD" })
    .then(response => {
        const finalUrl = response.url;
        let { title, chapter } = getTitleAndChapterFromUrl(finalUrl);
        let url = finalUrl;
        let date = getCurrentDate(); // yyyy-mm-dd
        let type = Settings.DefaultBookmarkSettings.DefaultChoiceText_Menu.novelType;
        let status = Settings.DefaultBookmarkSettings.DefaultChoiceText_Menu.novelStatus;
        let readStatus = Settings.DefaultBookmarkSettings.DefaultChoiceText_Menu.readStatus;
        let tags = Settings.DefaultBookmarkSettings.DefaultChoiceText_Menu.tags;
        let notes = Settings.DefaultBookmarkSettings.DefaultChoiceText_Menu.notes;

        const spreadSheetTarget =  Settings.ExtensionBehaviour.SaveTarget.GoogleSpreadsheet;
        const bookmarkTarget = Settings.ExtensionBehaviour.SaveTarget.BrowserBookmark;

        const Hermidata = new HermidataModel(HermidataModel.from(type, readStatus, status));
            // set the values from the tab
        Hermidata.SetFromTab({ currentChapter: chapter, pageTitle: title ?? "", url: url });
        Hermidata.SetDefaultContextMenuValues(date, tags, notes);
        // the read status is the context menu default: on its own it must not overwrite the saved one
        handleSaveNovel(Hermidata, { allowedSendSHeet: spreadSheetTarget, allowedSendBookmark: bookmarkTarget, statusIsDefault: true }, response => {
            if (response === true) debugLog("[Background - Context Menu]: Saved");
            else logConsoleError("[Background - Context Menu] Save failed:", response);
        });
    })
    .catch(err => logConsoleError("Failed to resolve redirect:", err));
}