import { useEffect, useMemo } from 'react';
import { Link } from 'react-router';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { useCatalog, useGrowing, usePlan, type Plan } from '../../data/index.ts';
import { homeSummary, type BatchToDo, type CropInPlace, type HomeSummary } from '../../domain/home.ts';
import type { SowingContainer, SowingPlace } from '../../domain/model.ts';
import { seasonOf } from '../../domain/rotation.ts';
import { cropName, todayIso } from '../../domain/sowing.ts';
import { formatDay, formatLongDate, plural } from '../../ui/format.ts';
import { BackupState } from './BackupState.tsx';
import { GardenPreview } from './GardenPreview.tsx';
import './home.css';

/** Lines of "À faire bientôt" shown before "Voir les semis". */
const MAX_TODO = 6;

/**
 * Accueil (mockup: Accueil): counters, what to do soon with its actions, crops in place and the
 * state of the saving. "Dernières récoltes" and the harvest counter come with lot 5a.
 */
export function HomePage() {
  useEffect(() => {
    document.title = 'Mon potager';
  }, []);
  const catalog = useCatalog();
  const growing = useGrowing();
  const plan = usePlan();
  const today = todayIso();
  const summary = useMemo(
    () => (catalog && growing ? homeSummary({ ...catalog, ...growing, on: today }) : null),
    [catalog, growing, today],
  );

  return (
    <div className="home">
      <div className="home__head">
        <h1 tabIndex={-1}>Au potager</h1>
        <span className="home__date">{formatLongDate(Date.now())}</span>
      </div>

      {!summary ? (
        <p className="hint">Chargement…</p>
      ) : (
        <>
          <Counters summary={summary} />
          <div className="home__layout">
            <div className="home__column">
              <ToDoCard summary={summary} season={seasonOf(today)} />
            </div>
            <div className="home__column">
              <InPlaceCard summary={summary} plan={plan} season={seasonOf(today)} />
              <BackupState />
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Counters({ summary }: { summary: HomeSummary }) {
  const toTransplant = summary.toTransplant.length;
  const ready = summary.readyToPlant.length;
  const inPlace = summary.inPlace.length;
  return (
    <div className="home-counters">
      <Link to="/semis" className="home-counter home-counter--to-transplant">
        <span className="home-counter__value">{toTransplant}</span>
        <span className="home-counter__label">{toTransplant > 1 ? 'lots à repiquer' : 'lot à repiquer'}</span>
      </Link>
      <Link to="/semis" className="home-counter home-counter--ready">
        <span className="home-counter__value">{ready}</span>
        <span className="home-counter__label">{ready > 1 ? 'lots prêts à planter' : 'lot prêt à planter'}</span>
      </Link>
      <Link to="/plan?mode=cultiver" className="home-counter home-counter--in-place">
        <span className="home-counter__value">{inPlace}</span>
        <span className="home-counter__label">{inPlace > 1 ? 'cultures en place' : 'culture en place'}</span>
      </Link>
    </div>
  );
}

const SOWN_IN: Record<SowingContainer, string> = {
  tray: 'Plaque semée',
  pots: 'Godets semés',
  plugs: 'Mottes semées',
};

const SOWN_WHERE: Record<SowingPlace, string> = {
  indoors: "à l'intérieur",
  greenhouse: 'en serre',
  outdoors: 'dehors',
};

/** "15 mars", or "15 mars 2026" outside the current season. */
function day(iso: string, season: number): string {
  return formatDay(iso, seasonOf(iso) !== season);
}

/** "À faire bientôt": batches ready to plant first (mockup), then batches to transplant. */
function ToDoCard({ summary, season }: { summary: HomeSummary; season: number }) {
  const items = [
    ...summary.readyToPlant.map((todo) => ({ todo, ready: true })),
    ...summary.toTransplant.map((todo) => ({ todo, ready: false })),
  ];
  const shown = items.slice(0, MAX_TODO);
  const more = items.length - shown.length;

  return (
    <section className="card" aria-labelledby="todo-title">
      <h2 id="todo-title">À faire bientôt</h2>
      {items.length === 0 ? (
        <p className="hint">
          Rien à repiquer ni à planter pour l'instant. Les lots de semis apparaîtront ici quand ils auront besoin de toi.
        </p>
      ) : (
        <ul className="todo-list">
          {shown.map(({ todo, ready }, index) => (
            <ToDoItem key={todo.batch.id} todo={todo} ready={ready} first={index === 0} season={season} />
          ))}
        </ul>
      )}
      {more > 0 ? (
        <Link to="/semis" className="home__link">
          {more > 1 ? `Voir les ${more} autres lots dans Semis` : "Voir l'autre lot dans Semis"}
        </Link>
      ) : (
        items.length === 0 && (
          <Link to="/semis" className="home__link">
            Ouvrir les semis
          </Link>
        )
      )}
    </section>
  );
}

function ToDoItem({ todo, ready, first, season }: { todo: BatchToDo; ready: boolean; first: boolean; season: number }) {
  const { batch, progress } = todo;
  const name = cropName(todo.species, todo.variety);
  const left = progress.remaining;
  const detail = ready
    ? `${plural(left, 'plant', 'plants')} ${left > 1 ? 'prêts' : 'prêt'} à planter, ${left > 1 ? 'repiqués' : 'repiqué'} le ${day(batch.transplantedOn ?? batch.sownOn, season)}`
    : `${SOWN_IN[batch.container]} ${SOWN_WHERE[batch.place]} le ${day(batch.sownOn, season)}, à repiquer`;
  const sowingSeason = seasonOf(batch.sownOn);

  return (
    <li className={ready ? 'todo-item todo-item--ready' : 'todo-item todo-item--to-transplant'}>
      <VegetableIcon icon={todo.species?.icon ?? ''} size={40} />
      <div className="todo-item__main">
        <span className="todo-item__name">{name}</span>
        <span className="todo-item__detail">{detail}</span>
      </div>
      {ready ? (
        <Link
          to={`/plan?mode=cultiver&lot=${batch.id}`}
          className={first ? 'button button--primary' : 'button button--strong-border'}
          aria-label={`Mettre en place : ${name}`}
        >
          Mettre en place
        </Link>
      ) : (
        <Link
          to={`/semis?saison=${sowingSeason}&lot=${batch.id}&repiquer=1`}
          className="button button--warn"
          aria-label={`Repiquer : ${name}`}
        >
          Repiquer
        </Link>
      )}
    </li>
  );
}

/** "En place": the preview of the garden, then the crops on their bed today. */
function InPlaceCard({ summary, plan, season }: { summary: HomeSummary; plan: Plan | undefined; season: number }) {
  return (
    <section className="card" aria-labelledby="in-place-title">
      <div className="card__head">
        <h2 id="in-place-title">En place</h2>
        <Link to="/plan?mode=cultiver" className="home__link">
          Ouvrir le plan
        </Link>
      </div>
      {plan && <GardenPreview plan={plan} byBed={summary.byBed} />}
      {summary.inPlace.length === 0 ? (
        <p className="hint">Aucune culture en place aujourd'hui. Ajoute-en depuis le plan, en mode Cultiver.</p>
      ) : (
        <ul className="in-place-list">
          {summary.inPlace.map((crop) => (
            <InPlaceItem key={crop.planting.id} crop={crop} season={season} />
          ))}
        </ul>
      )}
    </section>
  );
}

function InPlaceItem({ crop, season }: { crop: CropInPlace; season: number }) {
  const since = `depuis le ${day(crop.planting.startOn, season)}`;
  const removed = crop.beds.length > 0 && crop.beds.every((b) => b.archived);
  const notes = [crop.species?.perennial ? `vivace, ${since}` : since, removed ? 'planche retirée du plan' : null].filter(Boolean);
  return (
    <li className="in-place-item">
      <span className="in-place-item__beds">
        {crop.beds.length === 0 ? (
          <span className="hint">Planche inconnue</span>
        ) : (
          crop.beds.map((bed) => (
            <span key={bed.id} className="badge-plot">
              {bed.code}
            </span>
          ))
        )}
      </span>
      <span className={`family family--${crop.family?.colorKey ?? 'unknown'} in-place-item__swatch`} aria-hidden="true" />
      <span className="in-place-item__text">
        <span className="in-place-item__name">{cropName(crop.species, crop.variety)}</span>
        <span className="in-place-item__since">{notes.join(' · ')}</span>
      </span>
    </li>
  );
}
