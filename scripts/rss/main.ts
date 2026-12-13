import { ErrorMessage, logConsoleError } from "../shared/utils/ErrorMessage";
import { PastHermidata } from "../popup/core/Past";
import type { Hermidata, RSSData, RssDOM } from "../shared/types/index";
import type { HermidataModel } from "../shared/utils/HermidataSelector";
import { getElement, setElement } from "../shared/utils/Selection";
import { positionDiamondBatch, updatePolygons } from "./build/SetPositionSvg";
import { BuildRSSController } from "./controller";
import { getHermidataWithRssFromBackground, RSS_CHANGED_EVENT } from "./load";
import { refreshNotificationSection } from "./build/feed";
import { ext } from "../shared/utils/BrowserCompat";


function setActiveModeButton(button: HTMLButtonElement): void {
    button.classList = "active Btn";
    button.setAttribute("aria-pressed", "true");
}

let rssPreloadPromise: Promise<RssDOM> | null = null;

let rssDOMCache: RssDOM | null = null;

// notifications were cleared: the prebuilt view is stale
if (typeof document !== 'undefined') document.addEventListener(RSS_CHANGED_EVENT, () => {
    rssPreloadPromise = null;
    rssDOMCache = null;
});

/*
0. Cache constants

1. Preload RSS data

( IN RssDOM Class )

2. Build RSS DOM 
3. Insert RSS DOM
*/



export class RSS {

    private readonly BuildRSS: BuildRSSController;

    /** The items every builder of this view reads */
    private readonly allHermidata: Record<string, Hermidata>;

    /** The view is being opened: its parts are not all there yet */
    public isOpening = false;

    constructor(hermidata: HermidataModel, allHermidata: Record<string, Hermidata>) {
        this.allHermidata = allHermidata;
        this.BuildRSS = new BuildRSSController(hermidata, allHermidata);
    }

    /**
     * A made-up row in both lists, for the popup guide: only on screen, so nothing is saved. It is not one of the
     * saved items, so it is left out of sorting and filtering, which look every row up there.
     */
    public async showPracticeItem(item: Hermidata): Promise<void> {
        const notification = getElement<HTMLDivElement>("#RSS-Notification");
        const allSec = getElement<HTMLDivElement>("#All-RSS-entries");
        if (!notification || !allSec) return;

        const row = `[data-hash-key="${item.id}"]`;
        if (!notification.querySelector(row)) notification.appendChild(await this.BuildRSS.makeFeedItem({ [item.id]: item }));
        if (!allSec.querySelector(row)) allSec.appendChild(await this.BuildRSS.makeFeedItem({ [item.id]: item }, true));
        // the rows work progress out from the library, which the example is not in
        const { current } = item.chapter.bookmarks[item.chapter.bookmarkInUse];
        const progress = `${(current / item.chapter.latest! * 100).toPrecision(3)}%`;
        document.querySelectorAll(`${row} .hermidata-item-progress`).forEach(element => element.textContent = progress);
        refreshNotificationSection();
        setElement<HTMLElement>(".empty-list-message", message => message.hidden = true, allSec);
        updatePolygons();
        positionDiamondBatch(Array.from(document.querySelectorAll<HTMLElement>('.hermidata-item')));
    }

    public openClassic(e?: PointerEvent) {
        this.changePageToClassic();
        const target = e?.currentTarget instanceof HTMLButtonElement
            ? e.currentTarget
            : getElement<HTMLButtonElement>("#HDClassicBtn");
        if (target) setActiveModeButton(target);
        setElement("#HDRssBtn", el => el.setAttribute("aria-pressed", "false"));
    }

    /** Whether RSS mode would offer to subscribe this page ( for the hint in classic mode ) */
    public hasSubscribableFeed(): Promise<boolean> {
        return this.BuildRSS.hasSubscribableFeed();
    }

    public async openRSS(e?: PointerEvent) {
        this.isOpening = true;
        try {

            const reportBackgroundError = (error: unknown) => {
                new ErrorMessage("Could not finish the RSS subscribe setup.", undefined, {
                    consoleLevel: 'error',
                    details: [error]
                }).sendMessage();
            };


            this.changePageToRSS(e);
            const sortSection = getElement<HTMLDivElement>("#sort-RSS-entries");
            const notification = getElement<HTMLDivElement>("#RSS-Notification");
            const allSec = getElement("#All-RSS-entries");

            if (!sortSection || !notification || !allSec) throw new Error('Element not found');

            this.showLoadingAnimation();

            notification.innerHTML = "";
            allSec.innerHTML = "";
            
            this.BuildRSS.makeSubscribeBtn().catch(reportBackgroundError); // makeSubscribeBtn is async and can take a while
            this.changeLoadingBar(5, 'assigning subscribe button');
            
            this.changeLoadingBar(10, 'assigning feed header');
            await this.BuildRSS.makeFeedHeader(notification);
            
            this.changeLoadingBar(50, 'inserting RSS items');
            // If preloaded, use it instantly
            const dom = await (rssPreloadPromise ?? this.preloadRSS());
            this.insertRSSPage(dom, {notificationSec: notification, allSec: allSec});
            refreshNotificationSection();
            
            this.changeLoadingBar(20, 'making sort section');
            await this.BuildRSS.makeSortSection(sortSection);

            this.changeLoadingBar(5, 'attaching event listeners');
            await this.BuildRSS.attachEventListeners()

            this.changeLoadingBar(5, 'adding footer');
            await this.BuildRSS.makeFooterSection();

            this.changeLoadingBar(4, 'adding flutters'); // autoSubscribe is optional so it should't always be shown to the user
            this.BuildRSS.activateAutoSubscribe().catch(reportBackgroundError); // autoSubscribe is async and can take a while

            this.changeLoadingBar(1, 'finished');
            setTimeout(() => this.hideLoadingAnimation(), 100); // slight delay so that any async calls have a chance to finish


        } catch (error) {
            new ErrorMessage("Could not open the RSS view.", undefined, {
                consoleLevel: 'error',
                details: [error]
            }).sendMessage();
            this.hideLoadingAnimation();
        } finally {
            this.isOpening = false;
        }
    }

    /**
     * Shows what was saved elsewhere. An open view is redrawn in place ( no loading bar, no auto subscribe,
     * same scroll position ); a closed one is built anew the next time it opens.
     */
    public async refresh(): Promise<void> {
        await this.reloadItems();
        this.BuildRSS.forgetSettings();
        await ext.runtime.sendMessage({ type: 'INVALIDATE_RSS' }).catch(() => {});
        rssPreloadPromise = null;
        rssDOMCache = null;

        const view = getElement<HTMLElement>(".HDRss");
        if (view?.style.display !== 'block') return;

        const notification = getElement<HTMLDivElement>("#RSS-Notification");
        const allSec = getElement<HTMLDivElement>("#All-RSS-entries");
        const sortSection = getElement<HTMLDivElement>("#sort-RSS-entries");
        if (!notification || !allSec || !sortSection) throw new Error('Element not found');

        const dom = await this.preloadRSS();
        const scroll = view.scrollTop;

        notification.querySelectorAll('.hermidata-item').forEach(row => row.remove()); // the header stays
        allSec.replaceChildren();
        this.insertRSSPage(dom, { notificationSec: notification, allSec });
        refreshNotificationSection();
        await this.BuildRSS.makeSortSection(sortSection);
        await this.BuildRSS.attachEventListeners();
        this.reapplySearch();
        view.scrollTop = scroll;
        await this.BuildRSS.makeSubscribeBtn();
    }

    /** Updates the shared record in place, so everything holding on to it sees the new items */
    private async reloadItems(): Promise<void> {
        PastHermidata.invalidateCache();
        const fresh = await PastHermidata.getAllHermidata();
        for (const id of Object.keys(this.allHermidata)) {
            if (!(id in fresh)) delete this.allHermidata[id];
        }
        Object.assign(this.allHermidata, fresh);
    }

    private reapplySearch(): void {
        const search = getElement<HTMLInputElement>('.search-input');
        if (!search?.value) return;
        search.dispatchEvent(new Event('input', { bubbles: true }));
        getElement('.autocompleteContainer')?.replaceChildren(); // the suggestions were not asked for
    }

    public changePageToClassic() {
        setElement("#HDRssBtn", el => { el.classList = "Btn"; el.setAttribute("aria-pressed", "false"); });
        setElement(".HDRss", el => el.style.opacity = String(0));
        setElement(".HDRss", el => el.style.display = 'none');
        setElement(".HDClassic", el => el.style.opacity = String(1));
        setElement(".HDClassic", el => el.style.overflow = 'hidden');
        
        // deactivate links in classic
        document.querySelectorAll<HTMLButtonElement>(".HDRss").forEach(a => {
            a.style.pointerEvents = 'none';
        });
        // activate links in RSS
        document.querySelectorAll<HTMLButtonElement>(".HDClassic").forEach(a => {
            a.style.pointerEvents = 'auto';
        });
        document.body.style.height = '';
    }
    public async buildRSSDom(data: RSSData) {
        const { feeds, hermidata } = data;

        const rssDomPackage = {
            notifications: {
                items: document.createDocumentFragment(),
            },
            allItems: {
                header: document.createDocumentFragment(),
                items: document.createDocumentFragment(),
            },
        };

        // Build notification items ( only the unread ones, newest release first )
        rssDomPackage.notifications.items.appendChild(await this.BuildRSS.makeFeedItem(feeds, false));

        // Build all items header
        rssDomPackage.allItems.header.appendChild(await this.BuildRSS.makeItemHeader());

        // Build full items list
        rssDomPackage.allItems.items.appendChild(await this.BuildRSS.makeFeedItem(hermidata, true));

        return rssDomPackage;
    }
    public async preloadRSS(): Promise<RssDOM> {
        try {
            if (rssPreloadPromise) return rssPreloadPromise;
            // the badge follows what the popup is about to show
            void ext.runtime.sendMessage({ type: 'REFRESH_RSS_BADGE' }).catch(() => {});

            const data = await this.loadRSSData();
            rssDOMCache = await this.buildRSSDom(data);

            rssPreloadPromise = Promise.resolve(rssDOMCache);

            return rssPreloadPromise;
        }
        catch (error) {
            logConsoleError(error);
            throw error;
        }
    }
    // --- Private ---

    private async loadRSSData(): Promise<RSSData> {
        const [feeds, hermidata] = await Promise.all([
            getHermidataWithRssFromBackground(),
            PastHermidata.getAllHermidata()
        ]);
        const merged = { ...hermidata, ...feeds }; // Overwrite stale hermidata entries with the updated RSS ones

        return { feeds, hermidata: merged };
    }

    private insertRSSPage(dom: RssDOM, {notificationSec, allSec}: { notificationSec: Element; allSec: Element; }) {
        try {
            notificationSec.appendChild(dom.notifications.items.cloneNode(true));
            allSec.appendChild(dom.allItems.header.cloneNode(true));
            allSec.appendChild(dom.allItems.items.cloneNode(true));
        } catch (error) {
            new ErrorMessage("Could not display the RSS entries.", undefined, {
                consoleLevel: 'error',
                details: [error]
            }).sendMessage();
        }
    }

    private changePageToRSS(e?: PointerEvent) {
        const target = e?.currentTarget instanceof HTMLButtonElement
            ? e.currentTarget
            : getElement<HTMLButtonElement>("#HDRssBtn");
        if (target) setActiveModeButton(target);
        setElement("#HDClassicBtn", el => { el.classList = "Btn"; el.setAttribute("aria-pressed", "false"); });
        setElement(".HDClassic", el => el.style.opacity = '0');
        setElement(".HDRss", el => el.style.display = 'block');
        setElement(".HDRss", el => el.style.opacity = '1');
        // deactivate links in classic
        document.querySelectorAll<HTMLButtonElement>(".HDClassic").forEach(a => {
            a.style.pointerEvents = 'none';
        });
        // activate links in RSS
        document.querySelectorAll<HTMLButtonElement>(".HDRss").forEach(a => {
            a.style.pointerEvents = 'auto';
        });
        document.body.style.height = '580px'; // chromium limit is 600px
        if (document.body.offsetWidth <= 300) document.body.style.width = '664px'; // chromium & firefox limit is 800px
    }
    private showLoadingAnimation() {
        setElement(".HDClassic", el => {
            el.style.opacity = '0';
            el.style.overflow = 'clip'; // make it no be able to scroll while waiting
            el.style.cursor = 'wait'; // make the cursor a wait cursor
            el.style.pointerEvents = 'none'; // make it not clickable
        });
        setElement(".HDRss", el => {
            el.style.opacity = '0';
            el.style.overflow = 'clip'; // make it no be able to scroll while waiting
            el.style.cursor = 'wait'; // make the cursor a wait cursor
            el.style.pointerEvents = 'none'; // make it not clickable

        });
        setElement('.material-symbols-outlinedContainer', el => el.style.display = 'flex');
    }
    private hideLoadingAnimation() {
        setElement(".HDClassic", el => {
            el.style.opacity = '0';
            el.style.overflow = 'hidden';
            el.style.cursor = 'default';
            el.style.pointerEvents = 'auto';
        });
        setElement(".HDRss", el => {
            el.style.opacity = '1';
            el.style.overflowY = 'auto';
            el.style.overflowX = 'hidden';
            el.style.cursor = 'default';
            el.style.pointerEvents = 'auto';
        });
        setElement('.material-symbols-outlinedContainer', el => el.style.display = 'none');
    }
    private percent: number = 0;

    private changeLoadingBar(adding: number, label?: string) {
        //if (this.percent > 100) return;

        this.percent += adding;
        const percent = this.percent > 100 ? 100 : this.percent;

        setElement('.loading-bar', el => el.style.width = `${percent}%`);
        setElement('.loading-bar-container', el => el.setAttribute('aria-valuenow', String(percent)));
        if (label) setElement('.loading-bar-label', el => el.textContent = label);
    }

}