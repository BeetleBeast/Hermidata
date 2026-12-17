import type { HermidataModel } from "../utils/HermidataSelector";
import type { allOlderHermidata } from "./oldVersions";

/**
 * @fileoverview Types
 * - RegexConfig is a oject definition for regex patterns used in the TrimTitle class
 */
export type RegexConfig = {
    chapterRemoveRegexV3: RegExp,
    chapterRegex: RegExp,
    readRegex: RegExp,
    junkRegex: RegExp,
    siteNameRegex: RegExp,
    flexibleSiteNameRegex: RegExp,
    cleanTitleKeywordEnd: RegExp,
    cleanTitleKeywordStart: RegExp,
    stripReadOnline: RegExp,
    trailingJunkRegex: RegExp,
    trailingBareKeywordRegex: RegExp,
    cjkChapterRegex: RegExp,
    watchWordRegex: RegExp,
    streamingPhraseRegex: RegExp,
    streamingSitePrefixRegex: RegExp,
    leadingWatchRegex: RegExp
}
/**
 * @fileoverview Types
 * - TrimmedTitle is a oject definition for trimmed title
 */
export type TrimmedTitle = {
    title: string,
    note?: string
}

// Hardcoded defaults — used for autocomplete and initial settings
export type NovelType =  'Manga' | 'Manhwa' | 'Manhua' | 'Novel' | 'Webnovel' | 'Anime' | "TV-Series";
export type NovelStatus = 'Ongoing' | 'Completed' | 'Hiatus' | 'Canceled';
export type ReadStatus = 'Viewing' | 'Finished' | 'On-hold' | 'Dropped' | 'Planned';
export type HermidataImageSource =
    | { kind: 'url'; url: string }
    | { kind: 'stored'; id: string };

// Extended versions — what you actually use at runtime
// Allows user-defined values while keeping autocomplete on the defaults
export type AnyNovelType = NovelType  | (string & {});
export type AnyReadStatus = ReadStatus | (string & {});
export type AnyNovelStatus = NovelStatus | (string & {});

export type ContentRating = 'Safe' | 'Suggestive' | 'Erotica' | 'Pornographic';

export type ContentWarning = 'Nudity' | 'Violence' | 'Sex' | 'Language' | 'Mild Violence' | 'Mild Language' | 'Gore'
    | 'SA' | 'Abuse' | 'Incest' | 'Kidnapping' | 'Abortion' | 'Suicide' | 'Pregnancy' | 'Mental Illness' | 'Classism' | 'Racism' | 'Sexism'
    | 'Hateful Language' | 'Transphobia' | 'Homophobia' | 'Swears' | 'Murder' | 'Animal cruelty' | 'Self-harm' | 'Death' | 'childbirth'
    | 'Miscarriages' | 'Blood' | 'Ableism' | 'Racism' | 'misogyny' | 'Sexism' | 'pedophilia' | 'Child abuse' | 'heterosexism' | (string & {}); // Custom content warning

export type ReleaseSchedule = 'Once' | 'Daily' | 'Weekly' | 'Monthly' | 'Yearly' | 'Irregular' | 'Unknown';

/**
 * Where a title sits in the story of its related titles ( a link `{ type: 'sequel', id: B }`: B is a sequel ).
 * It describes the title itself, so every related title lists B with the same type. The medium is not part of it:
 * a novel and its manga are both the main story, told apart by their `novelType`. A `reRelease` is a story of the
 * group published again, reprinted or remade.
 */
export type RelatedWorkType = 'mainStory' | 'prequel' | 'sequel' | 'sideStory' | 'spinOff' | 'reRelease' | 'summary';

export type RelatedWork = {
    type: RelatedWorkType;
    id: string;
}

export type Relation = {
    series?: { // optional: an item can be related to others without being part of a series
        seriesId: string;
        position: number;
    },
    relatedWorks: RelatedWork[]
}

/** A title of a related group as the detail page shows it */
export type RelatedEntry = {
    type: RelatedWorkType;
    entry: Hermidata;
}

/** The type of every title in a related group, by id */
export type RelatedRoles = Record<string, RelatedWorkType>;

export interface Bookmark { // new
    version: number;
	id: string;
	current: number;
	history: {
        chapter: number;
        at: string;  // timestamp (ISO 8601)
    }[];
    readStatus: AnyReadStatus;
	label: string; // "favorite scene", "reread from here", "primary"
	note?: string; // Optional note about why you bookmarked createdAt: string;
	color: string; // hex rgb for visual distinction
	createdAt: string;
	updatedAt: string;
    lastUsedAt: string;
	isPrimary: boolean; // only one can be primary
    scrollPosition: number;
    url: string;
}

/**
 * A title pinned to a position of the automatic reading list.
 * Nothing about the position is stored as a number: it is the count of `ahead` titles still in the list,
 * so the pin moves up by itself as those titles are read.
 * It is spent once the title is read past `from`.
 */
export interface ReadingPin {
    /** Ids of the automatic titles that were above the pin when it was set */
    /** readonly keeps it out of StringListFieldPath, which is only for lists the model merges */
    ahead: readonly string[];
    /** Chapter of the marker in use when pinned; -1 when nothing was read yet */
    from: number;
}

export interface ReadingQueue {
    readNext: boolean; // true if it is the first in the queue
    priority: number; // 1-10
    queueIndex: number;
    /** Present when the title is pinned in the automatic reading list */
    pin?: ReadingPin;
    /** True when this only holds a priority or pin for the automatic list; the title is not in the manual queue */
    autoOnly?: boolean;
}

export type ReadingQueuePriorityBand = 'High' | 'Medium' | 'Low';

export interface Hermidata {
    version: number;
    id: string;
    title: string;
    novelType: AnyNovelType;
    source: string;
    chapter: {
        latest: number;
        lastChecked: string;
        bookmarks: Record<string, Bookmark>; // Multiple saved positions
        revisitingCount: number; // How many times you've re-read
        bookmarkInUse: string;
        releaseSchedule: ReleaseSchedule; // calculated from chapter history
    };
    rss: Feed[];
    import: string | null;
    titleTrimming: { type: 'default' } | { type: 'custom'; rule: string };
    meta: {
        tags: string[];

        contentRating: ContentRating;
        contentWarnings: ContentWarning[];
        starRating: number;
        image: HermidataImageSource;
        author?: string; // optional
        language?: string; // optional
        translator?: string; // optional

        readingQueue: ReadingQueue | false; // false if not in queue

        relations: Relation | 'None';

        notes: string;
        added: string;
        updated: string;
        altSources: string[];
        altTitles: string[];
        originalRelease: string | null;
        novelStatus: AnyNovelStatus;
        /** Result of the online alt-title lookup; absent until the lookup has run */
        external?: ExternalMatch;
    };
}

/*
need to add:

image [x]
version [x]
starRating [x]
contentRating [x]
author [x]
language [x]

*/

export type HermidataDateType = 'added' | 'updated' | 'originalRelease';
export type HermidataSortType = 'pubDate';


export type AllHermidata = Record<string, Hermidata>;

export type ExternalSource = 'anilist' | 'mangaupdates';
export type ExternalLookupStatus = 'matched' | 'none' | 'ambiguous' | 'error';
/** What the online alt-title lookup found for an item; only a match carries the server's series id */
export type ExternalMatch =
    | { status: 'matched'; source: ExternalSource; id: string; checkedAt: string }
    | { status: Exclude<ExternalLookupStatus, 'matched'>; checkedAt: string };



export type AltCheck = {
    needAltTitle: boolean;
    reason: string;
    existingKey?: undefined;
    similarity?: undefined;
    relatedKey?: undefined;
    relatedTitle?: undefined;
} | {
    needAltTitle: boolean;
    reason: string;
    existingKey: string;
    similarity?: undefined;
    relatedKey?: undefined;
    relatedTitle?: undefined;
} | {
    needAltTitle: boolean;
    reason: string;
    similarity: number;
    relatedKey: string | null;
    relatedTitle: string | null;
    existingKey?: undefined;
}

/** What the current page tells us about the item being read */
export type ItemResolveInput = {
    title: string;
    url: string;
};

export type ScoredCandidate = {
    item: Hermidata;
    score: number; // 0-1, weighted from url, title and host similarity
    exactUrl: boolean; // a marker url points at the same series page
};

/** Outcome of matching the current page against saved items with the same title */
export type ItemResolution =
    | { kind: 'none' }
    | { kind: 'match'; item: Hermidata; candidates: ScoredCandidate[] }
    | { kind: 'ambiguous'; candidates: ScoredCandidate[] };

/**
 * How sure we are that the page is the matched item
 * - exact: the item has a marker on this very series page
 * - likely: a similar page on a site the item is known from
 * - unsure: only the title matches ( e.g. a site the item was never saved from )
 */
export type MatchConfidence = 'exact' | 'likely' | 'unsure';

/**
 * How prominent "Save as separate item" is, from how sure the popup is that this page is the saved item
 * - hidden: no saved item has this title
 * - subtle: the page is clearly the saved item, the option stays reachable but nearly out of sight
 * - visible: matched, but not for certain
 * - primary: the user said the page is none of the saved items, so a separate item is the likely save
 */
export type SeparateProminence = 'hidden' | 'subtle' | 'visible' | 'primary';

export type SeparateProminenceState = {
    hasSameTitled: boolean; // a saved item matched, or several did
    declinedAll: boolean; // the user picked "None of these" in the chooser
    exactMatch: boolean; // the matched item has a marker on this series page
    typeChanged: boolean; // the Type in the form differs from the matched item's
};

export type InputArrayType = [string, AnyNovelType, number, string, AnyReadStatus, string, string[], string]
/** One sheet row, columns A to I; the last one ( I ) is the item's id, so a row is found even when another item has the same title */
export type InputArraySheetType = [string, AnyNovelType, number, string, AnyReadStatus, string, string, string, string]



export type AllFeeds = Record<string, Feed>;

// Feed has single item
export type Feed = {
    id: string, // same As RawFeedId
    title: string,
    url: string,
    image: null | string,
    domain: string,
    lastFetched: null | string, // Date when last fetched
    latestItem: FeedItem
    lastBuildDate?: null | Date,
    /** what the user dismissed; synced, unlike latestItem. See shared/utils/Unread.ts */
    seen?: SeenMarker;
}
/** The newest release the user dismissed ( cleared ) for one feed */
export type SeenMarker = {
    /** null when the item title had no chapter number */
    chapter: number | null;
    link: string;
    /** ISO date */
    pubDate: string;
}
// raw feed has multiple items
export type RawFeed = {
    id: string, // based on main Title
    title: string,
    url: string,
    domain: string,
    lastFetched: string,
    lastBuildDate: Date,
    image: string,
    latestItem: FeedItem,
    lastToken: string | null,
    /** HTTP validators from the last fetch, sent back as If-None-Match / If-Modified-Since */
    etag?: string | null,
    lastModified?: string | null,
}

export type FeedItem = {
    id: string, // based on title + link
    rawTitle: string, // the title as it appears in the feed
    title: string,
    link: string,
    chapter: number,
    pubDate: Date,
    guid: string
}

/** Extra info a feed carries; applied to the matching Hermidata's meta, not stored on the feed */
export type FeedExtras = {
    author?: string,
    categories?: string[],
    image?: string
}
/** A feed link the content script found on a page; the background fetches it */
export type DetectedFeed = {
    title: string;
    /** the feed's own address, never a chapter link */
    url: string;
    domain: string;
}
/** HTTP validators of a feed, sent back as If-None-Match / If-Modified-Since */
export type FeedHttpMeta = {
    etag: string | null;
    lastModified: string | null;
}
export type FeedFetchResult =
    | { status: 'unchanged' }
    /** httpStatus is absent when no answer came ( network error, still rate limited after retries ) */
    | { status: 'failed'; httpStatus?: number; /** what a 429 asked for ( Retry-After ) */ retryAfterMs?: number }
    | { status: 'ok'; text: string; meta: FeedHttpMeta };
/**
 * An item the MangaUpdates step has work for.
 * - a feed to link: seriesId is null until it is searched on MangaUpdates
 * - coverOnly: it has the feed already ( seriesId is in the feed address ) and still no image: only its cover is fetched
 */
export type MangaUpdatesFeedCandidate = {
    item: Hermidata;
    seriesId: string | null;
    coverOnly?: boolean;
}
/** Which items get a MangaUpdates feed this check, and how many were left out and why */
export type MangaUpdatesFeedScan = {
    candidates: MangaUpdatesFeedCandidate[];
    /** already linked, but with no image: their cover is fetched after the feeds are linked */
    coverOnly: MangaUpdatesFeedCandidate[];
    /** already have one */
    linked: number;
    unsubscribed: number;
    /** the alt-title lookup has no match for them ( not run, no match, ambiguous ) */
    notMatched: number;
    /** tried lately without success ( no match, or the feed would not link ): left alone for a while */
    waiting: number;
}
/** What became of the title's cover when its feed was linked: filled in from MangaUpdates, left alone because it has an image, or none found */
export type MangaUpdatesCoverResult = 'set' | 'kept' | 'none';
/**
 * What linking one item's MangaUpdates feed came to.
 * - covered: the feed was linked before; only the cover was dealt with
 * - skipped: this item failed; it waits before it is tried again
 * - throttled: MangaUpdates asked us to slow down ( 429 ) or was too slow to answer; the batch ends and the clock pauses
 * - unavailable: MangaUpdates itself did not answer ( no answer, 403, 5xx ); the batch ends and the clock stops
 */
export type MangaUpdatesLinkOutcome =
    | { kind: 'linked'; rawFeed: RawFeed; cover: MangaUpdatesCoverResult }
    | { kind: 'covered'; cover: MangaUpdatesCoverResult }
    | { kind: 'skipped'; reason: string }
    | { kind: 'throttled'; reason: string; retryAfterMs?: number; /** the title waits too ( its search timed out ) */ itemWaits?: boolean }
    | { kind: 'unavailable'; reason: string };
/** Progress of linking MangaUpdates feeds, kept in storage.local for the settings page */
export type MangaUpdatesFeedProgress = {
    /** more batches follow */
    running: boolean;
    /** items that can have a feed: linked, left to link, and waiting */
    total: number;
    done: number;
    /** tried without success, tried again later */
    waiting: number;
    /** MangaUpdates did not answer; the next feed check tries again */
    unavailable: boolean;
    /** epoch ms when the last batch is expected to be done; null when nothing is running */
    etaAt: number | null;
    /** the real estimate is beyond the maximum shown */
    etaCapped: boolean;
    /** 1 = as planned; grows with 429s and slow batches ( see mangaUpdatesPace.ts ) */
    slowdown: number;
    /** epoch ms: the clock is paused until then to give MangaUpdates a rest ( it asked us to slow down, or was too slow to answer ) */
    pausedUntil: number | null;
    /** 429s in a row */
    throttleStreak: number;
    /** linked titles still to get a cover */
    coversLeft: number;
}
/** One row of the MangaUpdates feed summary in the background console */
export type MangaUpdatesLinkLog = {
    title: string;
    /** "linked", or "not linked: <why>" */
    result: string;
    /** the newest release in the feed, when linked */
    latest: string;
    /** what became of the cover, when linked */
    cover: MangaUpdatesCoverResult | '';
    url: string;
}
/** Channel level info of a feed */
export type FeedChannelInfo = {
    /** the site page the feed belongs to */
    link: string;
    image: string;
    lastBuildDate: Date | null;
}

export interface LatestValue {
    title: string;
    Type: AnyNovelType;
    Chapter: number;
    url: string;
    status: AnyReadStatus;
    novelStatuses: AnyNovelStatus;
    tagsArray: string[];
    notes: string;
    date: string;
}
export type PotentialSameHermidata = {
    result: {
        key: string,
        titleFound: string,
        titleGiven: string,
        score: number
    } | null,
    found: boolean,
    amountFound: number
}

export type CurrentTab = {
    currentChapter: number;
    pageTitle: string;
    url: string;
}

export type ShouldBlockReturn = {
    action: "skip" | "append";
}
export type ShouldReplaceReturn = {
    action: "replace";
    replacedURL: string | undefined;
    replaceID: string | undefined;
}
export type  ShouldReplaceOrBlockReturn = ShouldBlockReturn | ShouldReplaceReturn;
/** Whether the existing bookmark at this index is in another folder ( read status and type ) than the save */
export type ReadStatusChanged = (rowIndex: number) => boolean;


/**
 * Every dot-path inside T that ends at a string[].
 * Example: for HermidataModel, this produces "meta.tags" | "meta.altSources" | "meta.altTitles" | ...
 * (as tuples, e.g. ["meta", "tags"])
 */
export type StringListFieldPath<TRoot> = TRoot extends string[]
    ? []
    : TRoot extends object
        ? {
            [FieldName in Extract<keyof TRoot, string>]: [FieldName, ...StringListFieldPath<TRoot[FieldName]>]
        }[Extract<keyof TRoot, string>]
        : never;

/**
 * Given a root type and a path tuple into it, resolves the type found at that path.
 * Example: ValueAtPath<HermidataModel, ["meta", "tags"]> === string[]
 */
export type ValueAtPath<TRoot, TPath extends readonly PropertyKey[]> = TPath extends [infer FirstKey, ...infer RestKeys]
    ? FirstKey extends keyof TRoot
        ? RestKeys extends PropertyKey[]
            ? ValueAtPath<TRoot[FirstKey], RestKeys>
            : never
        : never
    : TRoot;


/* old versions */

export type migrationReturn = {
    result: allOlderHermidata,
    isMigratedSuccessfully: false
} | {
    result: Hermidata,
    isMigratedSuccessfully: true
}

export type Migration = (data: any) => any;

type Only<T, U> = T & {
    [K in Exclude<keyof U, keyof T>]?: never;
};

export type OnlyPlainHermidata = Only<Hermidata, HermidataModel>;
export type SaveTargetOptions = {
    allowedSendSHeet: boolean;
    allowedSendBookmark: boolean;
    /**
     * The values are the context menu defaults, not picked for this item ( its read status, type, tags and notes ):
     * on their own they change nothing, and a sheet row keeps its own
     */
    statusIsDefault?: boolean;
    /** The item's id before this save changed it ( a type change re-keys the item ): its sheet row is under that id */
    previousId?: string;
    /** The item's type before this save changed it: its browser bookmark is still in a folder of that type */
    previousType?: AnyNovelType;
};

/** The page behind a link: its address after redirects, and its title */
export type LinkPage = Pick<CurrentTab, 'pageTitle' | 'url'>;

export type LinkPageProblem = 'unavailable' | 'redirected' | 'not-a-page' | 'no-title';

/** What saving a link did. `unchanged`: the title is already in the library; a link never updates an item */
export type LinkSave = { hermidata: HermidataModel; outcome: 'added' | 'unchanged' };

export type SaveNovelResponse = true | { success: false; errors: string[] };

/** A save waiting for the running save of the same item; a newer call replaces its data */
export type QueuedNovelSave = {
    data: Hermidata;
    args: SaveTargetOptions;
    result: Promise<SaveNovelResponse>;
};

/** `title`: the library has this title; `chapter`: also at the chapter on the page */
export type TrackingState = 'untracked' | 'title' | 'chapter';

export interface PageTracking {
    state: TrackingState;
    /** Bookmark colour of the matching item */
    colour?: string;
}

/** Kept while the popup guide still has to be shown, with the step it is at: null until it was accepted */
export type PopupGuideState = { step: number | null };

export type GuideView = 'classic' | 'rss';
/** What the guide's text box shows: its words and the labels of its buttons */
export type GuideBubble = { title: string; text: string; count: string; hasBack: boolean; skip: string; next: string };
/** Where the explanation sits, seen from what it explains */
export type GuideSide = 'right' | 'left' | 'below' | 'above';
/** A marker window of the popup */
export type GuidePanel = 'menu' | 'add' | 'manager';
/** Made-up state the guide puts on screen, so parts a new user cannot see yet can be shown */
export type GuidePractice = 'same-title' | 'marker' | 'marker-form' | 'feed' | 'feed-found';
/** One stop of the popup guide: what has to be on screen, what is highlighted, and what is said where */
export type GuideStep = {
    view: GuideView;
    panel?: GuidePanel;
    practice?: GuidePractice[];
    targets: string[];
    /** The highlighted part the explanation sits next to, when that is not all of them together */
    anchor?: string;
    side: GuideSide;
    /** The button the user presses to go on */
    press?: string;
    title: string;
    text: string;
};
/** What the guide needs the popup to do for it */
export type GuideHost = {
    showView: (view: GuideView) => unknown;
    showPracticeMarker: () => void;
    showPracticeFeed: () => unknown;
};
export type GuideSize = { width: number; height: number };
export type GuideRect = GuideSize & { top: number; left: number };
