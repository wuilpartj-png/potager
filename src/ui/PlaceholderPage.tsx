import { useEffect } from 'react';
import './PlaceholderPage.css';

interface PlaceholderPageProps {
  /** Screen title, from the mockup. */
  title: string;
  /** What the screen will show, one short sentence. */
  description: string;
  /** When it comes, e.g. "avant l'été 2027" (the friend does not know the batches). */
  delivery: string;
}

/** Empty screen used until its batch is built. */
export function PlaceholderPage({ title, description, delivery }: PlaceholderPageProps) {
  useEffect(() => {
    document.title = title === 'Au potager' ? 'Mon potager' : `${title} – Mon potager`;
  }, [title]);

  return (
    <>
      <h1 tabIndex={-1}>{title}</h1>
      <section className="placeholder-card">
        <p>{description}</p>
        <p className="placeholder-card__delivery">Cet écran arrive {delivery}.</p>
      </section>
    </>
  );
}
