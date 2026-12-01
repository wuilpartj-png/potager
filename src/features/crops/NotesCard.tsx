import { useEffect, useRef, useState } from 'react';
import { updateSpecies } from '../../data/index.ts';
import type { Species } from '../../domain/model.ts';

const SAVE_DELAY_MS = 800;

/** Plant page › "Mes notes": saved a moment after typing stops, when leaving the field or the page. */
export function NotesCard({ species }: { species: Species }) {
  const [text, setText] = useState(species.notes);
  const latest = useRef({ id: species.id, text: species.notes, saved: species.notes });

  function save() {
    const { id, text: value, saved } = latest.current;
    if (value === saved) return;
    latest.current.saved = value;
    void updateSpecies(id, { notes: value });
  }

  // Another plant page: save the previous notes, then start from the new ones.
  useEffect(() => {
    latest.current = { id: species.id, text: species.notes, saved: species.notes };
    setText(species.notes);
    return save;
    // Only when the plant changes: later changes of species.notes come from this field.
  }, [species.id]);

  useEffect(() => {
    latest.current.text = text;
    const timer = setTimeout(save, SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [text]);

  return (
    <section className="card" aria-labelledby="notes-title">
      <h2 id="notes-title">Mes notes</h2>
      <textarea
        className="textarea"
        aria-labelledby="notes-title"
        value={text}
        maxLength={4000}
        placeholder="Ce que tu veux retenir sur cette plante."
        onChange={(event) => setText(event.target.value)}
        onBlur={save}
      />
    </section>
  );
}
