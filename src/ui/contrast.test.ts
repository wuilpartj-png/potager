import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { defaultCatalog } from '../domain/catalog.ts';
import { contrastRatio, parseHex, readColorTokens } from './contrast.ts';

describe('contrastRatio', () => {
  it('matches the WCAG reference values', () => {
    expect(contrastRatio('#000000', '#ffffff')).toBeCloseTo(21, 5);
    expect(contrastRatio('#777777', '#777777')).toBe(1);
    expect(contrastRatio('#fff', '#000')).toBeCloseTo(21, 5);
  });

  it('confirms the two pairs DESIGN.md forbids for white text', () => {
    expect(contrastRatio('#ffffff', '#e8742a')).toBeLessThan(4.5);
    expect(contrastRatio('#ffffff', '#2e9c46')).toBeLessThan(4.5);
  });

  it('rejects malformed colors', () => {
    expect(() => parseHex('green')).toThrow();
  });
});

/** Every family of the starting catalogue has its colors. */
const families = defaultCatalog().families.map((family) => family.colorKey);

/** Every text color / background color pair used, or planned, in the interface. */
const textPairs: Array<[text: string, background: string]> = [
  ['text', 'background'],
  ['text', 'surface'],
  ['text', 'surface-muted'],
  ['text', 'surface-warm'],
  ['text-muted', 'background'],
  ['text-muted', 'surface'],
  ['text-muted', 'surface-muted'],
  ['text-subtle', 'background'],
  ['text-subtle', 'surface'],
  ['primary', 'background'],
  ['primary', 'surface'],
  ['primary', 'surface-muted'],
  ['on-primary', 'primary'],
  ['on-accent', 'accent-strong'],
  ['nav-text', 'nav-background'],
  ['nav-active-text', 'nav-active-background'],
  ['on-primary', 'status-ok-strong'],
  ['status-ok-text', 'status-ok-surface'],
  ['status-warn-text', 'status-warn-surface'],
  ['status-alert-text', 'status-alert-surface'],
  ['status-info-text', 'status-info-surface'],
  ['status-danger-text', 'background'],
  ['status-danger-text', 'surface'],
  // Red strip: no backup folder chosen.
  ['on-primary', 'status-danger-strong'],
  ['on-primary', 'plan-soil'],
  // Calendar: name of the action inside its bar.
  ['on-primary', 'action-indoor'],
  ['on-primary', 'action-cover'],
  ['on-primary', 'action-outdoor'],
  ['on-primary', 'action-plant'],
  ['on-primary', 'action-harvest'],
  ...families.map((f): [string, string] => [`family-${f}-text`, `family-${f}-surface`]),
  // Plan: labels of dimensions drawn on a white halo (sides of the land, reference line).
  ['status-info-text', 'surface'],
  ['accent-strong', 'surface'],
  // "Découper en planches" box: warning when the beds do not fit.
  ['status-danger-text', 'surface-warm'],
  // Plan, Cultiver: "Planter quand même" when hovered.
  ['accent-strong', 'surface-muted'],
  // Rotations: families to avoid, and a crop placed despite the alert (hatched with white).
  ['status-alert-text', 'surface'],
  ['status-danger-text', 'status-warn-surface'],
  // Accueil: a batch to transplant in "À faire bientôt" (name and detail).
  ['text', 'status-warn-surface'],
  ['text-muted', 'status-warn-surface'],
  // Interface refresh: active tool, chosen library tile, tabs.
  ['primary', 'status-ok-surface'],
  ['text', 'status-ok-surface'],
  // Plant page: family tag on a white label.
  ...families.map((f): [string, string] => [`family-${f}-text`, 'surface']),
];

describe('design tokens (src/ui/tokens.css)', () => {
  const tokens = readColorTokens(readFileSync(new URL('./tokens.css', import.meta.url), 'utf8'));

  it('are read from the CSS file', () => {
    expect(tokens.size).toBeGreaterThan(80);
  });

  it.each(textPairs)('%s on %s reaches at least 4.5:1', (text, background) => {
    const fg = tokens.get(`--color-${text}`);
    const bg = tokens.get(`--color-${background}`);
    expect(fg, `--color-${text} is missing`).toBeDefined();
    expect(bg, `--color-${background} is missing`).toBeDefined();
    expect(contrastRatio(fg!, bg!)).toBeGreaterThanOrEqual(4.5);
  });
});
