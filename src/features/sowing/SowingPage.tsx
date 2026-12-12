import { useEffect, useState } from 'react';
import { Picto, type PictoName } from '../../assets/pictos.tsx';
import { useNavigate, useSearchParams } from 'react-router';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { deleteBatch, updateBatchNotes, useCatalog, useGrowing, type Catalog } from '../../data/index.ts';
import type { Bed, Planting, SowingBatch } from '../../domain/model.ts';
import {
  CONTAINER_LABELS,
  PLACE_LABELS,
  STATUS_LABELS,
  batchProgress,
  batchSeasons,
  batchesOfSeason,
  cropName,
  todayIso,
  type BatchProgress,
  type BatchStatus,
} from '../../domain/sowing.ts';
import { ConfirmDialog } from '../../ui/ConfirmDialog.tsx';
import { formatDay, plural } from '../../ui/format.ts';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { BatchDialog, LossDialog, TransplantDialog } from './BatchDialogs.tsx';
import './sowing.css';

type Filter = 'all' | 'nursery' | 'to-transplant' | 'ready' | 'placed';

const FILTERS: Array<{ key: Filter; label: string; picto?: PictoName }> = [
  { key: 'all', label: 'Tous' },
  { key: 'nursery', label: 'En pépinière', picto: 'nursery' },
  { key: 'to-transplant', label: 'À repiquer', picto: 'transplant' },
  { key: 'ready', label: 'Prêts à planter', picto: 'ready' },
  { key: 'placed', label: 'Mis en place', picto: 'in-place' },
];

interface Row {
  batch: SowingBatch;
  progress: BatchProgress;
  name: string;
  icon: string;
}

/** Semis (mockup: Semis). The season and the batch shown are in the address: #/semis?saison=2027&lot=… */
export function SowingPage() {
  usePageTitle('Semis');
  const catalog = useCatalog();
  const growing = useGrowing();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const [filter, setFilter] = useState<Filter>('all');
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<SowingBatch | null>(null);
  const [transplanting, setTransplanting] = useState<SowingBatch | null>(null);
  const [losing, setLosing] = useState<SowingBatch | null>(null);
  const [deleting, setDeleting] = useState<SowingBatch | null>(null);

  const currentSeason = Number(todayIso().slice(0, 4));
  const season = Number(params.get('saison')) || currentSeason;
  const seasons = batchSeasons(growing?.batches ?? [], currentSeason);

  const rows: Row[] =
    catalog && growing
      ? batchesOfSeason(growing.batches, season).map((batch) => describe(batch, growing.plantings, catalog))
      : [];
  const counts = (key: Filter) => (key === 'all' ? rows.length : rows.filter((r) => r.progress.status === key).length);
  const shown = filter === 'all' ? rows : rows.filter((r) => r.progress.status === filter);
  const selectedId = params.get('lot');
  const selected = shown.find((r) => r.batch.id === selectedId) ?? shown[0];
  const beds = new Map((growing?.beds ?? []).map((b) => [b.id, b]));

  function show(next: { saison?: number; lot?: string | null }) {
    const search: Record<string, string> = {};
    const s = next.saison ?? season;
    if (s !== currentSeason) search.saison = String(s);
    const lot = next.lot === undefined ? selectedId : next.lot;
    if (lot) search.lot = lot;
    setParams(search, { replace: true });
  }

  // "Repiquer" on the home screen: #/semis?lot=…&repiquer=1 opens the transplanting of that batch,
  // then the parameter leaves the address.
  const transplantRequested = params.get('repiquer') !== null;
  useEffect(() => {
    if (!transplantRequested || !growing) return;
    const batch = growing.batches.find((b) => b.id === selectedId);
    if (batch?.toTransplant) setTransplanting(batch);
    show({});
  }, [transplantRequested, growing]);

  return (
    <div className="sowing">
      <div className="sowing__head">
        <h1 tabIndex={-1} className="page-title">
        <Picto name="sowing" size={40} />
        Semis
      </h1>
        <label className="field-inline">
          Saison
          <select className="select" value={season} onChange={(event) => show({ saison: Number(event.target.value), lot: null })}>
            {seasons.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="button button--accent" disabled={!catalog} onClick={() => setAdding(true)}>
          Nouveau semis
        </button>
      </div>
      <p className="sowing__intro">
        Ici, les semis en godets, en plaque ou en serre. Les semis directs en pleine terre (carottes, radis…) s'ajoutent depuis le
        plan, sur la planche.
      </p>

      <div className="sowing__filters" role="group" aria-label="Filtrer les lots">
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            className={`sowing-filter sowing-filter--${f.key}`}
            aria-pressed={filter === f.key}
            onClick={() => setFilter(f.key)}
          >
            {f.picto && <Picto name={f.picto} size={26} />}
            {f.label} ({counts(f.key)})
          </button>
        ))}
      </div>

      {!catalog || !growing ? (
        <p className="hint">Chargement des semis…</p>
      ) : rows.length === 0 ? (
        <p className="sowing__empty">Aucun semis noté en {season}. Clique sur « Nouveau semis » pour noter le premier.</p>
      ) : (
        <div className="sowing__layout">
          <ul className="batch-list" aria-label={`Lots de ${season}`}>
            {shown.length === 0 && <li className="sowing__empty">Aucun lot dans cet état.</li>}
            {shown.map((row) => (
              <li key={row.batch.id}>
                <button
                  type="button"
                  className="batch-row"
                  aria-current={row === selected ? 'true' : undefined}
                  onClick={() => show({ lot: row.batch.id })}
                >
                  <VegetableIcon icon={row.icon} size={40} />
                  <span className="batch-row__main">
                    <span className="batch-row__name">{row.name}</span>
                    <span className="batch-row__summary">{summary(row.batch)}</span>
                  </span>
                  <StepTags row={row} beds={beds} />
                  <StatusPill status={row.progress.status} />
                </button>
              </li>
            ))}
          </ul>

          {selected && (
            <BatchCard
              key={selected.batch.id}
              row={selected}
              beds={beds}
              onPlace={() => void navigate(`/plan?mode=cultiver&lot=${selected.batch.id}`)}
              onTransplant={() => setTransplanting(selected.batch)}
              onLoss={() => setLosing(selected.batch)}
              onEdit={() => setEditing(selected.batch)}
              onDelete={() => setDeleting(selected.batch)}
            />
          )}
        </div>
      )}

      {catalog && (
        <BatchDialog
          open={adding || editing !== null}
          catalog={catalog}
          batch={editing ?? undefined}
          onClose={(saved) => {
            setAdding(false);
            setEditing(null);
            if (saved) {
              setFilter('all');
              show({ lot: saved.id, saison: saved.season });
            }
          }}
        />
      )}
      <TransplantDialog
        batch={transplanting}
        suggested={transplanting ? transplanting.seedsSown - transplanting.losses : 0}
        onClose={() => setTransplanting(null)}
      />
      <LossDialog
        batch={losing}
        remaining={losing && growing ? batchProgress(losing, growing.plantings).remaining : 0}
        onClose={() => setLosing(null)}
      />
      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer le lot"
        confirmLabel="Supprimer"
        onConfirm={() => {
          if (deleting) void deleteBatch(deleting.id).then(() => show({ lot: null }));
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      >
        <p>Ce lot et ses notes seront supprimés. Aucune culture n'en vient encore.</p>
      </ConfirmDialog>
    </div>
  );
}

function describe(batch: SowingBatch, plantings: Planting[], catalog: Catalog): Row {
  const variety = catalog.varieties.find((v) => v.id === batch.varietyId);
  const species = variety && catalog.species.find((s) => s.id === variety.speciesId);
  return { batch, progress: batchProgress(batch, plantings), name: cropName(species, variety), icon: species?.icon ?? 'leaf' };
}

/** "15 mars · intérieur · 30 graines". */
function summary(batch: SowingBatch): string {
  return `${formatDay(batch.sownOn)} · ${PLACE_LABELS[batch.place]} · ${plural(batch.seedsSown, 'graine', 'graines')}`;
}

/** "18 en B2", "24 en A1, A3". */
function placedWhere(plantings: Planting[], beds: Map<string, Bed>, placed: number): string {
  const codes = [...new Set(plantings.map((p) => beds.get(p.bedId)?.code ?? '?'))];
  return `${placed} en ${codes.join(', ')}`;
}

/** Semé, Repiqué (or "Sans repiquage"), Planté: done steps are filled, the next ones dashed. */
function StepTags({ row, beds }: { row: Row; beds: Map<string, Bed> }) {
  const { batch, progress } = row;
  const transplanted = batch.transplantedOn !== null && batch.plantsTransplanted !== null;
  return (
    <span className="step-tags">
      <span className="step-tag step-tag--done">Semé</span>
      {!batch.toTransplant ? (
        <span className="step-tag step-tag--skip">Sans repiquage</span>
      ) : transplanted ? (
        <span className="step-tag step-tag--done">Repiqué · {batch.plantsTransplanted}</span>
      ) : (
        <span className="step-tag step-tag--todo">
          Repiqué <span className="visually-hidden">: à faire</span>
        </span>
      )}
      {progress.plantings.length > 0 ? (
        <span className="step-tag step-tag--done">Planté · {placedWhere(progress.plantings, beds, progress.placed)}</span>
      ) : (
        <span className="step-tag step-tag--next">
          Planté <span className="visually-hidden">: pas encore</span>
        </span>
      )}
    </span>
  );
}

/** The state of a step for screen readers: the circle is drawn in CSS. */
function Done({ done }: { done: boolean }) {
  return <span className="visually-hidden">{done ? 'Fait : ' : 'À faire : '}</span>;
}

function StatusPill({ status }: { status: BatchStatus }) {
  const tone = status === 'ready' ? 'ready' : status === 'to-transplant' ? 'to-do' : 'neutral';
  return <span className={`pill pill--${tone}`}>{STATUS_LABELS[status]}</span>;
}

interface BatchCardProps {
  row: Row;
  beds: Map<string, Bed>;
  onPlace: () => void;
  onTransplant: () => void;
  onLoss: () => void;
  onEdit: () => void;
  onDelete: () => void;
}

/** The selected batch: its steps, its actions and its notes (mockup: Semis, right panel). */
function BatchCard({ row, beds, onPlace, onTransplant, onLoss, onEdit, onDelete }: BatchCardProps) {
  const { batch, progress } = row;
  const [notes, setNotes] = useState(batch.notes);
  useEffect(() => setNotes(batch.notes), [batch.notes]);
  const transplanted = batch.toTransplant && batch.transplantedOn !== null && batch.plantsTransplanted !== null;
  const notRaised = transplanted ? batch.seedsSown - (batch.plantsTransplanted ?? 0) : 0;
  const place = batch.place === 'indoors' ? "à l'intérieur" : batch.place === 'greenhouse' ? 'en serre' : 'dehors';

  return (
    <aside className="batch-card card" aria-label={`Lot ${row.name}`}>
      <div className="batch-card__title">
        <VegetableIcon icon={row.icon} size={44} />
        <div>
          <h2>{row.name}</h2>
          <p className="batch-card__sub">Lot semé le {formatDay(batch.sownOn, true)}</p>
        </div>
      </div>

      <ol className="batch-steps">
        <li className="batch-step batch-step--done">
          <Done done />
          <strong>Semé · {formatDay(batch.sownOn)}</strong>
          <span>
            {plural(batch.seedsSown, 'graine', 'graines')} en {CONTAINER_LABELS[batch.container]}, {place}
          </span>
        </li>
        {batch.toTransplant && (
          <li className={transplanted ? 'batch-step batch-step--done' : 'batch-step'}>
            <Done done={transplanted} />
            {transplanted ? (
              <>
                <strong>Repiqué · {formatDay(batch.transplantedOn!)}</strong>
                <span>
                  {plural(batch.plantsTransplanted!, 'plant', 'plants')}
                  {notRaised > 0 && ` (${plural(notRaised, "graine n'a", "graines n'ont")} pas levé)`}
                </span>
              </>
            ) : (
              <>
                <strong>Repiquage</strong>
                <span>À faire quand les plants ont deux ou trois vraies feuilles.</span>
              </>
            )}
          </li>
        )}
        <li className={progress.remaining === 0 && progress.placed > 0 ? 'batch-step batch-step--done' : 'batch-step'}>
          <Done done={progress.remaining === 0 && progress.placed > 0} />
          <strong>Mise en place</strong>
          <span>
            {progress.remaining > 0
              ? `${plural(progress.remaining, 'plant', 'plants')} à placer, sur une ou plusieurs planches`
              : progress.placed > 0
                ? 'Tous les plants sont placés.'
                : 'Plus aucun plant à placer.'}
          </span>
          {progress.plantings.length > 0 && <span>Déjà placés : {placedWhere(progress.plantings, beds, progress.placed)}</span>}
          {batch.losses > 0 && <span>{plural(batch.losses, 'plant perdu', 'plants perdus')}</span>}
        </li>
      </ol>

      <div className="batch-card__actions">
        {progress.remaining > 0 && (
          <button type="button" className="button button--primary" onClick={onPlace}>
            Mettre en place sur le plan
          </button>
        )}
        {batch.toTransplant && progress.placed === 0 && (
          <button type="button" className="button" onClick={onTransplant}>
            {transplanted ? 'Modifier le repiquage' : 'Repiquer'}
          </button>
        )}
        {progress.remaining > 0 && (
          <button type="button" className="button" onClick={onLoss}>
            Noter une perte de plants
          </button>
        )}
      </div>

      <label className="field">
        Notes
        <textarea
          className="textarea"
          value={notes}
          maxLength={2000}
          placeholder="Levée, arrosage, ce que tu veux retenir…"
          onChange={(event) => setNotes(event.target.value)}
          onBlur={() => void updateBatchNotes(batch.id, notes).catch(() => setNotes(batch.notes))}
        />
      </label>

      <div className="batch-card__links">
        <button type="button" className="link-button" onClick={onEdit}>
          Modifier le lot
        </button>
        {progress.plantings.length === 0 && (
          <button type="button" className="link-button link-button--danger" onClick={onDelete}>
            Supprimer le lot
          </button>
        )}
      </div>
    </aside>
  );
}
