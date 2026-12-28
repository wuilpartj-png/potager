import { useState } from 'react';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { PERIOD_KINDS, PERIOD_LABELS, growingPeriods, periodLanes, rangeLabel, type PeriodKind } from '../../domain/growingPeriods.ts';
import type { Species } from '../../domain/model.ts';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/** Words written inside the bars: short enough for a single month. */
const SHORT_LABELS: Record<PeriodKind, string> = { germinate: 'Intérieur', cover: 'Sous abri', sow: 'Extérieur', plant: 'Plantation', harvest: 'Récolte' };
const LANE = 26;

interface Props {
  /** Vegetables to show, already sorted. */
  species: Species[];
  /** Month of today, 1 to 12. */
  currentMonth: number;
  /** End of the frosts, "MM-DD". */
  frostEnd: string;
  onRemove?: ((speciesId: string) => void) | undefined;
}

/** "Quand semer": the advised periods of every vegetable of the catalogue, without planting any. */
export function AdviceGuide({ species, currentMonth, frostEnd, onRemove }: Props) {
  const [only, setOnly] = useState<PeriodKind | null>(null);
  const kinds = only ? [only] : PERIOD_KINDS;
  const rows = species
    .map((s) => ({ species: s, periods: growingPeriods(s) }))
    .filter(({ periods }) => !only || (periods !== null && periods[only].length > 0));
  const frostMonth = Number(frostEnd.slice(0, 2));
  const frostDay = Number(frostEnd.slice(3, 5));
  const frostLeft = `${((frostMonth - 1 + (frostDay - 1) / 31) / 12) * 100}%`;

  return (
    <>
      <div className="advice__filters" role="group" aria-label="Action à montrer">
        <button type="button" className="advice__filter" aria-pressed={only === null} onClick={() => setOnly(null)}>
          Toutes les actions
        </button>
        {PERIOD_KINDS.map((kind) => (
          <button key={kind} type="button" className="advice__filter" aria-pressed={only === kind} onClick={() => setOnly(only === kind ? null : kind)}>
            <span className={`advice__swatch advice__bar--${kind}`} aria-hidden="true" />
            {PERIOD_LABELS[kind]}
          </button>
        ))}
        <span className="advice__frost-key caption">
          <span className="advice__frost-mark" aria-hidden="true" />
          Fin des gelées ({frostDay} {MONTHS[frostMonth - 1]})
        </span>
      </div>
      <div className="advice__scroll" role="region" aria-label="Périodes conseillées par légume" tabIndex={0}>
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
          <ul className="gantt__rows">
            {rows.map(({ species: s, periods }) => {
              const lanes = periods ? periodLanes(periods, kinds) : [];
              return (
                <li key={s.id} className="advice__row">
                  <span className="advice__name">
                    <VegetableIcon icon={s.icon} size={32} />
                    <strong>{s.name}</strong>
                    {onRemove && (
                      <button type="button" className="gantt__remove" onClick={() => onRemove(s.id)} aria-label={`Retirer ${s.name}`}>
                        Retirer
                      </button>
                    )}
                  </span>
                  <span className="advice__track" style={{ minHeight: Math.max(lanes.length, 1) * LANE + 18 }}>
                    <span className="advice__now" style={{ left: `${((currentMonth - 1) / 12) * 100}%` }} aria-hidden="true" />
                    <span className="advice__frost" style={{ left: frostLeft }} aria-hidden="true" />
                    {!periods && <span className="gantt__unknown caption">Pas encore de périodes. Ajoute-les dans la fiche du légume.</span>}
                    {periods &&
                      lanes.flatMap((lane, i) =>
                        lane.flatMap((kind) =>
                          periods[kind].map((r) => (
                            <span
                              key={`${kind}-${r.from}`}
                              className={`advice__bar advice__bar--${kind}`}
                              style={{ top: 9 + i * LANE, left: `calc(${((r.from - 1) / 12) * 100}% + 1px)`, width: `calc(${((r.to - r.from + 1) / 12) * 100}% - 2px)` }}
                              title={`${s.name} · ${PERIOD_LABELS[kind]} : ${rangeLabel(r, MONTHS)}`}
                            >
                              <span aria-hidden="true">{SHORT_LABELS[kind]}</span>
                              <span className="visually-hidden">
                                {PERIOD_LABELS[kind]} : {rangeLabel(r, MONTHS)}.
                              </span>
                            </span>
                          )),
                        ),
                      )}
                  </span>
                </li>
              );
            })}
          </ul>
        </div>
      </div>
      <p className="caption">
        Périodes pour la Belgique, à décaler selon l'année, la météo et la variété. Semis intérieur : au chaud, pour les légumes frileux. Semis sous
        abri : en serre ou sous châssis. Pour la patate douce, le semis intérieur est la germination des tubercules. Les sources sont dans la fiche de
        chaque légume, où tu peux aussi changer les mois.
      </p>
    </>
  );
}
