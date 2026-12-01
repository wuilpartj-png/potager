import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import type { Catalog } from '../../data/index.ts';
import {
  DEMAND_LABELS,
  KIND_LABELS,
  byCommonName,
  countLabel,
  filterSpecies,
  outOfRotation,
  returnLabel,
  speciesSummary,
} from '../../domain/catalogView.ts';
import type { Demand, Family, Id, Species, SpeciesKind } from '../../domain/model.ts';

interface Props {
  catalog: Catalog;
  query: string;
}

/** Tab "Espèces": one card per species, filtered by family, type and demand. */
export function SpeciesTab({ catalog, query }: Props) {
  const [familyId, setFamilyId] = useState<Id | null>(null);
  const [kind, setKind] = useState<SpeciesKind | null>(null);
  const [demand, setDemand] = useState<Demand | null>(null);

  const familiesById = useMemo(() => new Map(catalog.families.map((f) => [f.id, f])), [catalog.families]);
  const varietyCounts = useMemo(() => {
    const counts = new Map<Id, number>();
    for (const v of catalog.varieties) counts.set(v.speciesId, (counts.get(v.speciesId) ?? 0) + 1);
    return counts;
  }, [catalog.varieties]);
  // Chips: the families that have species.
  const chipFamilies = catalog.families
    .filter((f) => catalog.species.some((s) => s.familyId === f.id))
    .sort(byCommonName);
  const shown = filterSpecies(catalog.species, catalog.varieties, { query, familyId, kind, demand });

  return (
    <>
      <div className="catalog__filters">
        <div className="chips" role="group" aria-label="Familles">
          <button type="button" className="chip chip--all" aria-pressed={familyId === null} onClick={() => setFamilyId(null)}>
            Toutes
          </button>
          {chipFamilies.map((family) => (
            <button
              key={family.id}
              type="button"
              className={`chip family family--${family.colorKey}`}
              aria-pressed={familyId === family.id}
              onClick={() => setFamilyId(familyId === family.id ? null : family.id)}
            >
              <span className="chip__dot" aria-hidden="true" />
              {family.commonName}
            </button>
          ))}
        </div>
        <div className="catalog__selects">
          <label className="field-inline">
            Type
            <select
              className="select"
              value={kind ?? ''}
              onChange={(event) => setKind((event.target.value || null) as SpeciesKind | null)}
            >
              <option value="">Tous</option>
              {Object.entries(KIND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          <label className="field-inline">
            Exigence
            <select
              className="select"
              value={demand ?? ''}
              onChange={(event) => setDemand((event.target.value || null) as Demand | null)}
            >
              <option value="">Toutes</option>
              {Object.entries(DEMAND_LABELS).map(([value, label]) => (
                <option key={value} value={value}>
                  {label.charAt(0).toUpperCase() + label.slice(1)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {shown.length === 0 ? (
        <p className="catalog__empty">Aucune plante ne correspond. Essaie un autre mot ou enlève un filtre.</p>
      ) : (
        <ul className="species-grid">
          {shown.map((species) => (
            <li key={species.id}>
              <SpeciesCard
                species={species}
                family={familiesById.get(species.familyId)}
                varieties={varietyCounts.get(species.id) ?? 0}
              />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

function SpeciesCard({ species, family, varieties }: { species: Species; family: Family | undefined; varieties: number }) {
  const outside = outOfRotation(species, family);
  return (
    <Link to={`/catalogue/${species.id}`} className={`species-card${outside ? ' species-card--perennial' : ''}`}>
      <div className="species-card__head">
        <VegetableIcon icon={species.icon} />
        <div>
          <h2 className="species-card__name">{species.name}</h2>
          {family && <span className={`family family--${family.colorKey} family-tag`}>{family.commonName}</span>}
        </div>
      </div>
      <p className="species-card__summary">{speciesSummary(species)}</p>
      <p className="species-card__foot">
        {outside ? (
          <strong>Hors rotation</strong>
        ) : (
          <span>
            Retour : <strong>{returnLabel(family?.returnYears ?? null)}</strong>
          </span>
        )}
        <span>{countLabel(varieties, 'variété', 'variétés')}</span>
      </p>
    </Link>
  );
}
