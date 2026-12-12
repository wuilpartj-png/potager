/**
 * Line icons (24 px grid, 2 px stroke, round ends) for the characteristics table of the plant sheet.
 * Chosen so each says its row at a glance: a book for the Latin name, linked leaves for the family,
 * a hand picking for the part harvested, a gauge for the demand, a calendar or an infinity for the
 * cycle, circling arrows for the rotation, a ruler for the spacing, rows for the row gap, stacked
 * layers for the varieties. Decorative: the row label carries the meaning.
 */
export type TraitIconName =
  | 'latin'
  | 'family'
  | 'kind'
  | 'demand'
  | 'annual'
  | 'perennial'
  | 'rotation'
  | 'spacing'
  | 'rows'
  | 'varieties'
  | 'source';

const PATHS: Record<TraitIconName, string[]> = {
  // Open book.
  latin: ['M2 5a2 2 0 0 1 2-1h5a3 3 0 0 1 3 3v13a2 2 0 0 0-2-2H2z', 'M22 5a2 2 0 0 0-2-1h-5a3 3 0 0 0-3 3v13a2 2 0 0 1 2-2h8z'],
  // Two leaves on one stem: plants of a family.
  family: ['M12 21V11', 'M12 13C12 8 9 5 4 5c0 5 3 8 8 8z', 'M12 11c0-4 3-7 8-7 0 4-3 7-8 7z'],
  // Carrot: the part we eat.
  kind: ['M14 10 4 20', 'M14 10c2-2 5-2 6 0s-1 4-3 5L8 18', 'M16 4c0 2-1 3-2 4', 'M20 8c-2 0-3 1-4 2'],
  // Gauge.
  demand: ['M4 18a8 8 0 1 1 16 0', 'M12 18l4-5', 'M12 6v1', 'M6.3 8.3l.7.7', 'M17.7 8.3l-.7.7'],
  // Calendar: one season.
  annual: ['M4 6h16v14H4z', 'M4 10h16', 'M8 3v4', 'M16 3v4'],
  // Infinity: stays several seasons.
  perennial: ['M6 9a3 3 0 1 0 0 6c3 0 9-6 12-6a3 3 0 1 1 0 6c-3 0-9-6-12-6z'],
  // Circling arrows.
  rotation: ['M20 12a8 8 0 0 1-14 5.3', 'M4 12a8 8 0 0 1 14-5.3', 'M18 3v4h-4', 'M6 21v-4h4'],
  // Ruler.
  spacing: ['M3 15 15 3l6 6L9 21z', 'M7 11l2 2', 'M10 8l2 2', 'M13 5l2 2'],
  // Three rows.
  rows: ['M4 5h16', 'M4 12h16', 'M4 19h16', 'M8 3v4', 'M14 10v4', 'M10 17v4'],
  // Stacked layers.
  varieties: ['M12 3 2 8l10 5 10-5z', 'M2 13l10 5 10-5', 'M2 17.5l10 5 10-5'],
  // Info circle.
  source: ['M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z', 'M12 11v5', 'M12 8h.01'],
};

export function TraitIcon({ name, size = 20 }: { name: TraitIconName; size?: number }) {
  return (
    <svg
      className="trait-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
