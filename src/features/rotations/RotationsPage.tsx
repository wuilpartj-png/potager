import { Link, useSearchParams } from 'react-router';
import { RotationIcon } from '../../ui/icons.tsx';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { useCatalog, useCurrentSeason, useGrowing, usePlan } from '../../data/index.ts';
import type { Bed, Family } from '../../domain/model.ts';
import { isPlanned, rotation, seasonOf, type BedCrop, type Rotation } from '../../domain/rotation.ts';
import { todayIso } from '../../domain/sowing.ts';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import './rotations.css';

/** Seasons shown: the current one and the three before, as in the mockup. */
const SEASONS_SHOWN = 4;

type View = 'cultures' | 'familles';

/** "Rotations" (mockup: Rotations): what grew on each bed, season after season, and what to avoid next year. */
export function RotationsPage() {
  usePageTitle('Rotations');
  const plan = usePlan();
  const growing = useGrowing();
  const catalog = useCatalog();
  const [params, setParams] = useSearchParams();
  const view: View = params.get('vue') === 'familles' ? 'familles' : 'cultures';
  const askedGarden = params.get('potager') ?? '';
  // An unknown garden (removed since) shows every bed.
  const gardenId = plan?.gardens.some((g) => g.id === askedGarden) ? askedGarden : '';
  // R15: the season opened ahead of time, or the year of today.
  const current = useCurrentSeason() ?? seasonOf(todayIso());
  const seasons = Array.from({ length: SEASONS_SHOWN }, (_, i) => current - SEASONS_SHOWN + 1 + i);
  const next = current + 1;

  function show(patch: { vue?: View; potager?: string }) {
    const search: Record<string, string> = {};
    const v = patch.vue ?? view;
    const g = patch.potager ?? gardenId;
    if (v === 'familles') search.vue = v;
    if (g) search.potager = g;
    setParams(search, { replace: true });
  }

  const head = (
    <div className="rotations__head">
      <h1 tabIndex={-1} className="page-title">
        <RotationIcon size={28} />
        Rotations
      </h1>
      <p className="rotations__intro">
        Ce qui a poussé sur chaque planche, de {seasons[0]} à {current}
      </p>
      {plan && plan.gardens.length > 1 && (
        <label className="field-inline rotations__filter">
          Potager
          <select className="select" value={gardenId} onChange={(event) => show({ potager: event.target.value })}>
            <option value="">Tous</option>
            {plan.gardens.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <div className="segmented" role="group" aria-label="Montrer">
        <button type="button" aria-pressed={view === 'cultures'} onClick={() => show({ vue: 'cultures' })}>
          Cultures
        </button>
        <button type="button" aria-pressed={view === 'familles'} onClick={() => show({ vue: 'familles' })}>
          Familles
        </button>
      </div>
    </div>
  );

  if (!plan || !growing || !catalog) {
    return (
      <div className="rotations">
        {head}
        <p className="hint">Chargement…</p>
      </div>
    );
  }

  const rot = rotation({ ...catalog, beds: growing.beds, plantings: growing.plantings, currentSeason: current });
  const beds = plan.beds
    .filter((b) => !gardenId || b.gardenId === gardenId)
    .sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true }));
  const rows = beds.map((bed) => {
    const cells = seasons.map((season) => rot.crops(bed.id, season));
    return { bed, cells, perennials: perennialBand(cells.flat()) };
  });
  // The notes explain only what the table shows: a band of perennials hides its cells.
  const shown = rows.filter((r) => !r.perennials).flatMap((r) => r.cells.flat());
  const anyDespite = shown.some((c) => c.planting.placedDespiteAlert);
  const anyGoesOn = shown.some((c) => c.goesOn || c.fromBefore);
  const families = catalog.families.filter((f) => f.returnYears !== null);

  return (
    <div className="rotations">
      {head}
      {plan.beds.length === 0 ? (
        <p className="hint">
          Aucune planche pour l'instant. Dessine tes potagers et leurs planches dans <Link to="/plan">le plan</Link>.
        </p>
      ) : beds.length === 0 ? (
        <p className="hint">Aucune planche dans ce potager.</p>
      ) : (
        <div className="rotations__table card" role="region" aria-label="Tableau des rotations" tabIndex={0}>
          <table>
            <caption className="visually-hidden">
              {view === 'cultures' ? 'Cultures' : 'Familles'} de chaque planche par saison, et familles à éviter en {next}
            </caption>
            <thead>
              <tr>
                <th scope="col">Planche</th>
                {seasons.map((season) => (
                  <th key={season} scope="col" className={season === current ? 'rotations__current' : undefined}>
                    {season === current ? `${season} · en cours` : season}
                  </th>
                ))}
                <th scope="col" className="rotations__avoid-head">
                  À éviter en {next}
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ bed, cells, perennials }) => (
                <BedRow
                  key={bed.id}
                  bed={bed}
                  cells={cells}
                  perennials={perennials}
                  seasons={seasons}
                  current={current}
                  next={next}
                  view={view}
                  rot={rot}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {(anyDespite || anyGoesOn) && (
        <div className="rotations__notes">
          {anyDespite && (
            <p className="rotations__note rotations__note--despite">
              <strong>Case rayée :</strong> la culture a été plantée malgré l'alerte de rotation. L'appli l'avait signalé, et le choix
              reste noté.
            </p>
          )}
          {anyGoesOn && (
            <p className="rotations__note">
              <strong>Flèches :</strong> une culture à cheval sur deux saisons (ail planté en octobre, poireaux d'hiver) compte dans
              les deux années : « Ail → » puis « → Ail ».
            </p>
          )}
        </div>
      )}

      <ul className="rotations__legend" aria-label="Délai de retour de chaque famille">
        {families.map((f) => (
          <li key={f.id} className={`family family--${f.colorKey} rotation-chip`}>
            {f.commonName} · {f.returnYears} ans
          </li>
        ))}
      </ul>
    </div>
  );
}

interface RowProps {
  bed: Bed;
  cells: BedCrop[][];
  /** Perennials still in place, when the bed has nothing else (R4); null otherwise. */
  perennials: BedCrop[] | null;
  seasons: number[];
  current: number;
  next: number;
  view: View;
  rot: Rotation;
}

function BedRow({ bed, cells, perennials, seasons, current, next, view, rot }: RowProps) {
  const perennialOnly = perennials !== null;
  const avoid = rot.blockedFamilies(bed.id, next).map((a) => a.family.commonName);

  return (
    <tr>
      <th scope="row">
        <span className="badge-plot">{bed.code}</span>
      </th>
      {perennialOnly ? (
        <td colSpan={seasons.length}>
          <PerennialBand crops={perennials} />
        </td>
      ) : (
        cells.map((crops, i) => (
          <td key={seasons[i]} className={seasons[i] === current ? 'rotations__current' : undefined}>
            <Cell crops={crops} view={view} isCurrent={seasons[i] === current} />
          </td>
        ))
      )}
      <td className={perennialOnly ? 'rotations__out' : 'rotations__avoid'}>
        {perennialOnly ? 'Hors rotation' : avoid.length > 0 ? avoid.join(', ') : <span className="rotations__none">Rien à éviter</span>}
      </td>
    </tr>
  );
}

function Cell({ crops, view, isCurrent }: { crops: BedCrop[]; view: View; isCurrent: boolean }) {
  if (crops.length === 0) {
    return isCurrent ? <span className="rotation-chip rotation-chip--free">Libre</span> : <span className="visually-hidden">Rien</span>;
  }
  // In "Familles", one chip per family of the season (R1); a crop placed despite the alert keeps its hatching.
  const shown = view === 'familles' ? uniqueByFamily(crops) : crops;
  return (
    <span className="rotation-chips">
      {shown.map((crop) => (
        <Chip key={crop.planting.id} crop={crop} label={view === 'familles' ? crop.family.commonName : crop.species.name} photo={view !== 'familles'} />
      ))}
    </span>
  );
}

function Chip({ crop, label, photo }: { crop: BedCrop; label: string; photo?: boolean }) {
  const despite = crop.planting.placedDespiteAlert;
  const className = `family family--${crop.family.colorKey} rotation-chip${despite ? ' rotation-chip--despite' : ''}`;
  return (
    <span className={className} title={crop.variety.name !== crop.species.name ? `${crop.species.name} ${crop.variety.name}` : undefined}>
      {photo && <VegetableIcon icon={crop.species.icon} size={28} />}
      {crop.fromBefore ? (
        <>
          <span aria-hidden="true">→ </span>
          {label}
          <span className="visually-hidden"> (suite de la saison précédente)</span>
        </>
      ) : (
        label
      )}
      {crop.goesOn && !crop.fromBefore && (
        <>
          <span aria-hidden="true"> →</span>
          <span className="visually-hidden"> (continue la saison suivante)</span>
        </>
      )}
      {despite && (
        <>
          <span aria-hidden="true"> !</span>
          <span className="visually-hidden"> (plantée malgré l'alerte)</span>
        </>
      )}
    </span>
  );
}

/**
 * R4: a bed whose crops are all perennial species (strawberries…), at least one still in place,
 * stays out of rotation: one band across the seasons. Returns the crops in place, or null.
 * An annual of a family with no delay is not a perennial: it keeps its cells.
 */
function perennialBand(crops: BedCrop[]): BedCrop[] | null {
  if (crops.length === 0 || !crops.every((c) => c.species.perennial)) return null;
  const inPlace = crops.filter((c) => c.planting.endOn === null && !isPlanned(c.planting, todayIso()));
  return inPlace.length > 0 ? [...new Map(inPlace.map((c) => [c.planting.id, c])).values()] : null;
}

function PerennialBand({ crops }: { crops: BedCrop[] }) {
  const names = [...new Set(crops.map((c) => c.species.name))];
  const since = Math.min(...crops.map((c) => seasonOf(c.planting.startOn)));
  const first = crops[0] as BedCrop;
  return (
    <span className={`family family--${first.family.colorKey} rotation-band`}>
      {names.join(', ')} · vivace, en place depuis {since}
    </span>
  );
}

/** One chip per family: hatched if one of its crops is, "→" if one goes on, "→ …" only if all come from before. */
function uniqueByFamily(crops: BedCrop[]): BedCrop[] {
  const byFamily = new Map<Family['id'], BedCrop[]>();
  for (const crop of crops) byFamily.set(crop.family.id, [...(byFamily.get(crop.family.id) ?? []), crop]);
  return [...byFamily.values()].map((group) => {
    const first = group[0] as BedCrop;
    return {
      ...first,
      goesOn: group.some((c) => c.goesOn),
      fromBefore: group.every((c) => c.fromBefore),
      planting: { ...first.planting, placedDespiteAlert: group.some((c) => c.planting.placedDespiteAlert) },
    };
  });
}
