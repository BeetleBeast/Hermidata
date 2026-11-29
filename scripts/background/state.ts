// state.ts
export let currentBookmark: chrome.bookmarks.BookmarkTreeNode | null = null
export let lastAutoFeedCheck = 0
export let lastFeedCheck = 0

// Setters — since you can't reassign named exports directly
export const setState = {
    currentBookmark: (v: typeof currentBookmark) => { currentBookmark = v },
    lastAutoFeedCheck: (v: number) => { lastAutoFeedCheck = v },
    lastFeedCheck: (v: number) => { lastFeedCheck = v },
}