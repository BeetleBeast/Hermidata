import { generateBookmarkId } from "../utils/StringOutput";
import type { AllSortsType, AnyNovelStatus, AnyNovelType, AnyReadStatus, Bookmark, FilterClassName, FilterName, Hermidata, NormalSortsType, NovelStatus, NovelType, ReadStatus, RelatedWorkType } from "../types";
import type { GuideStep } from "../types/popup";

export const HERMIDATA_VERSION = 13;


// Default arrays — used to seed settings on first install
export const DEFAULT_NOVEL_TYPES: NovelType[] = ['Manga', 'Manhwa', 'Manhua', 'Novel', 'Webnovel', 'Anime', "TV-Series"];
export const DEFAULT_NOVEL_STATUSES: NovelStatus[] = ['Ongoing', 'Completed', 'Hiatus', 'Canceled'];
export const DEFAULT_READ_STATUSES: ReadStatus[] = ['Viewing', 'Finished', 'On-hold', 'Dropped', 'Planned'];


// hardcoded default tags
export const DEFAULT_TAGS: string[] = [
    'Action', 'Romance', 'Comedy', 'Drama', 'Slice of Life', 'Adventure', 'Parody', 'Magic',
    'Fantasy', 'Mystery', 'Thriller', 'Horror', 'Sci-Fi', 'Historical', 'Supernatural', 
    'Ecchi', 'Harem', 'Hentai',
    'Seinen', 'Shoujo', 'Shoujoai', 'Shounen', 'Shounenai', 'Josei', 'Yaoi', 'Yuri',
    'Isekai', 'Mecha', 'Demons', 'Ghosts', 'Vampire', 'Psychological', 'Super Power', 
];

// [ back-end, [front-end, default state] ]
export const CONTENT_RATING_MAP: Array<[string, string, boolean]> = new Array(
    ['G', 'Safe', true],
    ['PG', 'Suggestive', true],
    ['R', 'Erotica', false],
    ['NR', 'Pornographic', false],
);

export const CONTENT_RATING = ['Safe', 'Suggestive', 'Erotica', 'Pornographic'];

/** What a related title is called on the detail page, in the order the type picker and the list show them */
export const RELATED_WORK_LABELS: Record<RelatedWorkType, string> = {
    mainStory: 'Main story',
    prequel: 'Prequel',
    sequel: 'Sequel',
    sideStory: 'Side story',
    spinOff: 'Spin-off',
    reRelease: 'Re-release',
    summary: 'Summary',
};

export const DEMOGRAPHIC_TAGS: string[] = [
    'Seinen', 'Josei', 'Shoujo', 'Yaoi', 'Shounen', 'Shoujoai', 'Shounenai'
];

// hardcoded default tag colours in hex | <tag, hex colour>
// hardcoded default tag colours in hex | <tag, hex colour>
export const DEFAULT_TAG_COLOURS: Record<string, string> = {
    'Action': '#E74C3C',           // Red
    'Romance': '#E91E63',          // Pink
    'Comedy': '#FFC107',           // Amber
    'Drama': '#9C27B0',            // Purple
    'Slice of Life': '#4CAF50',    // Green
    'Adventure': '#FF9800',        // Orange
    'Parody': '#FFD54F',           // Light Yellow
    'Magic': '#9C27B0',            // Purple
    'Fantasy': '#673AB7',          // Deep Purple
    'Mystery': '#607D8B',          // Blue Grey
    'Thriller': '#424242',         // Dark Grey
    'Horror': '#B71C1C',           // Dark Red
    'Sci-Fi': '#00BCD4',           // Cyan
    'Historical': '#8D6E63',       // Brown
    'Supernatural': '#7B1FA2',     // Dark Purple
    
    'Ecchi': '#F48FB1',            // Light Pink
    'Harem': '#EC407A',            // Hot Pink
    'Hentai': '#C2185B',           // Dark Pink
    'Seinen': '#455A64',           // Dark Blue Grey
    'Shoujo': '#F06292',           // Rose Pink
    'Shoujoai': '#F8BBD0',         // Soft Pink
    'Shounen': '#FF5722',          // Deep Orange
    'Shounenai': '#64B5F6',        // Light Blue
    'Josei': '#BA68C8',            // Medium Purple
    'Yaoi': '#5C6BC0',             // Indigo
    'Yuri': '#FF80AB',             // Pink Accent
    'Isekai': '#26C6DA',           // Light Cyan
    'Mecha': '#78909C',            // Grey Blue
    'Demons': '#6A1B9A',           // Dark Magenta
    'Ghosts': '#E0E0E0',           // Light Grey
    'Vampire': '#880E4F',          // Dark Maroon
    'Psychological': '#5D4037',    // Deep Brown
    'Super Power': '#1976D2',      // Blue
}

// RSS mode

export const AllSorts: AllSortsType[] = ['Alphabet', 'Novel-Type', 'Recently-Added', 'Latest-Updates']
/** The RSS list always has exactly one active sort, this one until the user picks another */
export const DEFAULT_SORT: NormalSortsType = 'Alphabet'
export const REVERSED_SUFFIX = ' (reversed)'

export const filterClassName: FilterClassName = {
    Sort: 'filter-sort',
    Type: 'filter-type', 
    Status: 'filter-status', 
    NovelStatus: 'filter-novel-status',
    Source: 'filter-source', 
    Tag: 'filter-tag', 
    Date: 'filter-date'
}
export const filterName: FilterName = {
    Sort: 'Sort',
    Type: 'Type', 
    Status: 'Read-Status', 
    NovelStatus: 'Novel-Status',
    Source: 'Source', 
    Tag: 'Tag', 
    Date: 'Date'
}


export const makeDefaultHermidata = (type: AnyNovelType, status: AnyReadStatus, novelStatus: AnyNovelStatus): Hermidata => ({
    version: HERMIDATA_VERSION,
    id: '',
    title: '',
    novelType: type,
    source: '',
    chapter: {
        bookmarks: {
            [generateBookmarkId('Primary')]: makeDefaultBookmark(status)
        },
        latest: 0,
        lastChecked: new Date().toISOString(),
        revisitingCount: 0,
        bookmarkInUse: generateBookmarkId('Primary'),
        releaseSchedule: "Unknown",
    },
    rss: [],
    import: null,
    titleTrimming: { type: 'default' },
    meta: {
        tags: [],
        notes: '',
        added: new Date().toISOString(),
        updated: new Date().toISOString(),
        altSources: [],
        altTitles: [],
        originalRelease: null,
        novelStatus: novelStatus,
        contentRating: "Safe",
        contentWarnings: [],
        starRating: 5.0,
        image: { kind: 'url', url: '../../../assets/icon/icon48.png' },
        readingQueue: false,
        relations: "None",
    }
});
export const makeDefaultBookmark = (AnyReadStatus: AnyReadStatus = 'Viewing', currentChapter: number = 0, history: { chapter: number, at: string }[] = [], notes: string = ''): Bookmark => ({
    version: 6,
    id: generateBookmarkId('Primary'),
    current: currentChapter,
    history: history,
    label: 'Primary',
    color: '#5979d6',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    lastUsedAt: new Date().toISOString(),
    note: notes,
    isPrimary: true,
    readStatus: AnyReadStatus,
    scrollPosition: 0,
    url: ''
});

/** The stops of the popup guide, in order. A step with `press` waits for that button; the others have Next */
export const GUIDE_STEPS: GuideStep[] = [
    { view: 'classic', targets: ['#title', '.chapter-container'], anchor: '.chapter-container', side: 'right', title: 'Title and chapter',
        text: 'Hermidata reads these from the page you are on. Correct them here if it guessed wrong.' },
    { view: 'classic', targets: ['#Type', '#status', '#NovelStatus'], side: 'below', title: 'Type and status',
        text: 'Say what it is, where you are with it, and whether the story is still being released.' },
    { view: 'classic', targets: ['.table-1-container'], side: 'above', title: 'Tags and notes',
        text: 'Both are optional. Tags help you filter the Library later, notes are for anything you want to remember.' },

    // markers
    { view: 'classic', targets: ['#openBookmarkMenu'], press: '#openBookmarkMenu', side: 'right', title: 'Markers',
        text: 'A marker keeps your place in a story. Press the marker button to open them.' },
    { view: 'classic', panel: 'menu', targets: ['.bookmarkMenu'], anchor: '#bookmark-menu', side: 'right', title: 'Your markers',
        text: 'Each marker keeps its own chapter. Press one to use it: the chapter field shows where it is, and Save moves it on. “Primary” is always there.' },
    { view: 'classic', panel: 'menu', targets: ['#addNewBookmarkBtn-Menu'], press: '#addNewBookmarkBtn-Menu', anchor: '#bookmark-menu', side: 'right', title: 'Add a marker',
        text: 'Handy for a reread. Press Add Marker.' },
    { view: 'classic', panel: 'add', practice: ['marker-form'], targets: ['#bookmarkLabelInput', '#bookmarkChapterContainer'], anchor: '#bookmark-add-marker', side: 'right', title: 'Name it',
        text: 'A name, a chapter, a note if you like and a colour. We filled in an example.' },
    { view: 'classic', panel: 'add', practice: ['marker-form'], targets: ['#saveBookmarkBtn'], press: '#saveBookmarkBtn', anchor: '#bookmark-add-marker', side: 'right', title: 'Keep it',
        text: 'Press Add Marker. This is practice, so nothing is stored.' },
    { view: 'classic', panel: 'menu', practice: ['marker'], targets: ['.bookmarkMenu', '.bookmarkMenuBtn'], press: '.bookmarkMenuBtn', anchor: '#bookmark-menu', side: 'right',
        title: 'There it is', text: '“Reread” joined the list. Press Marker Manager to change your markers.' },
    { view: 'classic', panel: 'manager', practice: ['marker'], targets: ['#bookmarkMenuManager'], anchor: '#bookmark-manager', side: 'right', title: 'Marker manager',
        text: 'Type over a name to rename it, press its icon for another colour, or remove it. “Primary” stays. Here it is only shown, not changed.' },
    { view: 'classic', panel: 'manager', practice: ['marker'], targets: ['#cancelBookmarkMenuBtn'], press: '#cancelBookmarkMenuBtn', anchor: '#bookmark-manager', side: 'right', title: 'Close it',
        text: 'Press × to close the manager.' },

    // saving
    { view: 'classic', targets: ['#save'], side: 'above', title: 'Save',
        text: 'Saves this page to your library. When you already saved this story, it updates that item with the new chapter.' },
    { view: 'classic', practice: ['same-title'], targets: ['#saveSeparate'], side: 'above', title: 'Save as separate item',
        text: 'Two different stories can share a title, like a novel and its manga, or two series with the same name. '
            + 'Save would then update the story you already have. This button keeps that one as it is and adds this page as a new item. '
            + 'It only shows up when a saved item has the same title.' },

    // RSS
    { view: 'classic', targets: ['#HDRssBtn'], press: '#HDRssBtn', side: 'below', title: 'RSS',
        text: 'New chapters are followed here. Press RSS.' },
    { view: 'rss', practice: ['feed-found'], targets: ['#subscribeBtn'], side: 'below', title: 'Subscribe',
        text: 'Lights up when the site has a feed to follow. Subscribing tells you when a new chapter is out.' },
    { view: 'rss', practice: ['feed'], targets: ['#RSS-Notification'], side: 'below', title: 'Notifications',
        text: 'New chapters of what you follow show up here. This one is an example.' },
    { view: 'rss', practice: ['feed'], targets: ['#sort-RSS-entries', '#All-RSS-entries'], side: 'below', title: 'All saved items',
        text: 'Everything you saved, with how far you are. Search by name or narrow the list down with filter. '
            + 'Right-click an item to copy its title, clear its notification or unsubscribe.' },
    { view: 'rss', practice: ['feed'], targets: ['#clear-notifications', '#openLibraryBtn', '#RSS-sync-Manual'], side: 'above', title: 'The bottom row',
        text: 'Clear notifications marks the new chapters as seen. Open Library page shows your whole collection on its own page. '
            + 'Feeds are checked on their own; Manual sync checks them right now.' },
    { view: 'rss', practice: ['feed'], targets: ['#HDClassicBtn'], press: '#HDClassicBtn', side: 'below', title: 'Back to Classic',
        text: 'Press Classic to go back.' },

    { view: 'classic', targets: ['.openSettings'], side: 'left', title: 'Settings',
        text: 'Change how Hermidata behaves. Under Extension Behavior you can run this guide again.' },
];

/** Asked before the popup guide starts */
export const GUIDE_QUESTION = {
    title: 'Do you want to start a guide?',
    text: 'You press some of the buttons yourself, on made-up data, so nothing is saved. You can also start it later from Settings.',
};

/** The made-up marker the popup guide adds to the list */
export const makePracticeMarker = (): Bookmark => ({
    ...makeDefaultBookmark('Viewing', 3, [{ chapter: 3, at: new Date().toISOString() }]),
    id: 'guide-practice-marker',
    label: 'Reread',
    color: '#c98bdb',
    isPrimary: false,
});

/** The made-up item of the popup guide, with a chapter waiting in its feed */
export const makePracticeItem = (): Hermidata => {
    const item = makeDefaultHermidata('Manga', 'Viewing', 'Ongoing');
    const marker = item.chapter.bookmarks[item.chapter.bookmarkInUse];
    const released = new Date();
    marker.current = 46;
    item.id = 'guide-practice-item';
    item.title = 'Example story';
    item.source = 'example.com';
    item.chapter.latest = 48;
    item.rss = [{
        id: 'guide-practice-feed',
        title: 'Example story',
        url: 'https://example.com/feed',
        image: null,
        domain: 'example.com',
        lastFetched: released.toISOString(),
        latestItem: {
            id: 'guide-practice-chapter',
            rawTitle: 'Example story chapter 48',
            title: 'Example story',
            link: 'https://example.com/chapter-48',
            chapter: 48,
            pubDate: released,
            guid: 'guide-practice-chapter',
        },
    }];
    return item;
};
