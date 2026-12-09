import { findByTitleOrAlt, extractChapterFromFeedItemTitle } from "../../shared/utils/StringOutput";
import type { Settings, AllHermidata, Hermidata } from "../../shared/types/index";
import { dbAccess } from "../../shared/db/Storage";
import { describeUnread, getAllUnread, type UnreadInfo } from "../../shared/utils/Unread";
import { makeButtonLike } from "../../shared/utils/Accessibility";
import { getElement } from "../../shared/utils/Selection";
import { HermidataModel } from "../../shared/utils/HermidataSelector";


interface ItemInfo {
    title: string;
    url: string;
    chapter: number;
    currentChapter: number;
    currentHermidata: Hermidata;
    /** false when the latest feed item carries no chapter number */
    feedHasChapter: boolean;
}

/** "just now", "5 min ago", "3h ago", "yesterday", "4 days ago", else the date */
export function formatRelativeDate(date: Date, now: number = Date.now()): string {
    const minutes = Math.floor((now - date.getTime()) / 60_000);
    if (!Number.isFinite(minutes)) return '';
    if (minutes < 1) return 'just now';
    if (minutes < 60) return `${minutes} min ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    if (days === 1) return 'yesterday';
    if (days < 7) return `${days} days ago`;
    return date.toLocaleDateString('fr-FR');
}

/**
 * Brings the notification section in line with its rows: the count in the header,
 * "No new chapters" when it's empty, and the "Clear notifications" button enabled only when there is something to clear.
 */
export function refreshNotificationSection(): void {
    const section = getElement<HTMLElement>('#RSS-Notification');
    if (!section) return;
    const count = section.querySelectorAll('.hermidata-item[data-is-notification-item="true"]').length;

    const counter = section.querySelector<HTMLElement>('.notification-count');
    if (counter) counter.textContent = count ? ` (${count})` : '';

    let empty = section.querySelector<HTMLElement>('.rss-notification-empty');
    if (!count && !empty) {
        empty = document.createElement('p');
        empty.className = 'rss-notification-empty';
        empty.textContent = 'No new chapters';
        section.appendChild(empty);
    }
    if (count && empty) empty.remove();

    const clearButton = getElement<HTMLButtonElement>('#clear-notifications');
    // disabled, not hidden: the footer is a grid, hiding it would shift the other buttons
    if (clearButton) clearButton.disabled = count === 0;
}



export class FeedItem {

    protected AllHermidata: AllHermidata;

    private readonly db = new dbAccess();
    /** Asked once and shared by every item of this list, not once per item */
    private settings: Promise<Settings> | undefined;
    
    constructor(AllHermidata: AllHermidata) {
        this.AllHermidata = AllHermidata;
    }
    /** They changed: the next list asks for them again */
    public forgetSettings(): void {
        this.settings = undefined;
    }
    private sortByLastUpdated(a: Hermidata, b: Hermidata) {
        const getLatestFetched = (hermidata: Hermidata): number => {
            const latestFetched = HermidataModel.GetLatestRssFeed(hermidata.rss, "lastFetched")?.lastFetched;
            return (latestFetched ? new Date(latestFetched).getTime() : 0) || new Date(hermidata.meta.updated).getTime();
        };
        const dateA = getLatestFetched(a);
        const dateB = getLatestFetched(b);
        return dateB - dateA;
    }

    /**
     * @param isRSSItem - false builds the notification list: only unread items, newest release first
     */
    public async makeFeedItem(hermidataList: Record<string, Hermidata>, isRSSItem = false, sortByLastUpdated: boolean = false): Promise<DocumentFragment> {
        const fragment = document.createDocumentFragment();
        const unreadById = new Map<string, UnreadInfo>();
        let sortedList: Hermidata[];
        if (!isRSSItem) {
            const unread = getAllUnread(hermidataList);
            for (const info of unread) unreadById.set(info.item.id, info);
            sortedList = unread.map(info => info.item);
        } else {
            sortedList = sortByLastUpdated ? Object.values(hermidataList).sort(this.sortByLastUpdated) : Object.values(hermidataList);
        }

        for (const [index, item] of sortedList.entries()) {
            const Hermidata = new HermidataModel(item);
            const itemInfo = await this.getItemInfo(item.id, Hermidata);
            const unread = unreadById.get(item.id);

            const li = this.createItemContainer(item.id, isRSSItem);
            const lines = this.createItemLines(Hermidata, index === 0);
            const ItemInfoContainer = await this.createItemInfoContainer(item.id, Hermidata, itemInfo, isRSSItem, unread);

            li.append(lines, ItemInfoContainer);
            fragment.appendChild(li);
        }
        return fragment
    }
    public makeFeedHeader(parent_section: HTMLElement) {
        if (getElement('.containerHeader-feed')) return
        const container = document.createElement('div');
        container.className = 'containerHeader-feed'
        const title = document.createElement('div');
        title.className = "titleHeader";

        title.textContent = 'Notifications'
        const count = document.createElement('span');
        count.className = 'notification-count';
        title.appendChild(count);
        container.appendChild(title);
        const feedHeaderSymbol = document.createElement('div');
        feedHeaderSymbol.className = 'feed-header-symbol';
        feedHeaderSymbol.dataset.feedState = 'down'; // temporarily set to down to avoid bug
        container.addEventListener('click', () => {
            feedHeaderSymbol.dataset.feedState = feedHeaderSymbol.dataset.feedState === 'down' ? 'up' : 'down';
            localStorage.setItem('notificationLastDirection', JSON.stringify(feedHeaderSymbol.dataset.feedState));
        });
        title.appendChild(feedHeaderSymbol);

        // the header folds the notification list: a button that reports open ( 'down' ) / closed ( 'up' )
        makeButtonLike(container, 'Notifications');
        const syncExpanded = () => container.setAttribute('aria-expanded', String(feedHeaderSymbol.dataset.feedState === 'down'));
        syncExpanded();
        new MutationObserver(syncExpanded).observe(feedHeaderSymbol, { attributes: true, attributeFilter: ['data-feed-state'] });

        parent_section.appendChild(container)
    }
    public makeItemHeader(): Node {
        const containerAlreadyExist = getElement('.containerHeader-item')
        if (containerAlreadyExist) return containerAlreadyExist;

        const container = document.createElement('div');
        container.className = 'containerHeader-item'
        const title = document.createElement('div');
        title.className = "titleHeader";
        title.textContent = 'All saved items'
        container.appendChild(title);
        return container
    }
    private CreateLine(Position: { x1: string; y1: string; x2: string; y2: string }, className: string) {
        const svgNS = "http://www.w3.org/2000/svg";
        
        const line = document.createElementNS(svgNS, 'line');
        line.setAttribute('x1', Position.x1);
        line.setAttribute('y1', Position.y1);
        line.setAttribute('x2', Position.x2);
        line.setAttribute('y2', Position.y2);
        line.setAttribute("class",`${className} hermidata-item-lines`);
        return line
    }
    private CreateNotifyRSSLinkIcon(): SVGElement {
        const svgNS = "http://www.w3.org/2000/svg";
        const g = document.createElementNS(svgNS, 'g');
        g.setAttribute('class', 'notify-rss-link-icon-group hermidata-item-lines rss-link-missing-icon');
        g.setAttribute('transform', 'scale(0.5) translate(300, 70)');
        g.innerHTML = `
            <path d="M45.764,68.114c0,2.448,1.984,4.433,4.434,4.433s4.434-1.984,4.434-4.433c0-2.451-1.984-4.435-4.434-4.435 S45.764,65.663,45.764,68.114z"></path>
            <path d="M52.5,54.881v-23c0-1.104-0.896-2-2-2s-2,0.896-2,2v23c0,1.104,0.896,2,2,2S52.5,55.985,52.5,54.881z"></path>
        `;
        return g;
    }
    private CreateSidesTriangle(): { groupLeft: SVGGElement; groupRight: SVGGElement } {
        const svgNS = "http://www.w3.org/2000/svg";
        
        const diamondLeft = document.createElementNS(svgNS, 'polygon');
        diamondLeft.setAttribute("class", "diamond-group-l");
    
        const diamondGroupLeft = document.createElementNS(svgNS, 'g');
        diamondGroupLeft.setAttribute("class", "diamond-l");
        diamondGroupLeft.appendChild(diamondLeft);
        

        const diamondRight = document.createElementNS(svgNS, 'polygon');
        diamondRight.setAttribute("class", "diamond-group-r");

        const diamondGroupRight = document.createElementNS(svgNS, 'g');
        diamondGroupRight.setAttribute("class", "diamond-r");
        diamondGroupRight.appendChild(diamondRight);
        return { groupLeft: diamondGroupLeft, groupRight: diamondGroupRight }
    }
    private CreateSidesDiamond(): { groupLeft: SVGGElement; groupRight: SVGGElement } {
        const svgNS = "http://www.w3.org/2000/svg";

        
        const diamondLeft = document.createElementNS(svgNS, 'polygon');
        diamondLeft.setAttribute("class", "diamond-l");
        diamondLeft.setAttribute('transform', `translate(0, 0)`);

        const diamondRight = document.createElementNS(svgNS, 'polygon');
        diamondRight.setAttribute("class", "diamond-r");
        

        const diamondGroupLeft = document.createElementNS(svgNS, 'g');
        diamondGroupLeft.setAttribute("class", "diamond-group-l");

        const diamondGroupRight = document.createElementNS(svgNS, 'g');
        diamondGroupRight.setAttribute("class", "diamond-group-r");
        
        
        diamondGroupLeft.appendChild(diamondLeft);
        diamondGroupRight.appendChild(diamondRight);

        return { groupLeft: diamondGroupLeft, groupRight: diamondGroupRight }
    }
    private createItemLines(item: HermidataModel, isFirstItemOfList: boolean = false): SVGElement {
        const svgNS = "http://www.w3.org/2000/svg";
        
        const svg = document.createElementNS(svgNS, 'svg');
        svg.setAttribute('width', '100px');
        svg.setAttribute('height', '100px');
        svg.setAttribute("aria-hidden", "true");
        svg.setAttribute("class", "hermidata-item-svg");
        // outside border lines
        const topLine = this.CreateLine({ x1: "8px", y1: "0", x2: "99%", y2: "0" }, "line-h line-top item-lines");
        const bottomLine = this.CreateLine({ x1: "8px", y1: "100%", x2: "99%", y2: "100%" }, "line-h line-bottom item-lines");
        const leftLine = this.CreateLine({ x1: "0", y1: "8px", x2: "0", y2: "100%" }, "line-v line-left item-lines");
        const rightLine = this.CreateLine({ x1: "100%", y1: "8px", x2: "100%", y2: "100%" }, "line-v line-right item-lines");
        // lines
        const topLeftBend = this.CreateLine({ x1: "10%", y1: "0%", x2: "15%", y2: "50%" }, "line-h line-top-left-bend item-lines");
        const middleHorizontal = this.CreateLine({ x1: "8%", y1: "50%", x2: "98%", y2: "50%" }, "line-v line-middle-horizontal item-lines" );
        const topRightBend = this.CreateLine({ x1: "85%", y1: "50%", x2: "90%", y2: "0%" }, "line-h line-top-right-bend item-lines" );
        const bottomLeftBend = this.CreateLine({ x1: "15%", y1: "50%", x2: "40%", y2: "100%" }, "line-bottom-left-bend item-lines" );
        const bottomRightBend = this.CreateLine({ x1: "60%", y1: "100%", x2: "85%", y2: "50%" }, "line-bottom-right-bend item-lines" );
        const bottomVertical = this.CreateLine({ x1: "50%", y1: "50%", x2: "50%", y2: "100%" }, "line-bottom-vertical item-lines" );
        // diamond
        let x1 = 0, y1 = -12;
        let x2 = 12, y2 = 0;
        let x3 = 0, y3 = 12;
        let x4 = -12, y4 = 0;
        const diamondGroup = document.createElementNS(svgNS, 'g');
        diamondGroup.setAttribute("class", "diamond-group-line");
        const diamond = document.createElementNS(svgNS, 'polygon');
        
        diamond.setAttribute('points',`${x1},${y1} ${x2},${y2} ${x3},${y3} ${x4},${y4}`);
        diamond.setAttribute("class", "line-diamond hermidata-item-lines");
        const latestRss = item.GetLatestRssFeed();
        latestRss?.latestItem ? diamond.style.fill = "rgba(1, 175, 118, 0.87)" : diamond.style.fill = "#3c5ca6";

        const titleOfDiamond = this.createSVGItemTitle(item.rss.length ? "This Item is linked" : "this Item is not linked to a RSS feed")
        diamond.appendChild(titleOfDiamond);
        diamondGroup.appendChild(diamond);
        
        // RSS link missing Icon ( only for non RSS items)
        if (!item.rss.length) {
            const notifyRSSLinkIcon = this.CreateNotifyRSSLinkIcon();

            const titleOfExclamation = this.createSVGItemTitle("This Item can not be updated via RSS feed because no RSS feed is linked to it.")
            notifyRSSLinkIcon.appendChild(titleOfExclamation);
            
            svg.appendChild(notifyRSSLinkIcon);
        }

        const { groupLeft, groupRight } = isFirstItemOfList ? this.CreateSidesTriangle() : this.CreateSidesDiamond();
        svg.append(
            groupLeft, groupRight, 
            diamondGroup, topLeftBend, 
            middleHorizontal, topRightBend, bottomLeftBend, bottomRightBend, 
            bottomVertical, 
            topLine, bottomLine, leftLine, rightLine);
        return svg
    }
    private createSVGItemTitle(title: string): SVGTitleElement {
        const svgNS = "http://www.w3.org/2000/svg";
        const elTitle = document.createElementNS(svgNS, 'title');
        elTitle.textContent = title;
        return elTitle;
    }
    private async getItemInfo(key: string, item: HermidataModel): Promise<ItemInfo> {
        const title = findByTitleOrAlt(item.title, this.AllHermidata)?.title || item.title;
        const url = item.GetLatestRssFeed()?.latestItem?.link || item.GetUrl();
        
        const useAutoDetectedChapter = extractChapterFromFeedItemTitle(title, item?.title, undefined, url);
        const chapter = item?.chapter?.latest || useAutoDetectedChapter || item?.GetChapter();
        
        const currentHermidata = new HermidataModel(this.AllHermidata?.[key] ?? item.toJSON());
        const currentChapter = currentHermidata?.GetChapter();
        // latestItem.chapter is null when the feed title has no chapter number (no latestItem = not fetched on this device yet)
        const latestFeedItem = item.GetLatestRssFeed()?.latestItem;
        const feedHasChapter = !latestFeedItem || latestFeedItem.chapter != null;

        return { title, url, chapter, currentChapter, currentHermidata, feedHasChapter };
    }
    private createItemPubDate(item: HermidataModel, unread?: UnreadInfo): HTMLElement {
        const pubDate = document.createElement("p");
        pubDate.className = "hermidata-item-pubDate";
        if (unread) {
            pubDate.textContent = formatRelativeDate(unread.pubDate);
            pubDate.title = `released: ${unread.pubDate.toLocaleString()}`;
            return pubDate;
        }
        const latestDate = this.showLatestDate(item);
        const dateString = latestDate.date.toLocaleDateString('fr-FR');
        const pubDateText = `${latestDate.originalDateVariable}: ${dateString}`;
        pubDate.textContent = pubDateText;
        pubDate.title = pubDateText;
        return pubDate
    }
    private createItemFooter(item: HermidataModel): HTMLElement {
        const ElFooter = document.createElement("div");

        ElFooter.className = "hermidata-item-footer"
        const domain = item.source || item.GetUrl().replace(/^https?:\/\/(www\.)?/,'').split('/')[0];
        const altDomains = item.meta.altSources.length >= 2 ? item.meta.altSources.join(', ') : '';
        ElFooter.textContent = altDomains ? String(altDomains) : String(domain);
        ElFooter.title = String(domain);
        return ElFooter
    }
    private createItemTitle(title: string): HTMLElement {
        const ELTitle = document.createElement("div");
        ELTitle.className = "hermidata-item-title"
        ELTitle.title = title;

        ELTitle.textContent = title;
        
        return ELTitle
    }
    private createItemChapter(chapter: number, currentChapter: number, isRSSItem: boolean = false, unread?: UnreadInfo, feedHasChapter: boolean = true): HTMLElement {
        const ELchapter = document.createElement("div");

        const chapterText = unread ? describeUnread(unread) : chapter ? `latest Chapter: ${chapter}` : 'No chapter info';
        // without a feed chapter, `chapter` falls back to what was read, so "up-to-date" would be a guess
        const AllItemChapterText = !feedHasChapter
            ? `read ${currentChapter} (feed has no chapter)`
            : currentChapter == chapter ?  `up-to-date (${chapter})` : `read ${currentChapter} of ${chapter}`;

        ELchapter.className = "hermidata-item-chapter"
        ELchapter.textContent = isRSSItem ? `${AllItemChapterText}` : `${chapterText}`;
        ELchapter.title = ELchapter.textContent;

        return ELchapter
    }
    private createItemChapterProgress(key: string, chapter: number): HTMLElement {
        const ELprogress = document.createElement("div");
        ELprogress.className = "hermidata-item-progress";
        const currentHermidata = this.AllHermidata[key];
        const lastRead = currentHermidata?.chapter?.bookmarks?.[currentHermidata.chapter.bookmarkInUse]?.current || null;
        const progress = lastRead ? ((lastRead / chapter) * 100 ).toPrecision(3) : '0';
        ELprogress.textContent = `${progress}%`;
        return ELprogress
    }
    private createItemTags(currentHermidata: Hermidata, settings: Settings): HTMLElement {
        const ElTagContainer = document.createElement("div");
        ElTagContainer.className = "hermidata-item-tag-container";
        let allTagsInString: string = "";
        if ( currentHermidata.meta?.tags.length > 0 ) {
            const tags = currentHermidata.meta?.tags as (string[] | string);
            const allTags = Array.isArray(tags) ? tags : tags?.split(',');
            for (const tagName of allTags) {
                if (tagName === '') continue;
                const tagDiv = document.createElement('div');
                tagDiv.classList = `tag-div tag-div-${tagName}`;
                tagDiv.textContent = `[${tagName}]`;
                allTagsInString += `[${tagName}]`;
                tagDiv.style.color = settings.TagManagement.tagColoring?.[tagName] || 'white';
                tagDiv.dataset.TagColor = settings.TagManagement.tagColoring?.[tagName] || 'white';
                tagDiv.style.setProperty('--tag-color', tagDiv.dataset.TagColor);
                ElTagContainer.append(tagDiv)
            }
            ElTagContainer.dataset.tags = JSON.stringify(allTags);
        }
        ElTagContainer.title = currentHermidata.meta?.tags.length > 0 ? allTagsInString : "No tags";

        return ElTagContainer
    }
    private async createItemInfoContainer(key: string, item: HermidataModel, itemInfo: ItemInfo, isRSSItem: boolean, unread?: UnreadInfo): Promise<HTMLElement> {
        const settings = await ( this.settings ??= this.db.getSettings() );
        const ElInfo = document.createElement("div");
        ElInfo.className = "hermidata-item-info"

        // image
        const itemImage = await this.createItemImage(item);

        // top row
        const itemTitle = this.createItemTitle(itemInfo.title);
        const ELprogress = this.createItemChapterProgress(key, itemInfo.chapter);

        // bottom row container
        const bottomRow = document.createElement("div");
        bottomRow.className = "bottom-row";
        
        // bottom row
        const ELchapter = this.createItemChapter(itemInfo.chapter, itemInfo.currentChapter, isRSSItem, unread, itemInfo.feedHasChapter);
        const pubDate = this.createItemPubDate(item, unread);
        const ElFooter = this.createItemFooter(item);
        const ElTagContainer = this.createItemTags(itemInfo.currentHermidata, settings );

        bottomRow.append(ELchapter, ElFooter, pubDate, ElTagContainer);
        ElInfo.append(itemImage, itemTitle, ELprogress, bottomRow);

        return ElInfo
    }
    private async createItemImage(item: HermidataModel): Promise<HTMLImageElement> {
        const ElImage = document.createElement("img");
        ElImage.className = "hermidata-item-image"
        ElImage.src = await item.getDisplayImageUrl();

        ElImage.sizes = "40x60";
        ElImage.style.width = "40px";
        ElImage.style.height = "60px";
        ElImage.style.objectFit = "contain";
        ElImage.style.borderRadius = "8px";
        ElImage.alt = "Feed Image";

        return ElImage;
    }

    private createItemContainer(key: string, isRSSItem: boolean = false): HTMLElement {
        const li = document.createElement("li");
        li.dataset.isNotificationItem = isRSSItem ? 'false' : 'true';
        li.dataset.hashKey = key;
        li.dataset.hasRSS = 'true';
        li.dataset.searchable= 'true';
        li.style.setProperty('--line-h2-y', `0px`);
        li.style.setProperty('--line-h1-y', `0px`);
        li.style.setProperty('--line-v1-x', `0px`);
        li.classList.add('hermidata-item');
    
        return li
    }

    private showLatestDate(item: HermidataModel): { date: Date, originalDateVariable: string} {

        const latestRssFeed = item.GetLatestRssFeed();
        const allDatesExceptBookmarks = latestRssFeed?.latestItem ? {
            added: new Date(item.meta.added),
            updated: new Date(item.meta.updated),
            latestRss: new Date(latestRssFeed.latestItem.pubDate)
        } : {
            added: new Date(item.meta.added),
            updated: new Date(item.meta.updated)
        }
        const allBookmarkDates = Object.values(item.chapter.bookmarks).flatMap(bookmark =>  {
            return {
                updatedAt: new Date(bookmark.updatedAt),
                createdAt: new Date(bookmark.createdAt)
            };
        });
        const allDates = [...Object.values(allDatesExceptBookmarks), ...allBookmarkDates];
        const date = allDates.sort((a, b) => new Date(b).getTime() - new Date(a).getTime())[0];

        let originalDateVariable: string = '';
        if (date === allDatesExceptBookmarks.updated) originalDateVariable = 'updated';
        if (date === allDatesExceptBookmarks.added) originalDateVariable = 'added';
        if (date === allDatesExceptBookmarks.latestRss) originalDateVariable = 'updated';
        if (allBookmarkDates.some(bookmark => bookmark.updatedAt === date)) originalDateVariable = 'updated';
        if (allBookmarkDates.some(bookmark => bookmark.createdAt === date)) originalDateVariable = 'added';

        return {date, originalDateVariable};
    }
}
