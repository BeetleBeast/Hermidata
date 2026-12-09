import { generateBookmarkId } from "../utils/StringOutput";
import type { AllSortsType, AnyNovelStatus, AnyNovelType, AnyReadStatus, Bookmark, FilterClassName, FilterName, Hermidata, NormalSortsType, NovelStatus, NovelType, ReadStatus, RelatedWorkType } from "../types";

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
