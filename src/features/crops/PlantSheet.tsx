import { useState, type ReactNode } from 'react';
import { Link } from 'react-router';
import { TraitIcon, type TraitIconName } from '../../assets/traitIcons.tsx';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import type { Catalog } from '../../data/index.ts';
import { ROTATION_SOURCES } from '../../domain/catalog.ts';
import { DEMAND_LABELS, KIND_LABELS, byName, countLabel, outOfRotation } from '../../domain/catalogView.ts';
import type { Species } from '../../domain/model.ts';
import { GardenCard } from './GardenCard.tsx';
import { NotesCard } from './NotesCard.tsx';
import { PeriodsCard } from './PeriodsCard.tsx';
import { SpeciesDialog } from './SpeciesDialog.tsx';
import { VarietiesCard } from './VarietiesCard.tsx';

/**
 * Content of a plant sheet: the header, the characteristics in a table with an icon per row, then the
 * varieties, the crops in the garden and the notes. Shown in the side panel of the catalogue and on
 * the page #/catalogue/<species id>.
 */
export function PlantSheet({ species, catalog, titleId }: { species: Species; catalog: Catalog; titleId?: string }) {
  const [editing, setEditing] = useState(false);
  const family = catalog.families.find((f) => f.id === species.familyId);
  const relatives = catalog.species.filter((s) => s.familyId === species.familyId).sort(byName);
  const varieties = catalog.varieties.filter((v) => v.speciesId === species.id).sort(byName);
  const outside = outOfRotation(species, family);
  const singular = family?.commonName.replace(/s$/, '') ?? '';
  const cm = (value: number | null) => (value === null ? 'Pas encore renseigné' : `${value} cm`);

  const rows: Array<{ icon: TraitIconName; label: string; value: ReactNode }> = [
    { icon: 'family', label: 'Famille', value: family ? `${family.commonName} (${relatives.map((s) => s.name.toLowerCase()).join(', ')})` : '—' },
    { icon: 'kind', label: 'Partie récoltée', value: KIND_LABELS[species.kind] },
    { icon: 'demand', label: 'Exigence', value: DEMAND_LABELS[species.demand].replace(/^./, (c) => c.toUpperCase()) },
    {
      icon: species.perennial ? 'perennial' : 'annual',
      label: 'Cycle',
      value: species.perennial ? 'Vivace : reste en place plusieurs saisons' : 'Annuelle',
    },
    {
      icon: 'rotation',
      label: 'Rotation',
      value: outside ? (
        <strong>Hors rotation</strong>
      ) : (
        <>
          <strong>
            {family?.returnYears} {family?.returnYears === 1 ? 'an' : 'ans'}
          </strong>{' '}
          avant de remettre une {singular} sur la même planche
        </>
      ),
    },
    { icon: 'spacing', label: 'Entre les plants', value: cm(species.plantSpacing) },
    { icon: 'rows', label: 'Entre les rangs', value: cm(species.rowSpacing) },
    { icon: 'varieties', label: 'Variétés', value: countLabel(varieties.length, 'variété', 'variétés') },
  ];

  return (
    <div className={`plant family family--${family?.colorKey ?? ''}`}>
      <header className="plant__header">
        <VegetableIcon icon={species.icon} size={72} />
        <div className="plant__title">
          <h1 id={titleId} tabIndex={-1}>
            {species.name}
          </h1>
          {species.latinName && <p className="plant__latin">{species.latinName}</p>}
        </div>
        <button type="button" className="button plant__edit" onClick={() => setEditing(true)}>
          Modifier la fiche
        </button>
      </header>
      <SpeciesDialog open={editing} catalog={catalog} species={species} onClose={() => setEditing(false)} />

      <PeriodsCard species={species} />

      <section className="card" aria-labelledby="traits-title">
        <h2 id="traits-title">Caractéristiques</h2>
        <table className="traits">
          <tbody>
            {rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">
                  <TraitIcon name={row.icon} />
                  {row.label}
                </th>
                <td>{row.value}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="hint">
          <TraitIcon name="source" size={16} /> Rotation : {family?.returnSource ?? ''} Sources :{' '}
          {ROTATION_SOURCES.map((source, index) => (
            <span key={source.url}>
              {index > 0 && ', '}
              <a href={source.url} target="_blank" rel="noreferrer">
                {source.name}
              </a>
            </span>
          ))}
          . <Link to="/catalogue?vue=familles">Modifier le délai</Link>
          {species.spacingSource && (
            <>
              <br />
              Espacement : {species.spacingSource}
            </>
          )}
        </p>
      </section>

      <VarietiesCard species={species} varieties={varieties} />
      <GardenCard species={species} catalog={catalog} />
      <NotesCard species={species} />
    </div>
  );
}
