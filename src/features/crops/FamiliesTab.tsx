import { updateFamily, type Catalog } from '../../data/index.ts';
import { ROTATION_SOURCES } from '../../domain/catalog.ts';
import { byCommonName, returnLabel, searchKey } from '../../domain/catalogView.ts';

const DELAYS = [1, 2, 3, 4, 5, 6, 7, 8];

interface Props {
  catalog: Catalog;
  query: string;
}

/** Tab "Familles": return delay of each family, with what the sources say (R6: editable). */
export function FamiliesTab({ catalog, query }: Props) {
  const key = searchKey(query);
  const families = catalog.families
    .filter((f) => key === '' || searchKey(`${f.commonName} ${f.botanicalName}`).includes(key))
    .sort(byCommonName);

  return (
    <>
      {families.length === 0 ? (
        <p className="catalog__empty">Aucune famille ne correspond à ta recherche.</p>
      ) : (
        <table className="data-table">
          <thead>
            <tr>
              <th scope="col">Famille</th>
              <th scope="col">Ce que disent les sources</th>
              <th scope="col">Délai de retour</th>
              <th scope="col">Espèces</th>
            </tr>
          </thead>
          <tbody>
            {families.map((family) => {
              const delays = family.returnYears && !DELAYS.includes(family.returnYears) ? [...DELAYS, family.returnYears] : DELAYS;
              return (
                <tr key={family.id}>
                  <td>
                    <span className={`family family--${family.colorKey} family-tag`}>{family.commonName}</span>
                    {family.botanicalName !== family.commonName && (
                      <span className="families__botanical">nom actuel : {family.botanicalName}</span>
                    )}
                  </td>
                  <td className="families__source">{family.returnSource}</td>
                  <td>
                    <select
                      className="select"
                      aria-label={`Délai de retour des ${family.commonName}`}
                      value={family.returnYears ?? ''}
                      onChange={(event) =>
                        void updateFamily(family.id, {
                          returnYears: event.target.value === '' ? null : Number(event.target.value),
                        })
                      }
                    >
                      {delays.map((years) => (
                        <option key={years} value={years}>
                          {returnLabel(years)}
                        </option>
                      ))}
                      <option value="">{returnLabel(null)}</option>
                    </select>
                  </td>
                  <td>{catalog.species.filter((s) => s.familyId === family.id).length}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="hint">
        Délais par défaut : valeur médiane des sources, pour ne pas déclencher d'alerte à tout bout de champ. Sources :{' '}
        {ROTATION_SOURCES.map((source, index) => (
          <span key={source.url}>
            {index > 0 && ', '}
            <a href={source.url} target="_blank" rel="noreferrer">
              {source.name}
            </a>
          </span>
        ))}
        .
      </p>
    </>
  );
}
