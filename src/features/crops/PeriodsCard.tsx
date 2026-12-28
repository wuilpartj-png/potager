import { useState } from 'react';
import { Link } from 'react-router';
import { updateSpecies } from '../../data/index.ts';
import { PERIOD_KINDS, PERIOD_LABELS, advisedPeriods, growingPeriods, periodSources, periodText } from '../../domain/growingPeriods.ts';
import type { Species } from '../../domain/model.ts';
import { todayIso } from '../../domain/sowing.ts';
import { PeriodsDialog } from './PeriodsDialog.tsx';
import './periods.css';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** "Meilleurs moments" of the plant sheet: a small Gantt, one line per action, with the months in words. */
export function PeriodsCard({ species }: { species: Species }) {
  const [editing, setEditing] = useState(false);
  const periods = growingPeriods(species);
  const { sources, usual } = periodSources(species.id);
  const changed = species.periods !== null && advisedPeriods(species.id) !== null;
  const now = Number(todayIso().slice(5, 7));

  return (
    <section className="card" aria-labelledby="periods-title">
      <div className="card__head">
        <h2 id="periods-title">Meilleurs moments</h2>
        <button type="button" className="button" onClick={() => setEditing(true)}>
          {periods ? 'Modifier les périodes' : 'Ajouter des périodes'}
        </button>
      </div>
      <PeriodsDialog open={editing} species={species} onClose={() => setEditing(false)} />
      {!periods ? (
        <p className="hint">Pas encore de périodes pour ce légume. Ajoute-les pour le voir dans le calendrier.</p>
      ) : (
        <>
          <div className="periods">
            <div className="periods__row" aria-hidden="true">
              <span />
              <span className="periods__track">
                {MONTHS.map((m, i) => (
                  <span key={m} className={i + 1 === now ? 'periods__month periods__month--now' : 'periods__month'}>
                    {m.charAt(0).toUpperCase()}
                  </span>
                ))}
              </span>
            </div>
            <ul className="periods__list">
              {PERIOD_KINDS.map((kind) => (
                <li key={kind} className="periods__row">
                  <span className="periods__label">
                    <strong>{PERIOD_LABELS[kind]}</strong>
                    <span className="caption">{periodText(periods[kind], MONTHS) || 'Pas pour ce légume'}</span>
                  </span>
                  <span className="periods__track" aria-hidden="true">
                    {MONTHS.map((m, i) => {
                      const on = periods[kind].some((r) => r.from <= i + 1 && i + 1 <= r.to);
                      return <span key={m} className={on ? `periods__cell periods__cell--${kind}` : 'periods__cell'} />;
                    })}
                  </span>
                </li>
              ))}
            </ul>
          </div>
          {changed && (
            <div className="periods__changed">
              <p className="hint">Tu as modifié ces périodes.</p>
              <button type="button" className="button" onClick={() => void updateSpecies(species.id, { periods: null })}>
                Revenir aux périodes conseillées
              </button>
            </div>
          )}
          <p className="hint">
            {species.periods === null && (
              <>
                Pour la Belgique, à décaler selon l'année et la variété.{' '}
                {sources.length > 0 && (
                  <>
                    {sources.length > 1 ? 'Sources' : 'Source'} :{' '}
                    {sources.map((source, index) => (
                      <span key={source.url}>
                        {index > 0 && ', '}
                        <a href={source.url} target="_blank" rel="noreferrer">
                          {source.name}
                        </a>
                      </span>
                    ))}
                    .{' '}
                  </>
                )}
                {usual.length > 0 && <>Valeur usuelle, sans source belge : {usual.map((kind) => PERIOD_LABELS[kind].toLowerCase()).join(', ')}. </>}
              </>
            )}
            <Link to="/frise">Voir tous les légumes</Link>
          </p>
        </>
      )}
    </section>
  );
}
