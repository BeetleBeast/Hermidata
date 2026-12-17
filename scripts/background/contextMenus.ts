import { ErrorMessage, logConsoleError, Message, WarningMessage, type MessageOptions } from "../shared/utils/ErrorMessage";
import { ext } from "../shared/utils/BrowserCompat";
import type { LinkPageProblem, LinkSave } from "../shared/types/index";
import { saveNovelDirect } from "./rssCache";
import { AmbiguousItemError, LinkPageError, PartialSaveError, UnsureMatchError } from "../shared/utils/dedicatedErrors";
import { HermidataService } from "../popup/in/service";
import { getSettings } from "../shared/db/Storage";
import { readLinkPage } from "./linkPage";
import { ready, whenReady } from "./ready";

export function initContextMenus() {
    ext.contextMenus.onClicked.addListener(whenReady(async (info) => {
        if (info.menuItemId === "Hermidata" && info.linkUrl) await saveLink(info.linkUrl);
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
    ext.contextMenus.create({ id: "Hermidata", title: "Save to Hermidata", contexts: ["link"], targetUrlPatterns: ["*://*/*"] });
}

let lastSave: Promise<unknown> = Promise.resolve();

/** One save after the other, so two links of one new series cannot both add it. The pages are fetched at the same time */
function inTurn<T>(save: () => Promise<T>): Promise<T> {
    const result = lastSave.then(save);
    lastSave = result.catch(() => {});
    return result;
}

async function saveLink(link: string): Promise<void> {
    try {
        const settings = await getSettings();
        if (!settings.ExtensionBehaviour.AllowContextMenu) return;

        const page = await readLinkPage(link);
        const service = new HermidataService(settings, saveNovelDirect, { confirm: async () => false });
        notifySaved(await inTurn(() => service.saveLink(page)));
    } catch (error) {
        notifyNotSaved(error);
    }
}

const TOAST: Partial<MessageOptions> = { notificationTarget: 'toast', locationSender: 'background' };

function notifySaved({ hermidata, outcome }: LinkSave): void {
    const chapter = hermidata.GetChapter();
    const atChapter = chapter > 0 ? ` at chapter ${chapter}` : '';
    const messages: Record<LinkSave['outcome'], string> = {
        added: `Added "${hermidata.title}"${atChapter}.`,
        updated: `Saved "${hermidata.title}"${atChapter}.`,
        unchanged: `"${hermidata.title}" is already saved${atChapter}, so nothing was changed.`,
    };
    new Message(messages[outcome], undefined, TOAST).sendMessage();
}

const PAGE_PROBLEMS: Record<LinkPageProblem, string> = {
    'unavailable': 'The linked page could not be loaded, so nothing was saved.',
    'redirected': 'The link leads to a login or home page, so nothing was saved.',
    'not-a-page': 'This link is not a web page, so nothing was saved.',
    'no-title': 'The linked page does not say which title it is, so nothing was saved.',
};

function notifyNotSaved(error: unknown): void {
    const warn = (message: string) => new WarningMessage(message, undefined, TOAST).sendMessage();

    if (error instanceof LinkPageError) return warn(`${PAGE_PROBLEMS[error.problem]} Open it and save it from the popup.`);
    if (error instanceof AmbiguousItemError) return warn(`${error.candidateCount} saved items match this link, so nothing was saved. Open it and choose one in the popup.`);
    if (error instanceof UnsureMatchError) return warn(`Not sure this link is "${error.title}": you haven't saved it from this site yet, so nothing was saved. Open it and save it from the popup once.`);
    if (error instanceof PartialSaveError) return warn(`Saved the progress, but: ${error.failedTargets.join(' ')}`);
    new ErrorMessage('Something went wrong while saving the link. Please try again.', undefined, { ...TOAST, details: [error] }).sendMessage();
}
