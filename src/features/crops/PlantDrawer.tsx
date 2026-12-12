import { useEffect, useId, useRef } from 'react';
import type { Catalog } from '../../data/index.ts';
import type { Id } from '../../domain/model.ts';
import { PlantSheet } from './PlantSheet.tsx';

/** Side panel on the right of the catalogue with the sheet of one plant. Escape or the button closes it. */
export function PlantDrawer({ catalog, speciesId, onClose }: { catalog: Catalog; speciesId: Id | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const species = speciesId ? catalog.species.find((s) => s.id === speciesId) : undefined;

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (species && !dialog.open) dialog.showModal();
    if (!species && dialog.open) dialog.close();
  }, [species]);

  return (
    <dialog
      ref={ref}
      className="plant-drawer"
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onClick={(event) => {
        // A click on the dimmed backdrop (the dialog itself, outside its content) closes the panel.
        if (event.target === event.currentTarget) onClose();
      }}
    >
      {species && (
        <div className="plant-drawer__inner">
          <button type="button" className="button plant-drawer__close" onClick={onClose}>
            Fermer
          </button>
          <PlantSheet key={species.id} species={species} catalog={catalog} titleId={titleId} />
        </div>
      )}
    </dialog>
  );
}
