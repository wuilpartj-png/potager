import { Fragment, useState, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router';
import { useCatalog, useCurrentSeason, useGrowing, useHarvests, usePreferences } from '../../data/index.ts';
import { byName } from '../../domain/catalogView.ts';
import type { IsoDate, Species } from '../../domain/model.ts';
import { seasonOf } from '../../domain/rotation.ts';
import { todayIso } from '../../domain/sowing.ts';
import { calendarEvents, timelineRows, type CalendarEvent, type EventKind, type Phase, type PhaseKind, type TimelineData, type TimelineRow } from '../../domain/timeline.ts';
import { placePhases, yearPosition } from '../../domain/yearLayout.ts';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { TimelineIcon, ChevronIcon } from '../../ui/icons.tsx';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { AdviceGuide } from './AdviceGuide.tsx';
import { LANE, MONTHS, YearFilters, YearTable, YearTrack, percent } from './YearTable.tsx';
import './timeline.css';

type View = 'guide' | 'cultures' | 'calendrier';
type Scale = 'annee' | 'trimestre' | 'mois' | 'semaine';

const VIEW_LABELS: Record<View, string> = { guide: 'Quand semer', cultures: 'Mes cultures', calendrier: 'Calendrier' };
const WEEKDAYS = ['lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.', 'dim.'];
const PHASE_KINDS: PhaseKind[] = ['nursery', 'growing', 'harvest'];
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
const diffDays = (from: IsoDate, to: IsoDate) => Math.round((toDate(to).getTime() - toDate(from).getTime()) / 86_400_000);
/** Monday of the week of a day. */
const mondayOf = (iso: IsoDate) => addDays(iso, -((toDate(iso).getUTCDay() + 6) % 7));
const lastOfMonth = (iso: IsoDate) => addDays(addMonths(iso, 1), -1);
const longDay = (iso: IsoDate) => `${Number(iso.slice(8, 10))} ${MONTHS[Number(iso.slice(5, 7)) - 1]}`;

/** "Calendrier": when to sow, plant and harvest every vegetable (guide), a Gantt of the crops of the garden, and their dated steps by day. */
export function TimelinePage() {
  usePageTitle('Calendrier');
  const growing = useGrowing();
  const catalog = useCatalog();
  const harvests = useHarvests();
  const prefs = usePreferences();
  const today = todayIso();
  const season = useCurrentSeason() ?? seasonOf(today);
  const [params, setParams] = useSearchParams();
  const asked = params.get('vue');
  const view: View = asked === 'calendrier' || asked === 'cultures' ? asked : 'guide';
  const [year, setYear] = useState<number | null>(null);
  const shownYear = year ?? season;
  const selected = (params.get('legume') ?? '').split(',').filter(Boolean);
  function show(nextView: View, ids: string[]) {
    setParams({ ...(nextView === 'guide' ? {} : { vue: nextView }), ...(ids.length > 0 ? { legume: ids.join(',') } : {}) }, { replace: true });
  }

  const head = (
    <div className="timeline__head">
      <h1 tabIndex={-1} className="page-title">
        <TimelineIcon size={28} />
        Calendrier
      </h1>
      <div className="segmented" role="group" aria-label="Montrer">
        {(Object.keys(VIEW_LABELS) as View[]).map((v) => (
          <button key={v} type="button" aria-pressed={view === v} onClick={() => show(v, selected)}>
            {VIEW_LABELS[v]}
          </button>
        ))}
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
  const species = [...catalog.species].sort(byName);
  const chosen = species.filter((s) => selected.includes(s.id));
  const picker = <Picker species={species} selected={selected} onSelect={(ids) => show(view, ids)} />;

  return (
    <div className="timeline">
      {head}
      {view !== 'guide' && growing.plantings.length === 0 && growing.batches.length === 0 && (
        <p className="hint">
          Aucune culture pour l'instant. Ajoute un <Link to="/semis">semis</Link> ou une culture sur <Link to="/plan?mode=cultiver">le plan</Link>.
        </p>
      )}
      {view === 'guide' ? (
        <section className="gantt card" aria-label="Quand semer, planter et récolter">
          <div className="gantt__top">
            <h2 className="timeline__period">{chosen.length > 0 ? 'Légumes choisis' : 'Tous les légumes'}</h2>
            {picker}
          </div>
          <AdviceGuide
            species={chosen.length > 0 ? chosen : species}
            currentMonth={Number(today.slice(5, 7))}
            frostEnd={frostEnd}
            onRemove={chosen.length > 0 ? (id) => show('guide', selected.filter((x) => x !== id)) : undefined}
          />
        </section>
      ) : view === 'cultures' ? (
        <Gantt
          rows={timelineRows(data, shownYear, today).filter((r) => selected.length === 0 || (r.speciesId !== null && selected.includes(r.speciesId)))}
          picker={picker}
          filtered={selected.length > 0}
          onAdvice={(id) => show('guide', [id])}
          year={shownYear}
          today={today}
          frostEnd={frostEnd}
          onYear={setYear}
        />
      ) : growing.plantings.length === 0 && growing.batches.length === 0 ? null : (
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

/** Limits the page to a few vegetables, to compare them. */
function Picker({ species, selected, onSelect }: { species: Species[]; selected: string[]; onSelect: (ids: string[]) => void }) {
  return (
    <div className="gantt__pick">
      <label className="gantt__pick">
        Comparer
        <select className="input" value="" onChange={(e) => e.target.value && onSelect([...selected, e.target.value])}>
          <option value="">{selected.length > 0 ? 'Ajouter un légume' : 'Choisir un légume'}</option>
          {species.filter((s) => !selected.includes(s.id)).map((s) => (
            <option key={s.id} value={s.id}>
              {s.name}
            </option>
          ))}
        </select>
      </label>
      {selected.length > 0 && (
        <button type="button" className="button" onClick={() => onSelect([])}>
          Voir tous les légumes
        </button>
      )}
    </div>
  );
}

interface GanttProps {
  rows: TimelineRow[];
  picker: ReactNode;
  /** Only the crops of the chosen vegetables are listed. */
  filtered: boolean;
  /** Opens the advised periods of a vegetable. */
  onAdvice: (speciesId: string) => void;
  year: number;
  today: IsoDate;
  frostEnd: string;
  onYear: (year: number) => void;
}

/** "Mes cultures": one row per crop, its nursery, time on the bed and harvests, in the same table as "Quand semer". */
function Gantt({ rows, picker, filtered, onAdvice, year, today, frostEnd, onYear }: GanttProps) {
  const [only, setOnly] = useState<PhaseKind | null>(null);
  const shown = rows
    .map((row) => ({ ...row, phases: placePhases(row.phases.filter((ph) => !only || ph.kind === only)) }))
    .filter((row) => row.phases.length > 0);
  const currentMonth = today.startsWith(String(year)) ? Number(today.slice(5, 7)) : null;

  return (
    <section className="gantt card" aria-label={`Mes cultures en ${year}`}>
      <div className="gantt__top">
        <Stepper label="Année" onPrev={() => onYear(year - 1)} onNext={() => onYear(year + 1)}>
          <h2 className="timeline__period">{year}</h2>
        </Stepper>
        {picker}
      </div>
      <YearFilters label="Étape à montrer" allLabel="Toutes les étapes" kinds={PHASE_KINDS} labels={PHASE_LABELS} only={only} onOnly={setOnly} frostEnd={frostEnd}>
        {currentMonth !== null && (
          <>
            <span className="gantt__today-mark" aria-hidden="true" />
            <span className="gantt__today-key">Aujourd'hui</span>
          </>
        )}
      </YearFilters>
      <YearTable label={`Mes cultures en ${year}`} currentMonth={currentMonth}>
        {shown.length === 0 && (
          <li className="gantt__empty hint">
            {only && rows.length > 0 ? `Rien à cette étape en ${year}.` : filtered ? `Aucune culture de ces légumes en ${year}.` : `Aucune culture en ${year}.`}
          </li>
        )}
        {shown.map((row) => {
          const bed = `${row.bedCode ? `Planche ${row.bedCode}` : 'Pas encore placé'}${row.plannedOn ? ' · prévu' : ''}`;
          const word = (kind: PhaseKind) => (row.plannedOn && kind === 'growing' ? 'Prévu' : PHASE_LABELS[kind]);
          /** Its dates; the end of a planned crop is not known. */
          const dates = (ph: Phase) =>
            row.plannedOn && ph.kind === 'growing' ? `mise en place prévue le ${longDay(row.plannedOn)}` : `du ${longDay(ph.from)} au ${longDay(ph.to)}`;
          const text = (
            <>
              <strong>{row.name}</strong>
              <span className="caption">{bed}</span>
            </>
          );
          const lanes = Math.max(...row.phases.map((ph) => ph.lane)) + 1;
          return (
            <li key={row.id} className="advice__row">
              <span className="advice__name">
                <VegetableIcon icon={row.icon} size={32} />
                {row.speciesId ? (
                  <button type="button" className="gantt__crop gantt__crop--link" onClick={() => onAdvice(row.speciesId ?? '')} title="Voir les périodes conseillées">
                    {text}
                  </button>
                ) : (
                  <span className="gantt__crop">{text}</span>
                )}
              </span>
              <YearTrack lanes={lanes} currentMonth={currentMonth} frostEnd={frostEnd}>
                {currentMonth !== null && <span className="gantt__today" style={{ left: percent(yearPosition(today)) }} aria-hidden="true" />}
                <span className="gantt__bars" style={{ height: lanes * LANE - 4 }}>
                  {row.phases.map((ph) => (
                    <Fragment key={ph.kind}>
                      <span
                        className={`advice__bar advice__bar--${ph.kind} gantt__bar`}
                        style={{ top: ph.lane * LANE, left: percent(ph.start), width: percent(ph.width) }}
                        title={`${row.name} · ${word(ph.kind)} : ${dates(ph)}`}
                      >
                        {ph.label === 'inside' && <span aria-hidden="true">{word(ph.kind)}</span>}
                        <span className="visually-hidden">
                          {word(ph.kind)} : {dates(ph)}.
                        </span>
                      </span>
                      {ph.label !== 'inside' && (
                        <span
                          className="gantt__beside"
                          style={{ top: ph.lane * LANE, ...(ph.label === 'right' ? { left: percent(ph.start + ph.width) } : { right: percent(1 - ph.start) }) }}
                          aria-hidden="true"
                        >
                          {word(ph.kind)}
                        </span>
                      )}
                    </Fragment>
                  ))}
                </span>
              </YearTrack>
            </li>
          );
        })}
      </YearTable>
      <p className="caption">
        Survole une barre pour voir ses dates. La fin des gelées est indicative, réglable dans <Link to="/reglages">Réglages</Link>.
      </p>
    </section>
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
