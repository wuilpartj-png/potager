import { useState } from 'react';
import { Link, useParams } from 'react-router';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { useCatalog } from '../../data/index.ts';
import { ROTATION_SOURCES } from '../../domain/catalog.ts';
import { DEMAND_LABELS, KIND_LABELS, byName, outOfRotation } from '../../domain/catalogView.ts';
import type { Family, Species } from '../../domain/model.ts';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { GardenCard } from './GardenCard.tsx';
import { NotesCard } from './NotesCard.tsx';
import { SpeciesDialog } from './SpeciesDialog.tsx';
import { VarietiesCard } from './VarietiesCard.tsx';
import './crops.css';

/** Fiche plante (mockup: FichePlante), at #/catalogue/<species id>. */
export function PlantPage() {
  const { speciesId } = useParams();
  const catalog = useCatalog();
  const [editing, setEditing] = useState(false);
  const species = catalog?.species.find((s) => s.id === speciesId);
  usePageTitle(species?.name ?? 'Catalogue');

  if (!catalog) return <p className="hint">Chargement de la fiche…</p>;
  if (!species) {
    return (
      <div className="plant">
        <h1 tabIndex={-1}>Plante introuvable</h1>
        <p>Cette plante n'est pas dans le catalogue.</p>
        <Link to="/catalogue">Retour au catalogue</Link>
      </div>
    );
  }

  const family = catalog.families.find((f) => f.id === species.familyId);
  const relatives = catalog.species.filter((s) => s.familyId === species.familyId).sort(byName);
  const varieties = catalog.varieties.filter((v) => v.speciesId === species.id).sort(byName);

  return (
    <div className={`plant family family--${family?.colorKey ?? ''}`}>
      <nav aria-label="Fil d'Ariane" className="plant__crumbs">
        <Link to="/catalogue">Catalogue</Link> › <span aria-current="page">{species.name}</span>
      </nav>

      <header className="plant__header">
        <VegetableIcon icon={species.icon} size={88} />
        <div className="plant__title">
          <h1 tabIndex={-1}>{species.name}</h1>
          {species.latinName && <p className="plant__latin">{species.latinName}</p>}
          <ul className="plant__tags">
            {family && <li className="plant__tag plant__tag--family">{family.commonName}</li>}
            <li className="plant__tag">{KIND_LABELS[species.kind]}</li>
            <li className="plant__tag">Exigence {DEMAND_LABELS[species.demand]}</li>
            <li className="plant__tag">{species.perennial ? 'Vivace' : 'Annuelle'}</li>
          </ul>
        </div>
        <button type="button" className="button plant__edit" onClick={() => setEditing(true)}>
          Modifier la fiche
        </button>
      </header>
      <SpeciesDialog open={editing} catalog={catalog} species={species} onClose={() => setEditing(false)} />

      <div className="plant__columns">
        <div className="plant__main">
          <RotationCard species={species} family={family} relatives={relatives} />
          <VarietiesCard species={species} varieties={varieties} />
          <NotesCard species={species} />
        </div>
        <div className="plant__side">
          <GardenCard species={species} catalog={catalog} />
          <SpacingCard species={species} />
          <aside className="card plant__later" aria-labelledby="plant-later-title">
            <h2 id="plant-later-title">Prévu pour la V2</h2>
            <ul>
              <li>Associations, avec leur source et leur niveau de preuve</li>
              <li>Périodes de semis et de plantation</li>
              <li>Rendement attendu</li>
            </ul>
          </aside>
        </div>
      </div>
    </div>
  );
}

/** Spacing of the plants (lot P2): proposed when a bed is cut into places. */
function SpacingCard({ species }: { species: Species }) {
  const { plantSpacing, rowSpacing, spacingSource } = species;
  return (
    <section className="card" aria-labelledby="spacing-title">
      <h2 id="spacing-title">Espacement</h2>
      {plantSpacing === null && rowSpacing === null ? (
        <p className="hint">Pas encore d'espacement. Ajoute-le avec « Modifier la fiche ».</p>
      ) : (
        <p>
          {plantSpacing !== null && `${plantSpacing} cm entre les plants`}
          {plantSpacing !== null && rowSpacing !== null && ', '}
          {rowSpacing !== null && `${rowSpacing} cm entre les rangs`}.
        </p>
      )}
      {spacingSource && <p className="hint">Source : {spacingSource}</p>}
    </section>
  );
}

function RotationCard({ species, family, relatives }: { species: Species; family: Family | undefined; relatives: Species[] }) {
  const outside = outOfRotation(species, family);
  const singular = family?.commonName.replace(/s$/, '') ?? '';
  const names = relatives.map((s) => s.name.toLowerCase()).join(', ');

  return (
    <section className="card" aria-labelledby="rotation-title">
      <h2 id="rotation-title">Rotation</h2>
      <div className="rotation">
        {outside ? (
          <>
            <p className="rotation__delay">Hors rotation</p>
            <p>
              {species.perennial
                ? 'Cette culture reste en place plusieurs saisons : elle ne compte pas dans les rotations.'
                : `Les ${family?.commonName ?? ''} sont gardées hors rotation.`}
            </p>
          </>
        ) : (
          <>
            <p className="rotation__delay">
              <strong>{family?.returnYears}</strong> {family?.returnYears === 1 ? 'an' : 'ans'}
            </p>
            <p>
              avant de remettre une <strong>{singular}</strong> sur la même planche. La règle vaut pour toute la
              famille : {names}.
            </p>
          </>
        )}
      </div>
      {family && (
        <p className="hint">
          Ce que disent les sources : {family.returnSource} Sources :{' '}
          {ROTATION_SOURCES.map((source, index) => (
            <span key={source.url}>
              {index > 0 && ', '}
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.name}
              </a>
            </span>
          ))}
          . <Link to="/catalogue?vue=familles">Modifier le délai</Link>
        </p>
      )}
    </section>
  );
}
