import { useEffect } from 'react';
import { Link } from 'react-router';

export function NotFoundPage() {
  useEffect(() => {
    document.title = 'Page introuvable – Mon potager';
  }, []);

  return (
    <>
      <h1 tabIndex={-1}>Page introuvable</h1>
      <p>
        Cette adresse ne mène à aucun écran. <Link to="/">Revenir à l'accueil</Link>
      </p>
    </>
  );
}
