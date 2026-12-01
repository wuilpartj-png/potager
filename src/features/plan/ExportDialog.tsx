import { useEffect, useId, useState } from 'react';
import type { Box } from '../../plan-engine/geometry.ts';
import { pdfLayout, type Orientation, type PaperFormat, type PdfOptions } from '../../plan-engine/pdfExport.ts';
import { FormDialog } from '../../ui/FormDialog.tsx';

export interface ExportChoice {
  title: string;
  options: PdfOptions;
  withBackground: boolean;
}

interface Props {
  open: boolean;
  box: Box | null;
  hasBackground: boolean;
  busy: boolean;
  error: string | null;
  onExport: (choice: ExportChoice) => void;
  onCancel: () => void;
}

const SCALES = [50, 100, 200, 250, 500];

/** "Exporter en PDF": paper, scale, title; the plan at a true scale, to print at 100 %. */
export function ExportDialog({ open, box, hasBackground, busy, error, onExport, onCancel }: Props) {
  const id = useId();
  const [title, setTitle] = useState('Plan du jardin');
  const [format, setFormat] = useState<PaperFormat>('A3');
  const [orientation, setOrientation] = useState<Orientation>('paysage');
  const [scale, setScale] = useState<'fit' | number>('fit');
  const [withBackground, setWithBackground] = useState(false);
  useEffect(() => {
    if (open) setWithBackground(false);
  }, [open]);

  const options: PdfOptions = { format, orientation, scale };
  const layout = box ? pdfLayout(box, options) : null;
  const problem = !box ? 'Le plan est vide : dessine au moins le contour du terrain.' : (layout?.error ?? null);

  return (
    <FormDialog
      open={open}
      title="Exporter le plan en PDF"
      submitLabel={busy ? 'Préparation du PDF…' : 'Créer le PDF'}
      busy={busy}
      onSubmit={() => !problem && onExport({ title: title.trim() || 'Plan du jardin', options, withBackground })}
      onCancel={onCancel}
    >
      <div className="field">
        <label htmlFor={`${id}-title`}>Titre</label>
        <input id={`${id}-title`} className="input" value={title} maxLength={80} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="plan-panel__pair">
        <div className="field">
          <label htmlFor={`${id}-format`}>Format</label>
          <select id={`${id}-format`} className="select" value={format} onChange={(e) => setFormat(e.target.value as PaperFormat)}>
            <option value="A4">A4</option>
            <option value="A3">A3</option>
          </select>
        </div>
        <div className="field">
          <label htmlFor={`${id}-orientation`}>Orientation</label>
          <select id={`${id}-orientation`} className="select" value={orientation} onChange={(e) => setOrientation(e.target.value as Orientation)}>
            <option value="paysage">Paysage</option>
            <option value="portrait">Portrait</option>
          </select>
        </div>
      </div>
      <div className="field">
        <label htmlFor={`${id}-scale`}>Échelle</label>
        <select
          id={`${id}-scale`}
          className="select"
          value={String(scale)}
          onChange={(e) => setScale(e.target.value === 'fit' ? 'fit' : Number(e.target.value))}
        >
          <option value="fit">Ajuster à la page</option>
          {SCALES.map((s) => (
            <option key={s} value={s}>
              1/{s}
            </option>
          ))}
        </select>
      </div>
      {hasBackground && (
        <label className="checkbox">
          <input type="checkbox" checked={withBackground} onChange={(e) => setWithBackground(e.target.checked)} />
          Avec la capture en fond
        </label>
      )}
      {problem ? (
        <p className="field__error" role="status">
          {problem}
        </p>
      ) : (
        layout && (
          <p className="hint" role="status">
            Échelle 1/{layout.ratio} sur une feuille {format} {orientation}. Imprime à 100 %, sans « ajuster à la page ».
          </p>
        )
      )}
      {error && <p className="field__error">{error}</p>}
    </FormDialog>
  );
}
