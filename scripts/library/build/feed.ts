import type { Hermidata, Settings } from "../../shared/types";
import type { LibraryViewMode } from "../../shared/types/library";
import { HermidataModel } from "../../shared/utils/HermidataSelector";
import { openLink } from "../../shared/utils/StringOutput";
import { logConsoleError } from "../../shared/utils/ErrorMessage";
import { LibraryBuilder } from "../build";
import { getLibraryViewMode, setLibraryViewMode } from "../../shared/db/Storage";

export class feed extends LibraryBuilder {

    private readonly AllHermidataContainer: HTMLDivElement | null = document.querySelector('#library-entries-container');

    public viewMode: LibraryViewMode = 'list';

    /** Loads a cover once its entry comes near the screen: the page shows its entries without waiting on every image */
    private readonly coverObserver = new IntersectionObserver(entries => this.loadCoversInView(entries), { rootMargin: '600px 0px' });

    /** The entry each cover still waiting for the observer belongs to */
    private readonly pendingCovers = new Map<HTMLImageElement, HermidataModel>();

    /** Covers already loaded, per entry id: a rebuild shows them again at once instead of blinking and reading them anew */
    private readonly loadedCovers = new Map<string, { source: string; url: string }>();

    /** The parts of each drawn entry the user can have ticked or focused */
    private readonly controls = new Map<string, { checkbox: HTMLInputElement; title: HTMLAnchorElement }>();
    
    constructor(allHermidata: Record<string, Hermidata>, settings: Settings) {
        super(allHermidata, settings);
    }


    public build(): void {
        this.buildFeedAll();
    }
    /** Rebuild every entry from the current data, keeping what the user ticked and focused */
    public reload({ keepTicks = true }: { keepTicks?: boolean } = {}): void {
        const ticked = keepTicks ? [...this.controls].filter(([, { checkbox }]) => checkbox.checked).map(([id]) => id) : [];
        const focused = [...this.controls].flatMap(([id, parts]) =>
            (['checkbox', 'title'] as const).filter(part => parts[part] === document.activeElement).map(part => ({ id, part })))[0];

        this.buildFeedAll();

        for (const id of ticked) {
            const checkbox = this.controls.get(id)?.checkbox;
            if (checkbox) checkbox.checked = true;
        }
        if (focused) this.controls.get(focused.id)?.[focused.part].focus({ preventScroll: true });
    }

    /** The stored images changed: read every cover again on the next rebuild */
    public forgetCovers(): void {
        for (const { url } of this.loadedCovers.values()) releaseCover(url);
        this.loadedCovers.clear();
    }

    /** Opens the page in the view picked last time; call before `build()` */
    public async restoreViewMode(): Promise<void> {
        this.showViewMode(await getLibraryViewMode() ?? 'list');
    }

    /** The view the user picked: shown now and remembered for next time */
    public setGridViewMode(newViewMode: LibraryViewMode): void {
        this.showViewMode(newViewMode);
        void setLibraryViewMode(newViewMode);
    }

    private showViewMode(newViewMode: LibraryViewMode): void {
        const buttons = document.querySelectorAll<HTMLButtonElement>('.viewMode-toggle');
        const currentButtonSelected = document.querySelector<HTMLButtonElement>(newViewMode === 'list' ? "#library-entries-ViewMode-list" : "#library-entries-ViewMode-grid");

        if (!currentButtonSelected) return;
        
        // toggle button
        buttons.forEach(button => {
            if (button !== currentButtonSelected) {
                button.ariaPressed = 'false';
                button.dataset.active_view_mode = 'false';
            } else {
                button.ariaPressed = 'true';
                button.dataset.active_view_mode = 'true';
            }
        });
        this.viewMode = newViewMode;

        document.body.dataset.listMode = this.viewMode === 'list' ? 'true' : 'false';
    }

    private buildFeedAll() {
        // the old entries are gone: stop waiting on their covers
        this.coverObserver.disconnect();
        this.pendingCovers.clear();
        this.controls.clear();

        const docFragment = document.createDocumentFragment();

        for (const entry of Object.values(this.AllHermidata)) {
            const built = this.tryBuildEntry(entry);
            if (built) docFragment.appendChild(built);
        }

        this.AllHermidataContainer?.replaceChildren(docFragment);

    }
    /** One broken item is left out instead of stopping the whole library from showing */
    private tryBuildEntry(entry: Hermidata): HTMLDivElement | null {
        try {
            return this.buildEntry(new HermidataModel(entry));
        } catch (error) {
            logConsoleError(`[Library] Left out an item that could not be shown: ${entry?.id}`, error);
            return null;
        }
    }
    private buildEntry(entry: HermidataModel): HTMLDivElement {
        // item container
        const container = this.buildEntryContainer(entry);
        
        // site
        const site = this.buildSite(entry);

        // image
        const img = this.buildImage(entry);
        
        // novel Type
        const novelType = this.buildNovelType(entry);

        // title
        const title = this.buildTitle(entry);

        // chapter
        const chapter = this.buildChapter(entry);

        // date
        const date = this.buildDate(entry);

        // checkMark
        const checkbox = this.buildCheckbox(entry.title);

        // append
        container.append(site, img, novelType, title, chapter, date, checkbox.container);
        this.controls.set(entry.id, { checkbox: checkbox.input, title });

        // return
        return container;
    }
    private buildEntryContainer(entry: Hermidata): HTMLDivElement {
        const container = document.createElement('div');
        container.className = 'hermidata-item';
        container.dataset.id = entry.id;
        container.dataset.viewMode = this.viewMode;
        container.ariaHidden = 'false';

        // the selection checkbox is revealed on hover / focus by CSS ( library/feed.css )
        // ctrl / cmd / shift and the middle button open the item elsewhere, like they do on a link
        const open = (e: MouseEvent) => openLink(overviewPath(entry.id), clickLocation(e));
        container.addEventListener('click', open);
        container.addEventListener('auxclick', (e) => { if (e.button === 1) void open(e); });

        return container;
    }
    private buildImage(entry: HermidataModel): HTMLImageElement {
        const img = document.createElement('img');

        img.className = "hermidata-item-image"
        img.sizes = "150x190";
        img.alt = `${entry.title} Image`;

        const loaded = this.loadedCovers.get(entry.id);
        if (loaded?.source === coverSource(entry)) {
            this.showCover(img, loaded.url);
            return img;
        }

        // the cover itself loads once the entry is near the screen ( filtered out entries are not shown, so they wait )
        this.pendingCovers.set(img, entry);
        this.coverObserver.observe(img);

        return img;
    }
    private loadCoversInView(entries: IntersectionObserverEntry[]): void {
        for (const { target, isIntersecting } of entries) {
            if (!isIntersecting) continue;
            const img = target as HTMLImageElement;
            const entry = this.pendingCovers.get(img);
            this.coverObserver.unobserve(img);
            this.pendingCovers.delete(img);
            if (entry) void this.loadCover(img, entry);
        }
    }
    private async loadCover(img: HTMLImageElement, entry: HermidataModel): Promise<void> {
        const url = await entry.getDisplayImageUrl();
        const previous = this.loadedCovers.get(entry.id);
        if (previous && previous.url !== url) releaseCover(previous.url);
        this.loadedCovers.set(entry.id, { source: coverSource(entry), url });

        this.showCover(img, url);
    }
    private showCover(img: HTMLImageElement, url: string): void {
        img.addEventListener('load', () => this.calculateImageRatio(img), { once: true });
        img.addEventListener('error', () => {
            console.warn('Image failed to load:', img.src);
            this.calculateImageRatio(img);
        }, { once: true });

        img.src = url;
    }
    private buildTitle(entry: Hermidata): HTMLAnchorElement {
        // a real link: focusable, announced as a link, opened with Enter and by the browser itself
        // ( a new tab on ctrl / middle click ). The entry's own click handler stays out of it.
        const title = document.createElement('a');
        title.className = "hermidata-item-title";
        title.href = overviewPath(entry.id);
        title.addEventListener('click', (e) => e.stopPropagation());
        title.addEventListener('auxclick', (e) => e.stopPropagation());

        title.textContent = entry.title;

        return title;
    }
    private buildSite(entry: Hermidata): HTMLDivElement {

        const siteContainer = document.createElement('div');
        siteContainer.className = "hermidata-item-site-container";

        const site = document.createElement('div');
        site.className = "hermidata-item-site";

        site.textContent = entry.meta.altSources.join(', ') || entry.source;

        siteContainer.appendChild(site);

        return siteContainer;
    }
    private buildChapter(entry: HermidataModel): HTMLDivElement {
        const chapter = document.createElement('div');
        chapter.className = "hermidata-item-chapter";

        chapter.textContent = `Ch. ${entry.GetLatestReadChapter()}`;

        return chapter;
    }
    private buildDate(entry: HermidataModel): HTMLDivElement {
        const date = document.createElement('div');
        date.className = "hermidata-item-date";
        const lastActivity = lastActivityIso(entry);
        date.textContent = lastActivity ? this.getTimeAgo(lastActivity) : 'Unknown date';

        return date;
    }
    private buildNovelType(entry: HermidataModel): HTMLDivElement {
        // container
        const container = document.createElement('div');
        container.className = "hermidata-item-novelType-container";

        // svg
        const svg = this.buildNovelTypeSVG(entry);

        // Novel Type
        const type = this.buildInnerNovelType(entry);

        // append
        container.append(svg, type);

        // return
        return container;
    }
    private buildNovelTypeSVG(entry: HermidataModel): SVGSVGElement {
        const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
        svg.setAttribute('class', 'hermidata-item-novelType-svg');
        svg.setAttribute('aria-hidden', 'true');
        svg.setAttribute('width', '25px');
        svg.setAttribute('height', '25px');
        // viewBox lets CSS scale the dot without clipping the circle
        svg.setAttribute('viewBox', '0 0 24 24');

        const circle = this.buildNovelTypeCircle(entry);

        svg.appendChild(circle);

        return svg;
    }
    private buildNovelTypeCircle(entry: HermidataModel): SVGCircleElement {
        const color = this.getColorBasedOnNovelType(entry);

        const radius = 10;
        const centerPosition = 12;

        const circle = document.createElementNS('http://www.w3.org/2000/svg', 'circle');

        circle.setAttribute('class', 'hermidata-item-novelType-circle');
        circle.setAttribute('cx', String(centerPosition));
        circle.setAttribute('cy', String(centerPosition));
        circle.setAttribute('r', String(radius));
        circle.setAttribute('fill', color);

        return circle;
    }
    private getColorBasedOnNovelType(entry: HermidataModel): string {
        switch (entry.novelType) {
            case 'Manga':
                return '#ff8a00'; // orange
            case 'Manhwa':
                return '#3429cf'; // blue
            case 'Manhua':
                return '#48ce44'; // green
            case 'Webnovel':
                return '#e94427'; // red
            case 'Novel':
                return '#c9db22'; // yellow
            case 'OneShot':
                return '#5e00ca'; // purple
            case 'Anime':
                return '#c52bb1'; // pink
            case 'TV-Series':
                return '#6d4a2e'; // brown
            default:
                return '#ff8a00';
        }
    }
    private buildInnerNovelType(entry: HermidataModel): HTMLParagraphElement {
        const novelType = document.createElement('p');
        novelType.className = "hermidata-item-novelType";

        novelType.textContent = entry.novelType;

        return novelType;
    }
    private buildCheckbox(title: string): { container: HTMLDivElement; input: HTMLInputElement } {
        const checkboxContainer = document.createElement('div');
        checkboxContainer.className = "hermidata-item-checkbox-container";

        const invisibleContainer = document.createElement('div');
        invisibleContainer.className = "hermidata-item-checkbox-invisible-container";

        const checkbox = document.createElement('input');
        checkbox.className = "hermidata-item-checkbox";

        checkbox.type = "checkbox";
        checkbox.checked = false;
        checkbox.ariaChecked = 'false';
        checkbox.setAttribute('aria-label', `Select ${title}`);

        checkbox.addEventListener('click', (e) => e.stopPropagation());

        invisibleContainer.appendChild(checkbox);
        checkboxContainer.appendChild(invisibleContainer);

        return { container: checkboxContainer, input: checkbox };
    }
}

/** What the cover of an entry is made from: unchanged, the one already loaded is still right */
function coverSource(entry: HermidataModel): string {
    return JSON.stringify([entry.meta.image, entry.GetLatestRssFeed()?.image]);
}

/** Frees the memory behind an object URL; a web address needs nothing */
function releaseCover(url: string): void {
    if (url.startsWith('blob:')) URL.revokeObjectURL(url);
}

function overviewPath(id: string): string {
    return './Overview.html#/id/' + id;
}

/** Where a click opens a link: the same keys and button a browser uses for links */
export function clickLocation(e: Pick<MouseEvent, 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey'>): 'newTab' | 'newWindow' | 'sameTab' {
    if (e.shiftKey) return 'newWindow';
    return e.button === 1 || e.ctrlKey || e.metaKey ? 'newTab' : 'sameTab';
}

/** When the item last changed: its newest feed fetch, else its own update; null when neither is a date */
export function lastActivityIso(entry: HermidataModel): string | null {
    const latestFeed = HermidataModel.GetLatestRssFeed(entry.rss, "lastFetched");
    const date = [latestFeed?.lastFetched, entry.meta?.updated]
        .map(value => value ? new Date(value) : null)
        .find(candidate => candidate && !Number.isNaN(candidate.getTime()));
    return date?.toISOString() ?? null;
}
