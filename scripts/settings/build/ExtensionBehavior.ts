import { DEFAULT_TOMBSTONE_TTL_DAYS, defaultSettings } from "../../shared/constants";
import { resolveAutoReadingList, resolveAutoSetStatusMode, resolveRssCheckInterval, resolveTombstoneTtlDays } from "../../shared/utils/SettingsValues";
import { type AutoSetStatusMode, type KeyboardShortcutSettings, type MangaUpdatesFeedProgress, type NotificationTypes, type Settings } from "../../shared/types";
import { getElement, setElement } from "../../shared/utils/Selection";
import { PopupGuideStore } from "../../shared/db/Storage";
import { logConsoleError } from "../../shared/utils/ErrorMessage";
import {
    BROWSER_COMMAND_SHORTCUTS,
    DEFAULT_KEYBOARD_SHORTCUTS,
    formatKeyboardEventShortcut,
    getBrowserCommandShortcuts,
    isModifierKey,
    openBrowserShortcutSettings,
    shortcutsConflict,
} from "../../shared/utils/KeyboardShortcuts";
import { Build } from "../build";
import { BookmarkTitleFormat } from "./BookmarkTitleFormat";
import { ext } from "../../shared/utils/BrowserCompat";
import { applyLightMode } from "../../shared/utils/Theme";
import { customConfirm } from "../../popup/frontend/confirm";
import { BACKFILL_STATE_KEY, backfillLabel, backfillMinutes, type BackfillState } from "../../shared/lookup/backfill";
import { isMangaUpdatesFeedsEnabled, MANGAUPDATES_PROGRESS_KEY, mangaUpdatesFeedLabel } from "../../shared/lookup/mangaUpdatesFeeds";
import { isLookupEnabled } from "../../shared/lookup/altTitleLookup";

export class ExtensionBehavior extends Build {

    private readonly enableLightMode = getElement<HTMLInputElement>("#enableLightMode");
    private readonly allowContextMenu = getElement<HTMLInputElement>("#AllowContextMenu");

    private readonly enableNotification = getElement<HTMLInputElement>("#enableNotification");
    private readonly notificationBadge = getElement<HTMLInputElement>("#notificationBadge");
    private readonly notificationMessageMinimum = getElement<HTMLInputElement>("#notificationMessageMinimum");
    private readonly notificationMessageFull = getElement<HTMLInputElement>("#notificationMessageFull");

    private readonly enableKeyboardShortcuts = getElement<HTMLInputElement>("#enableKeyboardShortcuts");
    private readonly keyboardShortcutsList = getElement<HTMLDivElement>("#keyboardShortcuts");
    private readonly keyboardShortcutStatus = getElement<HTMLParagraphElement>("#keyboardShortcutStatus");
    private readonly openBrowserShortcutSettingsButton = getElement<HTMLButtonElement>("#openBrowserShortcutSettings");
    private activeShortcutCapture: {
        button: HTMLButtonElement;
        action: keyof KeyboardShortcutSettings;
        pendingKey?: string;
        timer?: ReturnType<typeof setTimeout>;
    } | undefined;
    private readonly shortcutCaptureListener = (event: KeyboardEvent) => {
        void this.CaptureKeyboardShortcut(event);
    };

    private readonly enableAutoReadingList = getElement<HTMLInputElement>("#enableAutoReadingList");
    private readonly enableAltTitleLookup = getElement<HTMLInputElement>("#enableAltTitleLookup");
    private readonly altTitleBackfill = getElement<HTMLDivElement>("#altTitleBackfill");
    private readonly altTitleBackfillProgress = getElement<HTMLProgressElement>("#altTitleBackfillProgress");
    private readonly altTitleBackfillStatus = getElement<HTMLParagraphElement>("#altTitleBackfillStatus");
    private readonly enableMangaUpdatesFeeds = getElement<HTMLInputElement>("#enableMangaUpdatesFeeds");
    private readonly mangaUpdatesFeedsProgressRow = getElement<HTMLDivElement>("#mangaUpdatesFeedsProgressRow");
    private readonly mangaUpdatesFeedsProgress = getElement<HTMLProgressElement>("#mangaUpdatesFeedsProgress");
    private readonly mangaUpdatesFeedsStatus = getElement<HTMLParagraphElement>("#mangaUpdatesFeedsStatus");
    private mangaUpdatesFeedsProgressState: MangaUpdatesFeedProgress | undefined;
    private mangaUpdatesFeedsCountdown: ReturnType<typeof setInterval> | undefined;

    private readonly bookmarkTitleFormat = new BookmarkTitleFormat();
    private readonly tombstoneTtlDays = getElement<HTMLInputElement>("#tombstoneTtlDays");
    private readonly rssCheckInterval = getElement<HTMLSelectElement>("#rssCheckInterval");

    private readonly enableAutoSubscribe = getElement<HTMLInputElement>("#enableAutoSubscribe");
    private readonly enableAutoSubscribeThreshold = getElement<HTMLInputElement>("#enableAutoSubscribeThreshold"); // radio button ( boolean )
    private readonly autoSubscribeThreshold = getElement<HTMLInputElement>("#autoSubscribeThreshold"); // input ( number )
    private readonly autoSubscribeThresholdValue = getElement<HTMLSpanElement>("#autoSubscribeThresholdValue");

    private readonly autoUpdateNovelStatusOnlyRSS = getElement<HTMLInputElement>("#autoUpdateNovelStatusOnlyRSS");
    private readonly autoUpdateNovelStatusAllValue = getElement<HTMLInputElement>("#autoUpdateNovelStatusAllValue");

    private readonly saveTarget = document.querySelectorAll<HTMLInputElement>('input[name="SaveCollection"]')
    private readonly spreadsheetTargetReminder = getElement<HTMLElement>("#spreadsheetTargetReminder");

    public async init() {
        const settings = await this.ensureSettingsUpToDate();

        // Bookmark title format
        await this.bookmarkTitleFormat.init();
        this.showValues(settings);
        await this.setBrowserShortcutLabels();
        this.setValueOptionAutoSubscribeThresholdOnly();
        void this.watchAltTitleBackfill();
        void this.watchMangaUpdatesFeedProgress();

        this.bindEvents();
    }
    public override async showStored() {
        this.showValues(await this.db.getSettings());
        await this.bookmarkTitleFormat.showStored();
    }
    /** Every toggle and value on this section, from the settings */
    private showValues(settings: Settings) {
        this.setValueOptionLightMode(settings);
        this.setValueOptionContextMenu(settings);
        this.setValueOptionNotification(settings);
        this.setValueOptionKeyboardShortcuts(settings);
        // a shortcut being recorded keeps its button
        if (!this.activeShortcutCapture) this.setValueKeyboardShortcuts(settings.ExtensionBehaviour.KeyboardShortcuts);
        this.setValueOptionAutoReadingList(settings);
        this.setValueOptionAltTitleLookup(settings);
        this.setValueOptionMangaUpdatesFeeds(settings);
        this.setValueOptionTombstoneTtl(settings);
        this.setValueOptionRssCheckInterval(settings);
        this.setValueOptionAutoSubscribe(settings);
        this.setValueOptionAutoSubscribeThreshold(settings);
        this.setValueOptionSaveTarget(settings);
        this.updateSpreadsheetReminder(settings.ExtensionBehaviour.SaveTarget.GoogleSpreadsheet, settings.AccountAndConnections.spreadsheetUrl);
        this.setValueOptionAutoUpdateNovelStatus(settings);
    }
    private bindEvents() {
        this.enableLightMode?.addEventListener("change", (e) => this.EnableLightMode(e));
        this.allowContextMenu?.addEventListener("change", (e) => this.AllowContextMenu(e));
        getElement("#showPopupGuide")?.addEventListener("click", () => void this.showPopupGuideAgain());

        this.enableNotification?.addEventListener("change", (e) => this.EnableNotification(e));

        this.notificationBadge?.addEventListener("change", (e) => this.NotificationType(e));
        this.notificationMessageMinimum?.addEventListener("change", (e) => this.NotificationType(e));
        this.notificationMessageFull?.addEventListener("change", (e) => this.NotificationType(e));

        this.enableKeyboardShortcuts?.addEventListener("change", (e) => this.EnableKeyboardShortcuts(e));
        this.openBrowserShortcutSettingsButton?.addEventListener("click", () => this.OpenBrowserShortcutSettings());
        window.addEventListener("focus", () => void this.setBrowserShortcutLabels());
        this.keyboardShortcutsList?.querySelectorAll<HTMLButtonElement>(".shortcut-recorder[data-shortcut]").forEach(button => {
            button.addEventListener("click", () => this.StartShortcutCapture(button));
        });
        this.keyboardShortcutsList?.querySelectorAll<HTMLButtonElement>("[data-shortcut-reset]").forEach(button => {
            button.addEventListener("click", () => this.ResetKeyboardShortcut(button));
        });
        
        this.enableAutoReadingList?.addEventListener("change", (e) => this.EnableAutoReadingList(e));
        this.enableAltTitleLookup?.addEventListener("change", (e) => this.EnableAltTitleLookup(e));
        this.enableMangaUpdatesFeeds?.addEventListener("change", (e) => this.EnableMangaUpdatesFeeds(e));

        this.tombstoneTtlDays?.addEventListener("change", (e) => this.TombstoneTtlDays(e));
        this.rssCheckInterval?.addEventListener("change", (e) => this.RssCheckInterval(e));

        this.enableAutoSubscribe?.addEventListener("change", (e) => this.EnableAutoSubscribe(e));
        this.enableAutoSubscribeThreshold?.addEventListener("change", (e) => this.AllowSimilarityScanning(e));
        this.autoSubscribeThreshold?.addEventListener("change", (e) => this.AutoSubscribeThreshold(e));

        this.autoUpdateNovelStatusOnlyRSS?.addEventListener("change", (e) => this.AutoUpdateNovelStatus(e, 'onlyRSS'));
        this.autoUpdateNovelStatusAllValue?.addEventListener("change", (e) => this.AutoUpdateNovelStatus(e, 'allowAll'));
        
        this.saveTarget?.forEach(el => el?.addEventListener("change", (e) => this.SaveTarget(e)));
        // the URL is edited in Account & Connection; keep the reminder in step with it
        document.addEventListener("hermidata:spreadsheet-url-changed", () => void this.refreshSpreadsheetReminder());
    }
    public async resetValues() {
        this.CancelShortcutCapture();
        // reset all values from inputs to default
        const settings = await this.db.getSettings();
        const updatedSettings: Settings = { ...settings, ExtensionBehaviour: { ...defaultSettings.ExtensionBehaviour } };
        // reset settings in IndexedDB
        await this.db.setSettings(updatedSettings);

        this.setValueOptionKeyboardShortcuts(updatedSettings);
        this.setValueKeyboardShortcuts(updatedSettings.ExtensionBehaviour.KeyboardShortcuts);
        this.setValueOptionSaveTarget(updatedSettings);
        this.setValueOptionAutoReadingList(updatedSettings);
        this.setValueOptionAltTitleLookup(updatedSettings);
        this.setValueOptionMangaUpdatesFeeds(updatedSettings);
        await this.bookmarkTitleFormat.resetValues();
        this.setValueOptionTombstoneTtl(updatedSettings);
        this.setValueOptionRssCheckInterval(updatedSettings);
        this.updateSpreadsheetReminder(updatedSettings.ExtensionBehaviour.SaveTarget.GoogleSpreadsheet, updatedSettings.AccountAndConnections.spreadsheetUrl);
        document.dispatchEvent(new CustomEvent("hermidata:spreadsheet-target-changed", { detail: updatedSettings.ExtensionBehaviour.SaveTarget.GoogleSpreadsheet }));
    }

    private setValueOptionLightMode(settings: Settings) {
        const isDarkMode = settings.ExtensionBehaviour.EnableLightMode;
        setElement<HTMLInputElement>("#enableLightMode", el => el.checked = isDarkMode);
    }
    /** The popup cannot be opened on a page from here, so it offers the guide the next time it is opened */
    private async showPopupGuideAgain() {
        try {
            await PopupGuideStore.start();
            this.temporaryStatus("The popup offers the guide the next time you open it.", "#popupGuideStatus", 5000);
        } catch (error) {
            logConsoleError('[Settings] could not restart the popup guide', error);
            this.temporaryStatus("Could not restart the guide.", "#popupGuideStatus", 5000, 'var(--danger)');
        }
    }

    private setValueOptionContextMenu(settings: Settings) {
        const AllowContextMenu = settings.ExtensionBehaviour.AllowContextMenu;
        setElement<HTMLInputElement>("#AllowContextMenu", el => el.checked = AllowContextMenu);
    }
    private updateNotificationSubMenu(enableNotification: HTMLInputElement) {
        const notificationParentIsChecked = enableNotification.checked;
        const updateBadgeState = (badge: HTMLInputElement | null) => {
            if (badge) badge.disabled = !notificationParentIsChecked;
        };
        updateBadgeState(this.notificationBadge);
        updateBadgeState(this.notificationMessageMinimum);
        updateBadgeState(this.notificationMessageFull);
    }
    private setValueOptionNotification(settings: Settings) {
        const notification = settings.ExtensionBehaviour.EnableNotification;
        switch(notification) {
            case "Badge":
                setElement<HTMLInputElement>("#notificationBadge", el => el.checked = true);
                break;
            case "MessageMinimum":
                setElement<HTMLInputElement>("#notificationMessageMinimum", el => el.checked = true);
                break;
            case "MessageFull":
                setElement<HTMLInputElement>("#notificationMessageFull", el => el.checked = true);
                break;
        }
        // disable notification type options if notifications are disabled
        const enableNotification = getElement<HTMLInputElement>('#enableNotification');
        if (!enableNotification) return;
        enableNotification.checked = notification !== "None";

        this.updateNotificationSubMenu(enableNotification);
    }
    private setValueOptionKeyboardShortcuts(settings: Settings) {
        const keyboardShortcuts = settings.ExtensionBehaviour.EnableKeyboardShortcuts;
        setElement<HTMLInputElement>("#enableKeyboardShortcuts", el => el.checked = keyboardShortcuts);
        if (this.keyboardShortcutsList) this.keyboardShortcutsList.hidden = !keyboardShortcuts;
    }
    private setValueKeyboardShortcuts(shortcuts: KeyboardShortcutSettings) {
        this.keyboardShortcutsList?.querySelectorAll<HTMLButtonElement>(".shortcut-recorder[data-shortcut]").forEach(button => {
            const action = button.dataset.shortcut as keyof KeyboardShortcutSettings | undefined;
            if (action && action in shortcuts) this.setShortcutButtonValue(button, shortcuts[action]);
        });
    }
    private async setBrowserShortcutLabels() {
        try {
            const shortcuts = await getBrowserCommandShortcuts();
            this.keyboardShortcutsList?.querySelectorAll<HTMLElement>("[data-browser-command]").forEach(label => {
                const action = label.dataset.browserCommand as keyof typeof BROWSER_COMMAND_SHORTCUTS | undefined;
                if (action && action in shortcuts) label.textContent = shortcuts[action];
            });
        } catch (error) {
            this.setShortcutStatus(error instanceof Error ? error.message : String(error), true);
        }
    }
    private async OpenBrowserShortcutSettings() {
        this.CancelShortcutCapture();
        try {
            await openBrowserShortcutSettings();
            this.setShortcutStatus("Opened browser shortcut settings.");
        } catch (error) {
            this.setShortcutStatus(`“Could not open it automatically. Open your browser's extensions page and look for Keyboard shortcuts.”`, true);
        }
    }
    private StartShortcutCapture(button: HTMLButtonElement) {
        const action = button.dataset.shortcut as keyof KeyboardShortcutSettings | undefined;
        if (!action || !(action in DEFAULT_KEYBOARD_SHORTCUTS)) return;
        this.CancelShortcutCapture();
        this.activeShortcutCapture = { button, action };
        button.classList.add("is-recording");
        button.setAttribute("aria-pressed", "true");
        button.textContent = "Press keys…";
        this.setShortcutStatus("Press a key combination, or type a two-key sequence. Press Esc to cancel.");
        document.addEventListener("keydown", this.shortcutCaptureListener, true);
    }
    private async CaptureKeyboardShortcut(event: KeyboardEvent) {
        const capture = this.activeShortcutCapture;
        if (!capture) return;
        if (event.key === "Tab") {
            this.CancelShortcutCapture();
            return;
        }
        event.preventDefault();
        event.stopPropagation();
        if (event.repeat) return;

        if (event.key === "Escape") {
            this.CancelShortcutCapture();
            this.setShortcutStatus("Shortcut recording cancelled.");
            return;
        }
        if (isModifierKey(event.key)) {
            this.setShortcutStatus("Now press a non-modifier key.");
            return;
        }
        const hasModifier = event.ctrlKey || event.altKey || event.metaKey || event.shiftKey;
        if (hasModifier) {
            if (capture.timer) clearTimeout(capture.timer);
            this.CancelShortcutCapture();
            const shortcut = formatKeyboardEventShortcut(event);
            if (shortcut) await this.SaveKeyboardShortcut(capture.button, capture.action, shortcut);
            return;
        }

        if (capture.pendingKey) {
            clearTimeout(capture.timer);
            const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
            const shortcut = `${capture.pendingKey}+${key}`;
            this.CancelShortcutCapture();
            await this.SaveKeyboardShortcut(capture.button, capture.action, shortcut);
            return;
        }

        const key = event.key.length === 1 ? event.key.toUpperCase() : event.key;
        capture.pendingKey = key;
        capture.button.textContent = `${key} …`;
        this.setShortcutStatus(`Press another key for a sequence, or wait to save ${key}.`);
        capture.timer = setTimeout(() => {
            if (this.activeShortcutCapture !== capture) return;
            this.CancelShortcutCapture();
            void this.SaveKeyboardShortcut(capture.button, capture.action, key);
        }, 800);
    }
    private CancelShortcutCapture() {
        const capture = this.activeShortcutCapture;
        if (!capture) return;
        if (capture.timer) clearTimeout(capture.timer);
        document.removeEventListener("keydown", this.shortcutCaptureListener, true);
        capture.button.classList.remove("is-recording");
        capture.button.setAttribute("aria-pressed", "false");
        capture.button.textContent = capture.button.dataset.shortcutValue ?? "";
        this.activeShortcutCapture = undefined;
    }
    private setShortcutButtonValue(button: HTMLButtonElement, shortcut: string) {
        button.dataset.shortcutValue = shortcut;
        button.textContent = shortcut;
        button.setAttribute("aria-pressed", "false");
    }
    private async SaveKeyboardShortcut(button: HTMLButtonElement, action: keyof KeyboardShortcutSettings, shortcut: string) {
        const previousValue = button.dataset.shortcutValue ?? "";
        try {
            const settings = await this.ensureSettingsUpToDate();
            const shortcuts = settings.ExtensionBehaviour.KeyboardShortcuts;
            const duplicate = Object.entries(shortcuts).some(([otherAction, value]) =>
                otherAction !== action && shortcutsConflict(value, shortcut)
            );
            if (duplicate) {
                this.setShortcutButtonValue(button, shortcuts[action]);
                this.setShortcutStatus("That shortcut is already assigned.", true);
                return;
            }

            const updatedShortcuts = { ...shortcuts, [action]: shortcut };
            settings.ExtensionBehaviour.KeyboardShortcuts = updatedShortcuts;
            await this.db.setSettings(settings);
            this.setShortcutButtonValue(button, shortcut);
            this.setShortcutStatus("Shortcut saved.");
        } catch (error) {
            this.setShortcutButtonValue(button, previousValue);
            this.setShortcutStatus(error instanceof Error ? error.message : String(error), true);
        }
    }
    private async ResetKeyboardShortcut(button: HTMLButtonElement) {
        const action = button.dataset.shortcutReset as keyof KeyboardShortcutSettings | undefined;
        if (!action || !(action in DEFAULT_KEYBOARD_SHORTCUTS)) return;
        this.CancelShortcutCapture();
        const recorder = this.keyboardShortcutsList?.querySelector<HTMLButtonElement>(`[data-shortcut="${action}"]`);
        if (recorder) await this.SaveKeyboardShortcut(recorder, action, DEFAULT_KEYBOARD_SHORTCUTS[action]);
    }
    private setShortcutStatus(message: string, isError = false) {
        if (!this.keyboardShortcutStatus) return;
        this.keyboardShortcutStatus.textContent = message;
        this.keyboardShortcutStatus.style.color = isError ? "var(--danger)" : "var(--success)";
    }
    private setValueOptionAutoReadingList(settings: Settings) {
        setElement<HTMLInputElement>("#enableAutoReadingList", el => el.checked = resolveAutoReadingList(settings.ExtensionBehaviour.AutoReadingList));
    }
    private setValueOptionAltTitleLookup(settings: Settings) {
        // settings saved before this option existed count as off
        const enabled = settings.ExtensionBehaviour.AltTitleLookup?.Enable ?? false;
        setElement<HTMLInputElement>("#enableAltTitleLookup", el => el.checked = enabled);
    }
    /** A sub-option of the alt-title lookup: it can only be switched while the lookup is on */
    private setValueOptionMangaUpdatesFeeds(settings: Settings) {
        setElement<HTMLInputElement>("#enableMangaUpdatesFeeds", el => {
            el.checked = isMangaUpdatesFeedsEnabled(settings);
            el.disabled = !isLookupEnabled(settings);
        });
    }
    private setValueOptionRssCheckInterval(settings: Settings) {
        const minutes = resolveRssCheckInterval(settings.ExtensionBehaviour.RssCheckIntervalMinutes);
        setElement<HTMLSelectElement>("#rssCheckInterval", el => el.value = String(minutes));
    }
    private setValueOptionTombstoneTtl(settings: Settings) {
        const days = settings.ExtensionBehaviour.TombstoneTtlDays ?? DEFAULT_TOMBSTONE_TTL_DAYS;
        this.showValue(this.tombstoneTtlDays, String(days));
    }
    private setValueOptionAutoSubscribe(settings: Settings) {
        const autoSubscribe = settings.ExtensionBehaviour.AutoSubscribe.EnableAutoSubscribe;
        setElement<HTMLInputElement>("#enableAutoSubscribe", el => el.checked = autoSubscribe);
    }
    private setValueOptionSaveTarget(settings: Settings) {
        const googleSpreadsheet = settings.ExtensionBehaviour.SaveTarget.GoogleSpreadsheet;
        const browserBookmark = settings.ExtensionBehaviour.SaveTarget.BrowserBookmark;
        setElement<HTMLInputElement>("#SaveToGoogleSpreadsheet", el => el.checked = googleSpreadsheet);
        setElement<HTMLInputElement>("#SaveToBrowserBookmark", el => el.checked = browserBookmark);
        this.applyBookmarkTarget(browserBookmark);
    }
    /** The parts that only apply to browser bookmarks follow that save target */
    private applyBookmarkTarget(enabled: boolean) {
        this.bookmarkTitleFormat.setEnabled(enabled);
        document.dispatchEvent(new CustomEvent("hermidata:bookmark-target-changed", { detail: enabled }));
    }

    // Enable Light Mode
    private async EnableLightMode(e: Event) {
        const event = e.target as HTMLInputElement;
        const isChecked = event.checked;
        applyLightMode(isChecked);
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.EnableLightMode = isChecked;

        this.db.setSettings(updatedSettings);
    }

    // Enable Context Menu
    private async AllowContextMenu(e: Event) {
        const event = e.target as HTMLInputElement;
        const isChecked = event.checked;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.AllowContextMenu = isChecked;

        this.db.setSettings(updatedSettings);
    }

    // Enable Notification
    private async EnableNotification(e: Event) {
        const event = e.target as HTMLInputElement;
        const isChecked = event.checked;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.EnableNotification = isChecked ? "Badge" : "None";

        this.db.setSettings(updatedSettings);

        this.updateNotificationSubMenu(event);
    }

    // Notification Type
    private async NotificationType(e: Event) {
        const enableNotification = getElement<HTMLInputElement>('#enableNotification');
        if (!enableNotification) return;

        const event = e.target as HTMLInputElement;
        const isChecked = event.checked;
        const updatedSettings = await this.ensureSettingsUpToDate();

        const notificationParentIsChecked = enableNotification.checked;
        const updateBadgeState = (badge: HTMLInputElement | null) => {
            if (badge) badge.disabled = !notificationParentIsChecked;
        };
        updateBadgeState(this.notificationBadge);
        updateBadgeState(this.notificationMessageMinimum);
        updateBadgeState(this.notificationMessageFull);

        if (!notificationParentIsChecked && updatedSettings.ExtensionBehaviour.EnableNotification === "None") return;
        else if (!notificationParentIsChecked) {
            updatedSettings.ExtensionBehaviour.EnableNotification = "None";
            this.db.setSettings(updatedSettings);
            return;
        }
        
        updatedSettings.ExtensionBehaviour.EnableNotification = isChecked ? event.value as NotificationTypes : "None";

        this.db.setSettings(updatedSettings);
    }

    // Keyboard Shortcuts
    private async EnableKeyboardShortcuts(e: Event) {
        const event = e.target as HTMLInputElement;
        const isChecked = event.checked;
        if (!isChecked) this.CancelShortcutCapture();
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.EnableKeyboardShortcuts = isChecked;
        await this.db.setSettings(updatedSettings);
        if (this.keyboardShortcutsList) this.keyboardShortcutsList.hidden = !isChecked;
        this.setShortcutStatus(isChecked ? "Keyboard shortcuts enabled." : "Keyboard shortcuts disabled.");
    }
    // Auto reading list
    private async EnableAutoReadingList(e: Event) {
        const isChecked = (e.target as HTMLInputElement).checked;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.AutoReadingList = { enabled: isChecked };
        await this.db.setSettings(updatedSettings);
    }
    // MangaUpdates release feeds ( linked on the next feed check )
    private async EnableMangaUpdatesFeeds(e: Event) {
        const isChecked = (e.target as HTMLInputElement).checked;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.MangaUpdatesFeeds = { Enable: isChecked };
        await this.db.setSettings(updatedSettings);
    }
    // Alt title lookup
    private async EnableAltTitleLookup(e: Event) {
        const isChecked = (e.target as HTMLInputElement).checked;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.AltTitleLookup = { Enable: isChecked };
        // the MangaUpdates feeds are its sub-option: switching the lookup off switches them off too
        if (!isChecked) updatedSettings.ExtensionBehaviour.MangaUpdatesFeeds = { Enable: false };

        await this.db.setSettings(updatedSettings);
        this.setValueOptionMangaUpdatesFeeds(updatedSettings);

        try {
            if (isChecked) await this.offerAltTitleBackfill();
            else await ext.runtime.sendMessage({ type: 'ALT_TITLE_BACKFILL_STOP' });
        } catch (error) {
            console.warn('[Settings] alt title backfill:', error);
        }
    }
    // RSS check interval ( the background recreates its alarm when the synced settings change )
    private async RssCheckInterval(e: Event) {
        const select = e.target as HTMLSelectElement;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.RssCheckIntervalMinutes = resolveRssCheckInterval(Number(select.value));
        select.value = String(updatedSettings.ExtensionBehaviour.RssCheckIntervalMinutes);
        await this.db.setSettings(updatedSettings);
    }
    // Tombstone TTL
    private async TombstoneTtlDays(e: Event) {
        const input = e.target as HTMLInputElement;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.TombstoneTtlDays = resolveTombstoneTtlDays(Number(input.value));
        input.value = String(updatedSettings.ExtensionBehaviour.TombstoneTtlDays);
        await this.db.setSettings(updatedSettings);
    }
    /** Asks once whether to look up the items already saved; "Later" keeps the setting on, so items are looked up as they are saved */
    private async offerAltTitleBackfill() {
        const count = await ext.runtime.sendMessage({ type: 'ALT_TITLE_BACKFILL_COUNT' });
        if (typeof count !== 'number' || count === 0) return;

        const items = `${count} saved item${count === 1 ? '' : 's'}`;
        const minutes = backfillMinutes(count);
        const confirmed = await customConfirm(
            `Look up alt titles for ${items} now?\n` +
            `Only each title is sent to AniList and MangaUpdates. It takes about ${minutes} minute${minutes === 1 ? '' : 's'} and runs in the background.`,
            { accept: 'Look up now', reject: 'Later' }
        );
        if (confirmed) await ext.runtime.sendMessage({ type: 'ALT_TITLE_BACKFILL_START' });
    }
    /** The progress bar follows the background's progress as it is stored */
    private async watchAltTitleBackfill() {
        try {
            const stored = await ext.storage.local.get(BACKFILL_STATE_KEY) as Record<string, BackfillState | undefined>;
            this.renderAltTitleBackfill(stored?.[BACKFILL_STATE_KEY]);
        } catch (error) {
            console.warn('[Settings] could not read the alt title backfill progress:', error);
        }
        ext.storage.onChanged.addListener((changes, area) => {
            if (area === 'local' && changes[BACKFILL_STATE_KEY]) this.renderAltTitleBackfill(changes[BACKFILL_STATE_KEY].newValue as BackfillState | undefined);
        });
    }
    private renderAltTitleBackfill(state: BackfillState | undefined) {
        if (!this.altTitleBackfill || !this.altTitleBackfillProgress || !this.altTitleBackfillStatus) return;
        this.altTitleBackfill.hidden = !state || state.total === 0;
        if (!state || state.total === 0) return;
        this.altTitleBackfillProgress.max = state.total;
        this.altTitleBackfillProgress.value = state.done;
        this.altTitleBackfillStatus.textContent = backfillLabel(state);
    }
    /** The progress bar follows the background's linking progress as it is stored */
    private async watchMangaUpdatesFeedProgress() {
        try {
            const stored = await ext.storage.local.get(MANGAUPDATES_PROGRESS_KEY) as Record<string, MangaUpdatesFeedProgress | undefined>;
            this.renderMangaUpdatesFeedProgress(stored?.[MANGAUPDATES_PROGRESS_KEY]);
        } catch (error) {
            console.warn('[Settings] could not read the MangaUpdates feed progress:', error);
        }
        ext.storage.onChanged.addListener((changes, area) => {
            if (area === 'local' && changes[MANGAUPDATES_PROGRESS_KEY]) this.renderMangaUpdatesFeedProgress(changes[MANGAUPDATES_PROGRESS_KEY].newValue as MangaUpdatesFeedProgress | undefined);
        });
    }
    private renderMangaUpdatesFeedProgress(progress: MangaUpdatesFeedProgress | undefined) {
        if (!this.mangaUpdatesFeedsProgressRow || !this.mangaUpdatesFeedsProgress || !this.mangaUpdatesFeedsStatus) return;
        this.mangaUpdatesFeedsProgressState = progress;
        const visible = !!progress && progress.total > 0;
        this.mangaUpdatesFeedsProgressRow.hidden = !visible;
        // the countdown ticks every second, but only while the linking runs
        clearInterval(this.mangaUpdatesFeedsCountdown);
        this.mangaUpdatesFeedsCountdown = undefined;
        if (!visible) return;
        this.mangaUpdatesFeedsProgress.max = progress.total;
        this.mangaUpdatesFeedsProgress.value = progress.done;
        this.renderMangaUpdatesFeedStatus();
        if (progress.running) this.mangaUpdatesFeedsCountdown = setInterval(() => this.renderMangaUpdatesFeedStatus(), 1000);
    }
    /** A new estimate from the background replaces the countdown: it jumps up when the pace slowed down */
    private renderMangaUpdatesFeedStatus() {
        if (!this.mangaUpdatesFeedsStatus || !this.mangaUpdatesFeedsProgressState) return;
        this.mangaUpdatesFeedsStatus.textContent = mangaUpdatesFeedLabel(this.mangaUpdatesFeedsProgressState, Date.now());
    }
    // Auto Subscribe
    private async EnableAutoSubscribe(e: Event) {
        const event = e.target as HTMLInputElement;
        const isChecked = event.checked;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.AutoSubscribe.EnableAutoSubscribe = isChecked;

        this.enableAutoSubscribeThreshold!.disabled = !isChecked;

        this.db.setSettings(updatedSettings);
    }
    // Auto Subscribe - Allow Similarity Scanning
    private async AllowSimilarityScanning(e: Event) {
        const event = e.target as HTMLInputElement;
        const isChecked = event.checked;
        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.AutoSubscribe.AllowSimilarityScanning = isChecked;

        this.autoSubscribeThreshold!.disabled = !isChecked;

        this.db.setSettings(updatedSettings);
    }
    // Auto Subscribe - Threshold
    private async AutoSubscribeThreshold(e: Event) {
        const event = e.target as HTMLInputElement;
        const isPointNine = this.ensurePointNine(event.value);
        if (!isPointNine) return;

        const updatedSettings = await this.ensureSettingsUpToDate();
        updatedSettings.ExtensionBehaviour.AutoSubscribe.Threshold = Number(event.value);

        this.db.setSettings(updatedSettings);
    }
    private ensurePointNine(value: string) {
        const parsedValue = Number(value);
        if (isNaN(parsedValue)) return false;
        return parsedValue <= 1 && parsedValue >= 0.9;
    }
    private setValueOptionAutoSubscribeThresholdOnly() {
        if (!this.autoSubscribeThreshold || !this.autoSubscribeThresholdValue) return;
        this.autoSubscribeThresholdValue.textContent = this.autoSubscribeThreshold.value;
        this.autoSubscribeThreshold.addEventListener("input", (event) => {
            if (!this.autoSubscribeThreshold || !this.autoSubscribeThresholdValue) return;
            const target = event.target as HTMLInputElement;
            this.autoSubscribeThresholdValue.textContent = target.value;
        });
    }
    private setValueOptionAutoSubscribeThreshold(settings: Settings) {
        if (!this.enableAutoSubscribe || !this.enableAutoSubscribeThreshold || !this.autoSubscribeThreshold) return;
        const threshold = settings.ExtensionBehaviour.AutoSubscribe.Threshold;
        const enableAutoSubscribe = settings.ExtensionBehaviour.AutoSubscribe.EnableAutoSubscribe;
        const enableAutoSubscribeThreshold = settings.ExtensionBehaviour.AutoSubscribe.AllowSimilarityScanning;
        this.showValue(this.autoSubscribeThreshold, String(threshold));
        if (this.autoSubscribeThresholdValue) this.autoSubscribeThresholdValue.textContent = this.autoSubscribeThreshold.value;
        this.enableAutoSubscribe.checked = enableAutoSubscribe;
        this.enableAutoSubscribeThreshold.checked = enableAutoSubscribeThreshold;

        
        this.enableAutoSubscribeThreshold.disabled = !this.enableAutoSubscribe.checked; // threshold changer
        this.autoSubscribeThreshold.disabled = !this.enableAutoSubscribeThreshold.checked; // slider
        
    }
    
    // Save Target
    private async SaveTarget(e: Event) {
        const event = e.target as HTMLInputElement;
        const isChecked = event.checked;
        const updatedSettings = await this.ensureSettingsUpToDate();

        const target = event.value as "Spreadsheet" | "Bookmark";
        const settingsTarget = target == "Spreadsheet" ? "GoogleSpreadsheet" : "BrowserBookmark";
        updatedSettings.ExtensionBehaviour.SaveTarget[settingsTarget] = isChecked;

        if (target === "Spreadsheet") this.updateSpreadsheetReminder(isChecked, updatedSettings.AccountAndConnections.spreadsheetUrl);
        if (target === "Bookmark") this.applyBookmarkTarget(isChecked);
        await this.db.setSettings(updatedSettings);
        if (target === "Spreadsheet") document.dispatchEvent(new CustomEvent("hermidata:spreadsheet-target-changed", { detail: isChecked }));
    }

    /** Points the user to Account & Connection while the sheet is the save target but has no URL. */
    private updateSpreadsheetReminder(enabled: boolean, url: string) {
        if (this.spreadsheetTargetReminder) this.spreadsheetTargetReminder.hidden = !enabled || Boolean(url.trim());
    }
    private async refreshSpreadsheetReminder() {
        const settings = await this.db.getSettings();
        this.updateSpreadsheetReminder(settings.ExtensionBehaviour.SaveTarget.GoogleSpreadsheet, settings.AccountAndConnections.spreadsheetUrl);
    }

    // Auto Update Novel Status
    private setValueOptionAutoUpdateNovelStatus(settings: Settings) {
        if (!this.autoUpdateNovelStatusAllValue || !this.autoUpdateNovelStatusOnlyRSS) return;
        const mode = resolveAutoSetStatusMode(settings.ExtensionBehaviour.AutoSetStatusScore);

        this.autoUpdateNovelStatusAllValue.checked = mode === 'all';
        this.autoUpdateNovelStatusOnlyRSS.checked = mode === 'rss';
    }
    /** The two switches pick one mode: turning one on turns the other off, turning it off means off */
    private async AutoUpdateNovelStatus(e: Event, type: "onlyRSS" | "allowAll") {
        if (!this.autoUpdateNovelStatusAllValue || !this.autoUpdateNovelStatusOnlyRSS) return;
        const isChecked = (e.target as HTMLInputElement).checked;
        const updatedSettings = await this.ensureSettingsUpToDate();

        const mode: AutoSetStatusMode = !isChecked ? 'off' : type === 'allowAll' ? 'all' : 'rss';

        this.autoUpdateNovelStatusAllValue.checked = mode === 'all';
        this.autoUpdateNovelStatusOnlyRSS.checked = mode === 'rss';

        updatedSettings.ExtensionBehaviour.AutoSetStatusScore = { mode };
        this.db.setSettings(updatedSettings);
    }

}