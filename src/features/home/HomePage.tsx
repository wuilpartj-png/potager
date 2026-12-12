import { useEffect, useMemo } from 'react';
import { Picto } from '../../assets/pictos.tsx';
import { Link } from 'react-router';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { useCatalog, useGrowing, useHarvests, usePlan, type Plan } from '../../data/index.ts';
import { filterHarvests, formatQuantity, formatTotals, harvestRows, harvestTotals, type HarvestRow } from '../../domain/harvest.ts';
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

/** Lines of "Dernières récoltes". */
const LATEST_HARVESTS = 5;

/**
 * Accueil (mockup: Accueil): counters, what to do soon with its actions, the latest harvests, crops
 * in place and the state of the saving.
 */
export function HomePage() {
  useEffect(() => {
    document.title = 'Mon potager';
  }, []);
  const catalog = useCatalog();
  const growing = useGrowing();
  const plan = usePlan();
  const harvests = useHarvests();
  const today = todayIso();
  const summary = useMemo(
    () => (catalog && growing ? homeSummary({ ...catalog, ...growing, on: today }) : null),
    [catalog, growing, today],
  );
  const rows = useMemo(
    () => (catalog && growing && harvests ? harvestRows({ ...catalog, ...growing, harvests }) : null),
    [catalog, growing, harvests],
  );

  return (
    <div className="home">
      <div className="home__head">
        <h1 tabIndex={-1} className="page-title">
        <Picto name="home" size={40} />
        Au potager
      </h1>
        <span className="home__date">{formatLongDate(Date.now())}</span>
      </div>

      {!summary || !rows ? (
        <p className="hint">Chargement…</p>
      ) : (
        <>
          <Counters summary={summary} rows={rows} season={seasonOf(today)} />
          <div className="home__layout">
            <div className="home__column">
              <ToDoCard summary={summary} season={seasonOf(today)} />
              <LatestHarvests rows={rows} season={seasonOf(today)} />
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

function Counters({ summary, rows, season }: { summary: HomeSummary; rows: HarvestRow[]; season: number }) {
  const toTransplant = summary.toTransplant.length;
  const ready = summary.readyToPlant.length;
  const inPlace = summary.inPlace.length;
  return (
    <div className="home-counters">
      <Link to="/semis" className="home-counter home-counter--to-transplant">
        <Picto name="transplant" size={48} className="home-counter__picto" />
        <span className="home-counter__value">{toTransplant}</span>
        <span className="home-counter__label">{toTransplant > 1 ? 'lots à repiquer' : 'lot à repiquer'}</span>
      </Link>
      <Link to="/semis" className="home-counter home-counter--ready">
        <Picto name="ready" size={48} className="home-counter__picto" />
        <span className="home-counter__value">{ready}</span>
        <span className="home-counter__label">{ready > 1 ? 'lots prêts à planter' : 'lot prêt à planter'}</span>
      </Link>
      <Link to="/plan?mode=cultiver" className="home-counter home-counter--in-place">
        <Picto name="in-place" size={48} className="home-counter__picto" />
        <span className="home-counter__value">{inPlace}</span>
        <span className="home-counter__label">{inPlace > 1 ? 'cultures en place' : 'culture en place'}</span>
      </Link>
      <HarvestCounter rows={rows} season={season} />
    </div>
  );
}

/**
 * "2,4 kg récoltés en 2027 (+ 6 pièces)": the weight first, the other units beside it, never
 * converted (R12).
 */
function HarvestCounter({ rows, season }: { rows: HarvestRow[]; season: number }) {
  const totals = harvestTotals(filterHarvests(rows, { season }).map((r) => r.harvest));
  let value = '0';
  let label = `récolte en ${season}`;
  let rest = '';
  if (totals.kg > 0) {
    value = formatTotals({ ...totals, pieces: 0, bunches: 0 });
    label = `récoltés en ${season}`;
    rest = formatTotals({ ...totals, kg: 0 });
  } else if (totals.pieces > 0) {
    value = totals.pieces.toLocaleString('fr-FR');
    label = `${totals.pieces > 1 ? 'pièces récoltées' : 'pièce récoltée'} en ${season}`;
    rest = formatTotals({ ...totals, kg: 0, pieces: 0 });
  } else if (totals.bunches > 0) {
    value = totals.bunches.toLocaleString('fr-FR');
    label = `${totals.bunches > 1 ? 'bottes récoltées' : 'botte récoltée'} en ${season}`;
  }
  return (
    <Link to={`/recoltes?saison=${season}`} className="home-counter home-counter--harvests">
      <Picto name="harvest" size={48} className="home-counter__picto" />
      <span className="home-counter__value">{value}</span>
      <span className="home-counter__label">
        {label}
        {rest !== 'rien' && rest !== '' && ` (+ ${rest})`}
      </span>
    </Link>
  );
}

/** "Dernières récoltes" (mockup: Accueil), under "À faire bientôt". */
function LatestHarvests({ rows, season }: { rows: HarvestRow[]; season: number }) {
  const latest = rows.slice(0, LATEST_HARVESTS);
  return (
    <section className="card" aria-labelledby="latest-harvests-title">
      <div className="card__head">
        <h2 id="latest-harvests-title">Dernières récoltes</h2>
        <Link to="/recoltes" className="home__link">
          {latest.length ? 'Tout voir' : 'Ajouter une récolte'}
        </Link>
      </div>
      {latest.length === 0 ? (
        <p className="hint">Aucune récolte notée pour l'instant. Elles apparaîtront ici, les plus récentes en premier.</p>
      ) : (
        <table className="data-table latest-harvests">
          <caption className="visually-hidden">Les {latest.length} dernières récoltes</caption>
          <thead className="visually-hidden">
            <tr>
              <th scope="col">Date</th>
              <th scope="col">Culture</th>
              <th scope="col">Planche</th>
              <th scope="col">Quantité</th>
            </tr>
          </thead>
          <tbody>
            {latest.map((row) => (
              <tr key={row.harvest.id}>
                <td className="latest-harvests__date">{day(row.harvest.harvestedOn, season)}</td>
                <td className="latest-harvests__name">{row.name}</td>
                <td>{row.bedCode && <span className="badge-plot">{row.bedCode}</span>}</td>
                <td className="latest-harvests__quantity">{formatQuantity(row.harvest.quantity, row.harvest.unit)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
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
