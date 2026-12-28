import { useRef, useState } from 'react';
import { ExcelFileError, RestoreError, downloadExcel, importExcel, readExcel, type ExcelPreview } from '../../data/index.ts';
import type { ImportPlan, RowProblem } from '../../domain/excelImport.ts';
import { Banner, type BannerTone } from '../../ui/Banner.tsx';

const count = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

function additions(plan: ImportPlan): string[] {
  const parts: string[] = [];
  if (plan.plantings.length) parts.push(count(plan.plantings.length, 'plantation', 'plantations'));
  if (plan.harvests.length) parts.push(count(plan.harvests.length, 'récolte', 'récoltes'));
  if (plan.ended.length) parts.push(count(plan.ended.length, 'date de fin', 'dates de fin'));
  return parts;
}

/** Settings › "Excel": template to fill in, export, import with a check before anything is added. */
export function ExcelCard() {
  const [preview, setPreview] = useState<ExcelPreview | null>(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ tone: BannerTone; text: string } | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);

  async function run(action: () => Promise<void>, failure: string) {
    setBusy(true);
    setFeedback(null);
    try {
      await action();
    } catch (error) {
      const known = error instanceof ExcelFileError || error instanceof RestoreError;
      setFeedback({ tone: 'alert', text: known ? error.message : failure });
    } finally {
      setBusy(false);
    }
  }

  const download = (blank: boolean) => void run(() => downloadExcel(blank), "Le fichier Excel n'a pas pu être créé. Réessaie.");

  function check(file: File | undefined) {
    if (!file) return;
    setPreview(null);
    void run(async () => setPreview(await readExcel(file)), "Le fichier n'a pas pu être lu. Rien n'a été ajouté.");
  }

  function confirm(checked: ExcelPreview) {
    void run(async () => {
      const { plan, safetyCopy } = await importExcel(checked.rows);
      setPreview(null);
      setFeedback({ tone: 'ok', text: `Ajouté : ${additions(plan).join(', ')}. L'état d'avant est gardé dans ${safetyCopy}.` });
    }, "L'import n'a pas marché. Rien n'a été ajouté.");
  }

  const plan = preview?.plan;
  const parts = plan ? additions(plan) : [];

  return (
    <section className="card" aria-labelledby="excel-title">
      <h2 id="excel-title">Excel</h2>
      <p className="hint">
        Note tes plantations et tes récoltes dans le modèle, puis importe-le. Ses listes proposent tes planches et tes légumes.
      </p>
      <div className="button-row">
        <button type="button" className="button button--primary" disabled={busy} onClick={() => download(true)}>
          Télécharger le modèle à remplir
        </button>
        <button type="button" className="button" disabled={busy} onClick={() => fileInput.current?.click()}>
          Importer un fichier Excel
        </button>
        <button type="button" className="button" disabled={busy} onClick={() => download(false)}>
          Exporter en Excel
        </button>
        <input
          ref={fileInput}
          type="file"
          accept=".xlsx"
          aria-label="Fichier Excel à importer"
          hidden
          onChange={(event) => {
            check(event.target.files?.[0]);
            event.target.value = '';
          }}
        />
      </div>

      {feedback && <Banner tone={feedback.tone}>{feedback.text}</Banner>}

      {preview && plan && (
        <div className="excel-preview" role="status">
          <h3>{preview.fileName}</h3>
          <p>{parts.length ? <>À ajouter : <strong>{parts.join(', ')}</strong>.</> : 'Rien de nouveau à ajouter.'}</p>
          {plan.known > 0 && <p className="hint">{count(plan.known, 'ligne déjà dans l\'appli, laissée', 'lignes déjà dans l\'appli, laissées')} de côté.</p>}
          <ProblemList title={count(plan.problems.length, 'ligne à corriger, pas importée', 'lignes à corriger, pas importées')} problems={plan.problems} />
          <ProblemList title="À vérifier" problems={plan.warnings} />
          {plan.problems.length > 0 && (
            <p className="hint">Corrige ces lignes dans Excel, puis importe à nouveau le fichier. Rien ne sera ajouté deux fois.</p>
          )}
          <div className="button-row">
            {parts.length > 0 && (
              <button type="button" className="button button--primary" disabled={busy} onClick={() => confirm(preview)}>
                Ajouter à mon potager
              </button>
            )}
            <button type="button" className="button" disabled={busy} onClick={() => setPreview(null)}>
              {parts.length > 0 ? 'Annuler' : 'Fermer'}
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

function ProblemList({ title, problems }: { title: string; problems: RowProblem[] }) {
  if (problems.length === 0) return null;
  return (
    <>
      <h4>{title}</h4>
      <ul className="excel-problems">
        {problems.map((p) => (
          <li key={`${p.sheet}-${p.line}`}>
            <strong>
              {p.sheet}, ligne {p.line}
            </strong>{' '}
            : {p.message}
          </li>
        ))}
      </ul>
    </>
  );
}
