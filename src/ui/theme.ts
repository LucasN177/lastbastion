import { ERAS, type EraId } from '../config/eras';

/**
 * Design tokens, see docs/DESIGN.md. Scenes take colours, type sizes and
 * button sizes from here and never use their own values.
 */

export const FONT_SERIF = 'Georgia, "Times New Roman", serif';
export const FONT_SANS = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';

// --- Era theme ----------------------------------------------------------------

/** UI tokens that change with the era (docs/DESIGN.md, 3.1 and 3.3). */
export interface UiTheme {
  /** Menu background. */
  bg: number;
  /** Cards, popups, HUD. */
  panel: number;
  /** Pressed button, hover, selection. */
  panelRaised: number;
  /** Lines, connections, inactive frames. */
  border: number;
  /** Frames of active elements. */
  accent: number;
  /** Frames of elements that are not ready yet. */
  accentDim: number;
  text: string;
  textMuted: string;
  /** Titles and highlighted values. */
  textAccent: string;
  /** Font for titles, banners and names. */
  fontTitle: string;
  /** Frame decoration of panels and buttons. */
  frame: FrameStyle;
  /** Corner radius of panels and buttons. */
  radius: number;
}

/**
 * notched: carved ticks near the corners (stone) · double: a second, inner
 * line (bronze) · riveted: iron corner brackets with rivets (middle ages) ·
 * bevel: cut corners with glowing edges (future).
 */
export type FrameStyle = 'notched' | 'double' | 'riveted' | 'bevel';

export const STONE_UI: UiTheme = {
  bg: 0x14110f,
  panel: 0x2a221c,
  panelRaised: 0x5c4a38,
  border: 0x5c4a38,
  accent: 0xc8a165,
  accentDim: 0x6b5a3a,
  text: '#e8dcc4',
  textMuted: '#a89880',
  textAccent: '#f0c674',
  fontTitle: FONT_SERIF,
  frame: 'notched',
  radius: 0,
};

/** Sandstone and cast bronze. */
export const BRONZE_UI: UiTheme = {
  bg: 0x1a140c,
  panel: 0x33261a,
  panelRaised: 0x5a3f22,
  border: 0x6b4c2c,
  accent: 0xcd7f32,
  accentDim: 0x6e4a26,
  text: '#f1e2c8',
  textMuted: '#b8a07f',
  textAccent: '#f2b66d',
  fontTitle: '"Palatino Linotype", Palatino, "Book Antiqua", Georgia, serif',
  frame: 'double',
  radius: 6,
};

/** Oak, parchment and iron fittings. */
export const MEDIEVAL_UI: UiTheme = {
  bg: 0x16130f,
  panel: 0x2e2a24,
  panelRaised: 0x4a443b,
  border: 0x5a554c,
  accent: 0x9aa3ad,
  accentDim: 0x5f646b,
  text: '#ece4d4',
  textMuted: '#aea694',
  textAccent: '#e8c872',
  fontTitle: 'Constantia, Cambria, "Iowan Old Style", Georgia, serif',
  frame: 'riveted',
  radius: 0,
};

/** Navy coats and polished brass. */
export const GUNPOWDER_UI: UiTheme = {
  bg: 0x111319,
  panel: 0x222736,
  panelRaised: 0x3a4260,
  border: 0x4a5578,
  accent: 0xc9a24a,
  accentDim: 0x6b5a2e,
  text: '#eee8d8',
  textMuted: '#aeaa98',
  textAccent: '#e8c872',
  fontTitle: '"Bookman Old Style", Garamond, Georgia, serif',
  frame: 'double',
  radius: 2,
};

/** Soot, riveted steel and copper. */
export const INDUSTRIAL_UI: UiTheme = {
  bg: 0x121211,
  panel: 0x262523,
  panelRaised: 0x42403c,
  border: 0x5a5650,
  accent: 0xc8783e,
  accentDim: 0x6a4228,
  text: '#ece8e0',
  textMuted: '#aca79e',
  textAccent: '#f0b070',
  fontTitle: 'Rockwell, "Roboto Slab", Georgia, serif',
  frame: 'riveted',
  radius: 0,
};

/** Graphite and olive drab, hard edges, stencilled type. */
export const MODERN_UI: UiTheme = {
  bg: 0x101310,
  panel: 0x1f2620,
  panelRaised: 0x3a4638,
  border: 0x4c5a48,
  accent: 0x8fbf6a,
  accentDim: 0x4a6238,
  text: '#e8eee0',
  textMuted: '#a6b09c',
  textAccent: '#cfe8b0',
  fontTitle: 'Bahnschrift, "DIN Alternate", "Arial Narrow", "Segoe UI", sans-serif',
  frame: 'double',
  radius: 0,
};

/** Dark glass with light-blue glowing edges. */
export const FUTURE_UI: UiTheme = {
  bg: 0x070d16,
  panel: 0x0f1c2b,
  panelRaised: 0x1f3a56,
  border: 0x2a5070,
  accent: 0x2ad4ff,
  accentDim: 0x16607a,
  text: '#e6f6ff',
  textMuted: '#94b4c8',
  textAccent: '#9ff0ff',
  fontTitle: '"Century Gothic", Futura, "Avenir Next", "Segoe UI", sans-serif',
  frame: 'bevel',
  radius: 0,
};

const ERA_UI: Partial<Record<EraId, UiTheme>> = {
  stone: STONE_UI,
  bronze: BRONZE_UI,
  medieval: MEDIEVAL_UI,
  gunpowder: GUNPOWDER_UI,
  industrial: INDUSTRIAL_UI,
  modern: MODERN_UI,
  future: FUTURE_UI,
};

/** The UI theme of an era; eras without their own theme use the latest earlier one. */
export function themeForEra(era: EraId): UiTheme {
  const index = ERAS.findIndex((e) => e.id === era);
  for (let i = index; i >= 0; i--) {
    const theme = ERA_UI[ERAS[i]!.id];
    if (theme) return theme;
  }
  return STONE_UI;
}

/**
 * The active UI theme. Scenes read it when they build their objects, so a
 * new theme takes effect with the next scene start.
 */
export const UI: UiTheme = { ...STONE_UI };

export function applyUiTheme(theme: UiTheme): void {
  Object.assign(UI, theme);
}

// --- Signal colours -----------------------------------------------------------

/** Colours with a fixed meaning, the same in every era (docs/DESIGN.md, 3.2). */
export const SIGNAL = {
  danger: 0xe57373,
  success: 0x81c784,
  coin: 0xf0c674,
  coinEdge: 0xb8862b,
  hp: 0xe57373,
  bossBar: 0xc62828,
  /** The player's own troops; enemies never wear blue. */
  team: 0x64b5f6,
  fire: 0xf28c28,
  stun: 0xffd54f,
  /** Aiming an ability. */
  target: 0xf28c28,
  /** Damage numbers: resisted, weak spot, normal. */
  resisted: 0x9e9e9e,
  weak: 0xffb74d,
  neutral: 0xffffff,
  /** Selection and focus on the map. */
  highlight: 0xffffff,
  shadow: 0x000000,
} as const;

/** Black behind hints and overlays. */
export const SCRIM = 0x000000;

/** CSS notation of a colour number, for text styles. */
export function css(color: number, alpha?: number): string {
  const hex = `#${color.toString(16).padStart(6, '0')}`;
  return alpha === undefined ? hex : hex + Math.round(alpha * 255).toString(16).padStart(2, '0');
}

// --- Type and sizes -----------------------------------------------------------

/** The only font sizes (docs/DESIGN.md, 4). */
export const TYPE = {
  display: 80,
  h1: 52,
  h2: 36,
  h3: 28,
  body: 22,
  small: 18,
  caption: 15,
} as const;

export type TypeLevel = keyof typeof TYPE;

export function fontPx(level: TypeLevel): string {
  return `${TYPE[level]}px`;
}

/** Button heights (docs/DESIGN.md, 5). Panel buttons take the panel's height. */
export const BUTTON = {
  /** Main actions, purchases, pause menu. */
  L: 84,
  /** Header navigation and page arrows. */
  M: 64,
  /** HUD only. */
  S: 56,
} as const;

/**
 * Minimum touch target in game pixels. At FIT scale on a ~6" phone in landscape
 * (~0.55×) this is roughly 44 CSS pixels.
 */
export const MIN_TOUCH = 84;
