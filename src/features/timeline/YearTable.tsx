import type { ReactNode } from 'react';
import { yearPosition } from '../../domain/yearLayout.ts';

/** Parts shared by "Quand semer" and "Mes cultures": the same framed table of twelve equal months. */

export const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** Height of a line of bars. */
export const LANE = 26;
const TOP = 9;

export const laneTop = (lane: number) => TOP + lane * LANE;
export const percent = (share: number) => `${share * 100}%`;
/** Position of an "MM-DD" day; any year without a 29 February does. */
const frostLeft = (frostEnd: string) => percent(yearPosition(`2027-${frostEnd}`));

interface FiltersProps<K extends string> {
  label: string;
  allLabel: string;
  kinds: readonly K[];
  labels: Record<K, string>;
  only: K | null;
  onOnly: (kind: K | null) => void;
  /** End of the frosts, "MM-DD". */
  frostEnd: string;
  /** Other line to explain, next to the frosts. */
  children?: ReactNode;
}

/** One button per color, to show it alone; the meaning of the lines on the right. */
export function YearFilters<K extends string>({ label, allLabel, kinds, labels, only, onOnly, frostEnd, children }: FiltersProps<K>) {
  return (
    <div className="advice__filters" role="group" aria-label={label}>
      <button type="button" className="advice__filter" aria-pressed={only === null} onClick={() => onOnly(null)}>
        {allLabel}
      </button>
      {kinds.map((kind) => (
        <button key={kind} type="button" className="advice__filter" aria-pressed={only === kind} onClick={() => onOnly(only === kind ? null : kind)}>
          <span className={`advice__swatch advice__bar--${kind}`} aria-hidden="true" />
          {labels[kind]}
        </button>
      ))}
      <span className="advice__frost-key caption">
        {children}
        <span className="advice__frost-mark" aria-hidden="true" />
        Fin des gelées ({Number(frostEnd.slice(3, 5))} {MONTHS[Number(frostEnd.slice(0, 2)) - 1]})
      </span>
    </div>
  );
}

/** The frame and its row of months; the months and the names stay in sight while scrolling. */
export function YearTable({ label, currentMonth, children }: { label: string; currentMonth: number | null; children: ReactNode }) {
  return (
    <div className="advice__scroll" role="region" aria-label={label} tabIndex={0}>
      <div className="advice__grid">
        <div className="advice__row advice__row--months" aria-hidden="true">
          <span className="advice__name">Légume</span>
          <span className="advice__months">
            {MONTHS.map((m, i) => (
              <span key={m} className={i + 1 === currentMonth ? 'advice__month advice__month--now' : 'advice__month'}>
                {m}
              </span>
            ))}
          </span>
        </div>
        <ul className="gantt__rows">{children}</ul>
      </div>
    </div>
  );
}

/** The twelve months of a row, with the current month and the end of the frosts under the bars. */
export function YearTrack({ lanes, currentMonth, frostEnd, children }: { lanes: number; currentMonth: number | null; frostEnd: string; children: ReactNode }) {
  return (
    <span className="advice__track" style={{ minHeight: Math.max(lanes, 1) * LANE + 2 * TOP }}>
      {currentMonth !== null && <span className="advice__now" style={{ left: percent((currentMonth - 1) / 12) }} aria-hidden="true" />}
      <span className="advice__frost" style={{ left: frostLeft(frostEnd) }} aria-hidden="true" />
      {children}
    </span>
  );
}
