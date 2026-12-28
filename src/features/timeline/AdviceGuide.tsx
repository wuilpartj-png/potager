import { useState } from 'react';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { PERIOD_KINDS, PERIOD_LABELS, growingPeriods, periodLanes, rangeLabel, type PeriodKind } from '../../domain/growingPeriods.ts';
import type { Species } from '../../domain/model.ts';
import { MONTHS, YearFilters, YearTable, YearTrack, laneTop } from './YearTable.tsx';

/** Words written inside the bars: short enough for a single month. */
const SHORT_LABELS: Record<PeriodKind, string> = { germinate: 'Intérieur', cover: 'Sous abri', sow: 'Extérieur', plant: 'Plantation', harvest: 'Récolte' };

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

  return (
    <>
      <YearFilters label="Action à montrer" allLabel="Toutes les actions" kinds={PERIOD_KINDS} labels={PERIOD_LABELS} only={only} onOnly={setOnly} frostEnd={frostEnd} />
      <YearTable label="Périodes conseillées par légume" currentMonth={currentMonth}>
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
              <YearTrack lanes={lanes.length} currentMonth={currentMonth} frostEnd={frostEnd}>
                {!periods && <span className="gantt__unknown caption">Pas encore de périodes. Ajoute-les dans la fiche du légume.</span>}
                {periods &&
                  lanes.flatMap((lane, i) =>
                    lane.flatMap((kind) =>
                      periods[kind].map((r) => (
                        <span
                          key={`${kind}-${r.from}`}
                          className={`advice__bar advice__bar--${kind}`}
                          style={{ top: laneTop(i), left: `calc(${((r.from - 1) / 12) * 100}% + 1px)`, width: `calc(${((r.to - r.from + 1) / 12) * 100}% - 2px)` }}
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
              </YearTrack>
            </li>
          );
        })}
      </YearTable>
      <p className="caption">
        Périodes pour la Belgique, à décaler selon l'année, la météo et la variété. Semis intérieur : au chaud, pour les légumes frileux. Semis sous
        abri : en serre ou sous châssis. Pour la patate douce, le semis intérieur est la germination des tubercules. Les sources sont dans la fiche de
        chaque légume, où tu peux aussi changer les mois.
      </p>
    </>
  );
}
