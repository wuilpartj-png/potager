import type { Catalog } from '../../data/index.ts';
import type { Bed, IsoDate, Planting } from '../../domain/model.ts';
import { SHARE_LABELS, cropName } from '../../domain/sowing.ts';
import { formatDay, formatMeters } from '../../ui/format.ts';

/** "Tomate Cœur de bœuf" for a crop on a bed. */
export function plantingName(catalog: Catalog, planting: Planting): string {
  const variety = catalog.varieties.find((v) => v.id === planting.varietyId);
  const species = variety && catalog.species.find((s) => s.id === variety.speciesId);
  return cropName(species, variety);
}

/** Code, name and size of a bed, at the top of its panel (mockup: Plan, Cultiver). */
export function BedHead({ bed, gardenName }: { bed: Bed; gardenName: string | null }) {
  return (
    <div className="crop-panel__head">
      <span className="badge-plot badge-plot--large" aria-hidden="true">
        {bed.code}
      </span>
      <div>
        <h2 id="crop-bed-title">Planche {bed.code}</h2>
        <p className="caption">
          {gardenName ?? 'Planche seule'} · {formatMeters(bed.width)} × {formatMeters(bed.length)} m
        </p>
      </div>
    </div>
  );
}

interface Props {
  bed: Bed;
  gardenName: string | null;
  catalog: Catalog;
  /** Crops on the bed today, with those of the beds it replaces (R5). */
  inPlace: Planting[];
  today: IsoDate;
  onAddHere: () => void;
}

/** A bed clicked outside a placement: what grows there now, and adding a crop on it. */
export function CropBedPanel({ bed, gardenName, catalog, inPlace, today, onAddHere }: Props) {
  const season = today.slice(0, 4);
  return (
    <section className="plan-panel__section" aria-labelledby="crop-bed-title">
      <BedHead bed={bed} gardenName={gardenName} />
      <h3 className="crop-panel__title">En place</h3>
      {inPlace.length === 0 ? (
        <p className="hint">Rien en place aujourd'hui.</p>
      ) : (
        <ul className="crop-list">
          {inPlace.map((planting) => (
            <li key={planting.id}>
              <strong>{plantingName(catalog, planting)}</strong>
              <span className="caption">
                Depuis le {formatDay(planting.startOn, planting.startOn.slice(0, 4) !== season)} · {SHARE_LABELS[planting.share]}
              </span>
            </li>
          ))}
        </ul>
      )}
      <button type="button" className="button button--strong-border" onClick={onAddHere}>
        Ajouter une culture ici
      </button>
    </section>
  );
}
