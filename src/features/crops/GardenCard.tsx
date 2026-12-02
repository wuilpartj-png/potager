import { useMemo } from 'react';
import { Link } from 'react-router';
import { useGrowing, useHarvests, type Catalog } from '../../data/index.ts';
import { formatTotals, speciesCrops } from '../../domain/harvest.ts';
import type { Species } from '../../domain/model.ts';
import { UNSPECIFIED_VARIETY } from '../../domain/sowing.ts';

/** Crops listed before "Voir les récoltes". */
const MAX_CROPS = 8;

/**
 * "Dans ton jardin" of the plant page (mockup: FichePlante): each crop of the species, latest first,
 * with its bed, its season, its variety and what it gave (R12: each unit apart). The chart by season
 * of the mockup comes with the summary in bars (lot 5b).
 */
export function GardenCard({ species, catalog }: { species: Species; catalog: Catalog }) {
  const growing = useGrowing();
  const harvests = useHarvests();
  const crops = useMemo(
    () => (growing && harvests ? speciesCrops(species.id, { ...growing, harvests, varieties: catalog.varieties }) : null),
    [growing, harvests, species.id, catalog.varieties],
  );
  const lower = species.name.toLocaleLowerCase('fr-FR');

  return (
    <section className="card" aria-labelledby="garden-card-title">
      <h2 id="garden-card-title">Dans ton jardin</h2>
      {!crops ? (
        <p className="hint">Chargement…</p>
      ) : crops.length === 0 ? (
        <p className="hint">Pas encore de {lower} sur tes planches. Ajoute-la depuis le plan, en mode Cultiver.</p>
      ) : (
        <ul className="garden-crops">
          {crops.slice(0, MAX_CROPS).map((crop) => {
            const variety = crop.variety && crop.variety.name !== UNSPECIFIED_VARIETY ? crop.variety.name : null;
            return (
              <li key={crop.planting.id} className="garden-crop">
                {crop.bedCode ? <span className="badge-plot">{crop.bedCode}</span> : <span className="hint">–</span>}
                <span className="garden-crop__text">
                  <strong>{crop.planting.startOn.slice(0, 4)}</strong>
                  {variety && ` · ${variety}`}
                </span>
                <span className="garden-crop__total">{crop.harvestCount ? formatTotals(crop.totals) : 'pas de récolte'}</span>
              </li>
            );
          })}
        </ul>
      )}
      {crops && crops.length > 0 && (
        <Link to={`/recoltes?espece=${species.id}`} className="garden-card__link">
          Voir les récoltes de {lower}
        </Link>
      )}
    </section>
  );
}
