import { useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCatalog, useCurrentSeason, useGrowing, useHarvests, usePreferences } from '../../data/index.ts';
import type { IsoDate } from '../../domain/model.ts';
import { seasonOf } from '../../domain/rotation.ts';
import { todayIso } from '../../domain/sowing.ts';
import { calendarEvents, timelineRows, type CalendarEvent, type EventKind, type PhaseKind, type TimelineData, type TimelineRow } from '../../domain/timeline.ts';
import { ChevronIcon } from '../../ui/icons.tsx';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import './timeline.css';

type View = 'frise' | 'calendrier';
type Scale = 'annee' | 'trimestre' | 'mois' | 'semaine';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const WEEKDAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
const PHASE_LABELS: Record<PhaseKind, string> = { nursery: 'Pépinière', growing: 'En place', harvest: 'Récoltes' };
const EVENT_LABELS: Record<EventKind, string> = { sowing: 'Semis', transplant: 'Repiquage', planting: 'Mise en place', harvest: 'Récolte', end: 'Fin' };
const SCALE_LABELS: Record<Scale, string> = { annee: 'Année', trimestre: 'Trimestre', mois: 'Mois', semaine: 'Semaine' };

// Dates as "YYYY-MM-DD", computed at noon UTC: no shift with the time zone.
const toDate = (iso: IsoDate) => new Date(`${iso}T12:00:00Z`);
const toIso = (d: Date): IsoDate => d.toISOString().slice(0, 10);
function addDays(iso: IsoDate, n: number): IsoDate {
  const d = toDate(iso);
  d.setUTCDate(d.getUTCDate() + n);
  return toIso(d);
}
function addMonths(iso: IsoDate, n: number): IsoDate {
  const d = toDate(`${iso.slice(0, 7)}-01`);
  d.setUTCMonth(d.getUTCMonth() + n);
  return toIso(d);
}
const daysInYear = (year: number) => (year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0) ? 366 : 365);
const diffDays = (from: IsoDate, to: IsoDate) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
const dayOfYear = (iso: IsoDate) => diffDays(`${iso.slice(0, 4)}-01-01`, iso);
/** Monday of the week of a day. */
const mondayOf = (iso: IsoDate) => addDays(iso, -((toDate(iso).getUTCDay() + 6) % 7));
const lastOfMonth = (iso: IsoDate) => addDays(addMonths(iso, 1), -1);
const longDay = (iso: IsoDate) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** "Calendrier" (lots 6c and 6e): the Frise, a Gantt of every crop over the year, and the Calendrier of the dated steps. */
export function TimelinePage() {
  usePageTitle('Calendrier');
  const growing = useGrowing();
  const catalog = useCatalog();
  const harvests = useHarvests();
  const prefs = usePreferences();
  const today = todayIso();
  const season = useCurrentSeason() ?? seasonOf(today);
  const [params, setParams] = useSearchParams();
  const view: View = params.get('vue') === 'calendrier' ? 'calendrier' : 'frise';
  const [year, setYear] = useState<number | null>(null);
  const shownYear = year ?? season;

  const head = (
    <div className="timeline__head">
      <h1 tabIndex={-1}>Calendrier</h1>
      <div className="segmented" role="group" aria-label="Montrer">
        <button type="button" aria-pressed={view === 'frise'} onClick={() => setParams({}, { replace: true })}>
          Frise
        </button>
        <button type="button" aria-pressed={view === 'calendrier'} onClick={() => setParams({ vue: 'calendrier' }, { replace: true })}>
          Calendrier
        </button>
      </div>
    </div>
  );

  if (!growing || !catalog || !harvests) {
    return (
      <div className="timeline">
        {head}
        <p className="hint">Chargement…</p>
      </div>
    );
  }

  const data: TimelineData = { ...catalog, plantings: growing.plantings, batches: growing.batches, harvests, beds: growing.beds };
  const frostEnd = prefs?.frostEnd ?? '05-15';

  return (
    <div className="timeline">
      {head}
      {growing.plantings.length === 0 && growing.batches.length === 0 ? (
        <p className="hint">
          Rien à montrer pour l'instant. Ajoute un <Link to="/semis">semis</Link> ou une culture sur <Link to="/plan?mode=cultiver">le plan</Link>.
        </p>
      ) : view === 'frise' ? (
        <Gantt rows={timelineRows(data, shownYear, today)} year={shownYear} today={today} frostEnd={frostEnd} onYear={setYear} />
      ) : (
        <Calendar data={data} today={today} frostEnd={frostEnd} />
      )}
    </div>
  );
}

function Stepper({ label, onPrev, onNext, children }: { label: string; onPrev: () => void; onNext: () => void; children?: ReactNode }) {
  return (
    <div className="timeline__stepper">
      <button type="button" className="button timeline__arrow" aria-label={`${label} précédent`} onClick={onPrev}>
        <ChevronIcon style={{ transform: 'rotate(180deg)' }} />
      </button>
      {children}
      <button type="button" className="button timeline__arrow" aria-label={`${label} suivant`} onClick={onNext}>
        <ChevronIcon />
      </button>
    </div>
  );
}

interface GanttProps {
  rows: TimelineRow[];
  year: number;
  today: IsoDate;
  frostEnd: string;
  onYear: (year: number) => void;
}

/** Frise: one line per crop, its nursery, time on the bed and harvests across the twelve months. */
function Gantt({ rows, year, today, frostEnd, onYear }: GanttProps) {
  const total = daysInYear(year);
  const left = (iso: IsoDate) => `${(dayOfYear(iso) / total) * 100}%`;
  const width = (from: IsoDate, to: IsoDate) => `${((dayOfYear(to) - dayOfYear(from) + 1) / total) * 100}%`;
  const frost = `${year}-${frostEnd}`;
  const showToday = today.startsWith(String(year));

  return (
    <section className="gantt card" aria-label={`Frise ${year}`}>
      <div className="gantt__top">
        <Stepper label="Année" onPrev={() => onYear(year - 1)} onNext={() => onYear(year + 1)}>
          <h2 className="timeline__period">{year}</h2>
        </Stepper>
        <Legend />
      </div>
      {rows.length === 0 ? (
        <p className="hint">Aucune culture en {year}.</p>
      ) : (
        <div className="gantt__scroll" role="region" aria-label="Cultures de l'année" tabIndex={0}>
          <div className="gantt__grid">
            <div className="gantt__row gantt__row--months" aria-hidden="true">
              <span className="gantt__name" />
              <span className="gantt__track">
                {MONTHS.map((m, i) => (
                  <span key={m} className="gantt__month" style={{ left: left(`${year}-${String(i + 1).padStart(2, '0')}-01`) }}>
                    {m.slice(0, 3)}
                  </span>
                ))}
              </span>
            </div>
            <ul className="gantt__rows">
              {rows.map((row) => (
                <li key={row.id} className={`gantt__row family family--${row.colorKey}`}>
                  <span className="gantt__name">
                    <strong>{row.name}</strong>
                    <span className="caption">{row.bedCode ? `Planche ${row.bedCode}` : 'Pas encore placé'}</span>
                  </span>
                  <span className="gantt__track">
                    {MONTHS.map((m, i) => (
                      <span key={m} className="gantt__tick" style={{ left: left(`${year}-${String(i + 1).padStart(2, '0')}-01`) }} aria-hidden="true" />
                    ))}
                    {row.phases.map((ph) => (
                      <span
                        key={ph.kind}
                        className={`gantt__bar gantt__bar--${ph.kind}`}
                        style={{ left: left(ph.from), width: width(ph.from, ph.to) }}
                        title={`${PHASE_LABELS[ph.kind]} : ${longDay(ph.from)} → ${longDay(ph.to)}`}
                      >
                        <span className="visually-hidden">
                          {PHASE_LABELS[ph.kind]} du {longDay(ph.from)} au {longDay(ph.to)}.
                        </span>
                      </span>
                    ))}
                    <span className="gantt__frost" style={{ left: left(frost) }} aria-hidden="true" />
                    {showToday && <span className="gantt__today" style={{ left: left(today) }} aria-hidden="true" />}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
      <p className="caption">
        Fin des gelées vers le {longDay(frost)} (indicatif, réglable dans <Link to="/reglages">Réglages</Link>).
      </p>
    </section>
  );
}

function Legend() {
  return (
    <ul className="gantt__legend" aria-label="Légende">
      {(['nursery', 'growing', 'harvest'] as const).map((kind) => (
        <li key={kind}>
          <span className={`gantt__swatch gantt__bar--${kind}`} aria-hidden="true" />
          {PHASE_LABELS[kind]}
        </li>
      ))}
      <li>
        <span className="gantt__swatch gantt__swatch--frost" aria-hidden="true" />
        Fin des gelées
      </li>
      <li>
        <span className="gantt__swatch gantt__swatch--today" aria-hidden="true" />
        Aujourd'hui
      </li>
    </ul>
  );
}

interface CalendarProps {
  data: TimelineData;
  today: IsoDate;
  frostEnd: string;
}

/** Calendrier: the dated steps (sowing, transplanting, putting in place, harvests, end) by year, quarter, month or week. */
function Calendar({ data, today, frostEnd }: CalendarProps) {
  const [scale, setScale] = useState<Scale>('mois');
  const [anchor, setAnchor] = useState<IsoDate>(today);
  const year = Number(anchor.slice(0, 4));
  const month = Number(anchor.slice(5, 7)) - 1;

  // Period shown and its title.
  let from: IsoDate;
  let to: IsoDate;
  let title: string;
  let step: (n: number) => IsoDate;
  if (scale === 'annee') {
    from = `${year}-01-01`;
    to = `${year}-12-31`;
    title = String(year);
    step = (n) => addMonths(anchor, 12 * n);
  } else if (scale === 'trimestre') {
    const q = Math.floor(month / 3);
    from = `${year}-${String(q * 3 + 1).padStart(2, '0')}-01`;
    to = lastOfMonth(addMonths(from, 2));
    title = `${MONTHS[q * 3]} à ${MONTHS[q * 3 + 2]} ${year}`;
    step = (n) => addMonths(anchor, 3 * n);
  } else if (scale === 'mois') {
    from = `${anchor.slice(0, 7)}-01`;
    to = lastOfMonth(from);
    title = `${MONTHS[month]} ${year}`;
    step = (n) => addMonths(anchor, n);
  } else {
    from = mondayOf(anchor);
    to = addDays(from, 6);
    title = `Semaine du ${longDay(from)}${from.slice(0, 4) === to.slice(0, 4) ? '' : ` ${from.slice(0, 4)}`} au ${longDay(to)} ${to.slice(0, 4)}`;
    step = (n) => addDays(anchor, 7 * n);
  }
  const events = calendarEvents(data, from, to);
  const byDay = new Map<IsoDate, CalendarEvent[]>();
  for (const e of events) byDay.set(e.on, [...(byDay.get(e.on) ?? []), e]);
  const frost = (iso: IsoDate) => iso.slice(5) === frostEnd;
  const label = scale === 'annee' ? 'Année' : scale === 'trimestre' ? 'Trimestre' : scale === 'mois' ? 'Mois' : 'Semaine';
  const months = scale === 'annee' ? 12 : scale === 'trimestre' ? 3 : 1;

  return (
    <section className="calendar card" aria-label="Calendrier">
      <div className="gantt__top">
        <Stepper label={label} onPrev={() => setAnchor(step(-1))} onNext={() => setAnchor(step(1))}>
          <h2 className="timeline__period">{title.charAt(0).toUpperCase() + title.slice(1)}</h2>
        </Stepper>
        <button type="button" className="button" onClick={() => setAnchor(today)}>
          Aujourd'hui
        </button>
        <div className="segmented calendar__scales" role="group" aria-label="Échelle">
          {(Object.keys(SCALE_LABELS) as Scale[]).map((s) => (
            <button key={s} type="button" aria-pressed={scale === s} onClick={() => setScale(s)}>
              {SCALE_LABELS[s]}
            </button>
          ))}
        </div>
      </div>
      {scale === 'semaine' ? (
        <ol className="calendar__week">
          {Array.from({ length: 7 }, (_, i) => addDays(from, i)).map((day, i) => (
            <li key={day} className={day === today ? 'calendar__day calendar__day--today' : 'calendar__day'}>
              <span className="calendar__date">
                {WEEKDAYS[i]} {Number(day.slice(8))}
              </span>
              {frost(day) && <span className="calendar__frost">Fin des gelées</span>}
              <Chips events={byDay.get(day) ?? []} />
            </li>
          ))}
        </ol>
      ) : (
        <div className={`calendar__months calendar__months--${scale}`}>
          {Array.from({ length: months }, (_, i) => addMonths(from, i)).map((first) => (
            <MonthGrid key={first} first={first} byDay={byDay} today={today} frost={frost} density={scale === 'annee' ? 'mini' : scale === 'trimestre' ? 'compact' : 'full'} showTitle={months > 1} onOpen={(day) => {
              setAnchor(day);
              setScale(scale === 'annee' ? 'mois' : 'semaine');
            }} />
          ))}
        </div>
      )}
      {events.length === 0 && <p className="hint">Aucune étape datée sur cette période.</p>}
    </section>
  );
}

interface MonthProps {
  first: IsoDate;
  byDay: Map<IsoDate, CalendarEvent[]>;
  today: IsoDate;
  frost: (iso: IsoDate) => boolean;
  density: 'mini' | 'compact' | 'full';
  showTitle: boolean;
  onOpen: (day: IsoDate) => void;
}

/** A month, Monday first. Mini: a dot on busy days. Compact: two steps, then "+ n". Full: every step. */
function MonthGrid({ first, byDay, today, frost, density, showTitle, onOpen }: MonthProps) {
  const start = mondayOf(first);
  const last = lastOfMonth(first);
  const weeks = Math.ceil((diffDays(start, last) + 1) / 7);
  const days = Array.from({ length: weeks * 7 }, (_, i) => addDays(start, i));
  const count = days.filter((d) => d.slice(0, 7) === first.slice(0, 7)).reduce((n, d) => n + (byDay.get(d)?.length ?? 0), 0);

  return (
    <div className={`calendar__month calendar__month--${density}`}>
      {showTitle && (
        <h3 className="calendar__month-title">
          {MONTHS[Number(first.slice(5, 7)) - 1]}
          {density === 'mini' && <span className="caption"> · {count === 0 ? 'rien' : count === 1 ? '1 étape' : `${count} étapes`}</span>}
        </h3>
      )}
      <div className="calendar__grid" role="grid" aria-label={`${MONTHS[Number(first.slice(5, 7)) - 1]} ${first.slice(0, 4)}`}>
        {WEEKDAYS.map((w) => (
          <span key={w} className="calendar__weekday" role="columnheader">
            {density === 'mini' ? w.charAt(0).toUpperCase() : w}
          </span>
        ))}
        {days.map((day) => {
          const inMonth = day.slice(0, 7) === first.slice(0, 7);
          const list = inMonth ? (byDay.get(day) ?? []) : [];
          const classes = ['calendar__cell', inMonth ? '' : 'calendar__cell--out', day === today ? 'calendar__cell--today' : '', inMonth && frost(day) ? 'calendar__cell--frost' : '']
            .filter(Boolean)
            .join(' ');
          return (
            <div key={day} className={classes} role="gridcell">
              {inMonth && (
                <>
                  {density === 'full' ? (
                    <span className="calendar__date">{Number(day.slice(8))}</span>
                  ) : (
                    <button type="button" className="calendar__date calendar__date--link" title={longDay(day)} onClick={() => onOpen(day)}>
                      {Number(day.slice(8))}
                    </button>
                  )}
                  {frost(day) && density !== 'mini' && <span className="calendar__frost">Fin des gelées</span>}
                  {density === 'mini' ? (
                    list.length > 0 && (
                      <span className={`calendar__dot family family--${list[0]?.colorKey}`} title={list.map((e) => `${EVENT_LABELS[e.kind]} : ${e.name}`).join('\n')}>
                        <span className="visually-hidden">{list.length === 1 ? '1 étape' : `${list.length} étapes`}</span>
                      </span>
                    )
                  ) : (
                    <Chips events={density === 'compact' ? list.slice(0, 2) : list} more={density === 'compact' ? list.length - 2 : 0} />
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function Chips({ events, more = 0 }: { events: CalendarEvent[]; more?: number }) {
  if (events.length === 0) return null;
  return (
    <ul className="calendar__chips">
      {events.map((e, i) => (
        <li key={i} className={`calendar__chip calendar__chip--${e.kind} family family--${e.colorKey}`} title={`${EVENT_LABELS[e.kind]} : ${e.name}`}>
          <strong>{EVENT_LABELS[e.kind]}</strong> {e.name}
        </li>
      ))}
      {more > 0 && <li className="calendar__more">+ {more}</li>}
    </ul>
  );
}
