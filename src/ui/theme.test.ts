import { describe, expect, it } from 'vitest';
import { ERAS } from '../config/eras';
import { BRONZE_UI, GUNPOWDER_UI, INDUSTRIAL_UI, FUTURE_UI, MEDIEVAL_UI, MODERN_UI, STONE_UI, themeForEra, type UiTheme } from './theme';

/** WCAG relative luminance of a colour number or '#rrggbb'. */
function luminance(color: number | string): number {
  const n = typeof color === 'number' ? color : parseInt(color.slice(1, 7), 16);
  const channel = (c: number) => {
    const v = c / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255);
}

function contrast(a: number | string, b: number | string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

describe('UI themes', () => {
  it.each([
    ['stone', STONE_UI],
    ['bronze', BRONZE_UI],
    ['medieval', MEDIEVAL_UI],
    ['gunpowder', GUNPOWDER_UI],
    ['industrial', INDUSTRIAL_UI],
    ['modern', MODERN_UI],
    ['future', FUTURE_UI],
  ] as [string, UiTheme][])('%s meets the contrast rules of DESIGN.md', (_name, theme) => {
    for (const surface of [theme.panel, theme.panelRaised, theme.bg]) {
      expect(contrast(theme.text, surface)).toBeGreaterThanOrEqual(surface === theme.panelRaised ? 4.5 : 7);
    }
    expect(contrast(theme.textMuted, theme.panel)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(theme.textAccent, theme.panel)).toBeGreaterThanOrEqual(4.5);
    // Frames must stand out from the panel.
    expect(contrast(theme.accent, theme.panel)).toBeGreaterThanOrEqual(3);
  });

  it('gives every era its own theme', () => {
    expect(themeForEra('stone')).toBe(STONE_UI);
    expect(themeForEra('medieval')).toBe(MEDIEVAL_UI);
    expect(themeForEra('modern')).toBe(MODERN_UI);
    expect(themeForEra('future')).toBe(FUTURE_UI);
    expect(new Set(ERAS.map((e) => themeForEra(e.id))).size).toBe(ERAS.length);
  });
});
