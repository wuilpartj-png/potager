import { Link, useParams } from 'react-router';
import { useCatalog } from '../../data/index.ts';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { PlantSheet } from './PlantSheet.tsx';
import './crops.css';

/** Fiche plante at #/catalogue/<species id> (the catalogue opens the same sheet in a side panel). */
export function PlantPage() {
  const { speciesId } = useParams();
  const catalog = useCatalog();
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

  return (
    <div className="plant-page">
      <nav aria-label="Fil d'Ariane" className="plant__crumbs">
        <Link to="/catalogue">Catalogue</Link> › <span aria-current="page">{species.name}</span>
      </nav>
      <PlantSheet species={species} catalog={catalog} />
    </div>
  );
}
