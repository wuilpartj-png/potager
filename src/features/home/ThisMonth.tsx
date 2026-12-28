import { Link } from 'react-router';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { byName } from '../../domain/catalogView.ts';
import { monthActions, type MonthAction } from '../../domain/growingPeriods.ts';
import type { Species } from '../../domain/model.ts';

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const TITLES: Record<MonthAction, string> = {
  germinate: "Semer à l'intérieur, au chaud",
  cover: 'Semer sous abri, en serre ou sous châssis',
  sow: 'Semer dehors',
  plant: 'Planter au potager',
};

/** "Ce mois-ci": what to sow and to plant now, from the periods of the catalogue (lot S). */
export function ThisMonth({ species, month }: { species: Species[]; month: number }) {
  const actions = monthActions([...species].sort(byName), month);
  return (
    <section className="card" aria-labelledby="this-month-title">
      <div className="card__head">
        <h2 id="this-month-title">Ce mois-ci : {MONTHS[month - 1]}</h2>
        <Link to="/frise" className="home__link">
          Voir toute l'année
        </Link>
      </div>
      {actions.length === 0 ? (
        <p className="hint">Rien à semer ni à planter ce mois-ci.</p>
      ) : (
        actions.map(({ kind, species: list }) => (
          <div key={kind} className="this-month">
            <h3 className="this-month__title">
              <span className={`this-month__mark this-month__mark--${kind}`} aria-hidden="true" />
              {TITLES[kind]}
            </h3>
            <ul className="this-month__list">
              {list.map((s) => (
                <li key={s.id}>
                  <Link to={`/catalogue?fiche=${encodeURIComponent(s.id)}`} className="this-month__plant">
                    <VegetableIcon icon={s.icon} size={24} />
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))
      )}
    </section>
  );
}
