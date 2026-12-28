import { Link } from 'react-router';
import { PERIOD_KINDS, PERIOD_LABELS, growingPeriods, periodText } from '../../domain/growingPeriods.ts';
import type { Species } from '../../domain/model.ts';
import { todayIso } from '../../domain/sowing.ts';
import './periods.css';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/** "Meilleurs moments" of the plant sheet: a small Gantt, one line per action, with the months in words. */
export function PeriodsCard({ species }: { species: Species }) {
  const periods = growingPeriods(species.id);
  const now = Number(todayIso().slice(5, 7));

  return (
    <section className="card" aria-labelledby="periods-title">
      <h2 id="periods-title">Meilleurs moments</h2>
      {!periods ? (
        <p className="hint">Pas de périodes connues pour ce légume ajouté à ton catalogue.</p>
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
          <p className="hint">
            Pour un climat tempéré (Belgique), à décaler selon l'année et la variété. <Link to="/frise">Voir tous les légumes</Link>
          </p>
        </>
      )}
    </section>
  );
}
