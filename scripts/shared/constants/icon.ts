// Geometry of the toolbar icon, in the 128×128 space of assets/icon/hermidata.svg.
// The blackletter H stays grey; the flag on its right stem takes the bookmark colour.

/** Visible area for toolbar sizes: the artwork without the store padding. */
export const ICON_TOOLBAR_VIEWBOX = { x: 10, y: 17, size: 106 } as const;
/** Visible area at 128 px: the store layout with 16 px padding. */
export const ICON_STORE_VIEWBOX = { x: 0, y: 3, size: 128 } as const;

export const ICON_LETTER_COLOUR = '#9aa0a6';
export const ICON_FLAG_COLOUR = '#5979d6';
/** Flag colour when the page is not in the library. */
export const ICON_IDLE_FLAG_COLOUR = '#e3e3e3';

export const ICON_PATHS = {
    flag: 'M76 31C84 24 92 38 100 32C104 29.5 108 29 113 31L105 43.5 113 56C109 54 105 54.5 100 57C92 63 84 49 76 56Z',
    letter: [
        'M16 46C14 34 22 24 34 24C38 24 42 27 43 31V86C43 94 40 99 35 102L24 106C28 100 29 96 29 90V42C29 36 26 33 23 35C20 37 18 41 16 46Z',
        'M43 60L64 55V66L43 71Z',
        'M58 36C58 29 63 24 70 24L78 30V88C78 104 66 114 50 112C60 107 64 100 64 92V40C64 37 61 36 58 36Z',
    ],
    hairline: 'M17 97L47 82',
    ties: 'M62 32Q71 37 80 32M62 52Q71 57 80 52',
} as const;

/** Fold shading laid over the flag, so the cloth reads as waving in any colour. */
export const ICON_FLAG_SHADE = {
    x1: 76,
    x2: 113,
    stops: [
        [0, 'rgba(0, 0, 0, 0.22)'],
        [0.3, 'rgba(255, 255, 255, 0.22)'],
        [0.55, 'rgba(0, 0, 0, 0.2)'],
        [0.8, 'rgba(255, 255, 255, 0.18)'],
        [1, 'rgba(0, 0, 0, 0.05)'],
    ],
} as const;

export const ICON_TIE_SHADE = 'rgba(0, 0, 0, 0.2)';
