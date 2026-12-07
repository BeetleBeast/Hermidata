// state.ts
export let lastAutoFeedCheck = 0
export let lastFeedCheck = 0

// Setters — since you can't reassign named exports directly
export const setState = {
    lastAutoFeedCheck: (v: number) => { lastAutoFeedCheck = v },
    lastFeedCheck: (v: number) => { lastFeedCheck = v },
}