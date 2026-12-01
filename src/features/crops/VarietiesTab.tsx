import type { Catalog } from '../../data/index.ts';
import { byName, searchKey } from '../../domain/catalogView.ts';

interface Props {
  catalog: Catalog;
  query: string;
}

/** Tab "Variétés": every variety, with its species and notes. */
export function VarietiesTab({ catalog, query }: Props) {
  const speciesById = new Map(catalog.species.map((s) => [s.id, s]));
  const key = searchKey(query);
  const varieties = catalog.varieties
    .filter((v) => key === '' || searchKey(`${v.name} ${speciesById.get(v.speciesId)?.name ?? ''}`).includes(key))
    .sort(byName);

  if (catalog.varieties.length === 0) {
    return <p className="catalog__empty">Aucune variété pour l'instant. Tu les ajoutes depuis la fiche de chaque plante.</p>;
  }
  if (varieties.length === 0) {
    return <p className="catalog__empty">Aucune variété ne correspond à ta recherche.</p>;
  }
  return (
    <table className="data-table">
      <thead>
        <tr>
          <th scope="col">Variété</th>
          <th scope="col">Plante</th>
          <th scope="col">Mes notes</th>
        </tr>
      </thead>
      <tbody>
        {varieties.map((variety) => (
          <tr key={variety.id}>
            <td>
              <strong>{variety.name}</strong>
            </td>
            <td>{speciesById.get(variety.speciesId)?.name ?? '?'}</td>
            <td>{variety.notes}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
