import { useEffect, useState, type ReactNode } from 'react';
import { changePlantingStart, deletePlanting, endPlanting, useGrowing, useHarvests, type Catalog } from '../../data/index.ts';
import { formatTotals, harvestTotals } from '../../domain/harvest.ts';
import { HarvestDialog } from '../harvests/HarvestDialog.tsx';
import type { Bed, IsoDate, Planting } from '../../domain/model.ts';
import { isPlanned } from '../../domain/rotation.ts';
import { SHARE_LABELS, cropName, endDateError, startDateError, todayIso } from '../../domain/sowing.ts';
import { ConfirmDialog } from '../../ui/ConfirmDialog.tsx';
import { FormDialog } from '../../ui/FormDialog.tsx';
import { formatDay, formatMeters, plural } from '../../ui/format.ts';
import { CalendarIcon, CheckCircleIcon, HarvestIcon, TrashIcon } from '../../ui/icons.tsx';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { iconOf as iconOfPlanting } from './SlotsLayer.tsx';

/** "Tomate Cœur de bœuf" for a crop on a bed. */
export function plantingName(catalog: Catalog, planting: Planting): string {
  const variety = catalog.varieties.find((v) => v.id === planting.varietyId);
  const species = variety && catalog.species.find((s) => s.id === variety.speciesId);
  return cropName(species, variety);
}

/** Color key of the family of a crop, for `family family--<key>`. */
function colorKeyOf(catalog: Catalog, planting: Planting): string {
  const variety = catalog.varieties.find((v) => v.id === planting.varietyId);
  const species = variety && catalog.species.find((s) => s.id === variety.speciesId);
  return catalog.families.find((f) => f.id === species?.familyId)?.colorKey ?? 'unknown';
}

/** Code, name and size of a bed, at the top of its panel (mockup: Plan, Cultiver). */
export function BedHead({ bed, gardenName }: { bed: Bed; gardenName: string | null }) {
  return (
    <div className="crop-panel__head">
      <span className="badge-plot badge-plot--large" aria-hidden="true">
        {bed.code}
      </span>
      <div>
        <h2 id="crop-bed-title">Planche {bed.code}</h2>
        <p className="caption">
          {gardenName ?? 'Planche seule'} · {formatMeters(bed.width)} × {formatMeters(bed.length)} m
        </p>
      </div>
    </div>
  );
}

/**
 * "Ce qui a poussé ici": every crop of the bed and of the beds it replaces (R5), latest first.
 * The season badge takes the family color; a crop placed despite the alert stays marked (R3).
 */
export function BedHistory({ catalog, plantings }: { catalog: Catalog; plantings: Planting[] }) {
  const sorted = [...plantings].sort((a, b) => b.startOn.localeCompare(a.startOn));
  return (
    <>
      <h3 className="crop-panel__title">Ce qui a poussé ici</h3>
      {sorted.length === 0 ? (
        <p className="hint">Aucune culture notée sur cette planche.</p>
      ) : (
        <ul className="bed-history">
          {sorted.map((planting) => {
            const despite = planting.placedDespiteAlert;
            return (
              <li key={planting.id}>
                <span
                  className={`family family--${colorKeyOf(catalog, planting)} season-badge${despite ? ' season-badge--despite' : ''}`}
                  aria-hidden="true"
                >
                  {planting.startOn.slice(2, 4)}
                </span>
                <span className="bed-history__text">
                  <strong>{plantingName(catalog, planting)}</strong>
                  <span className="caption">
                    {isPlanned(planting, todayIso())
                      ? `prévu le ${formatDay(planting.startOn, true)}`
                      : `${formatDay(planting.startOn, true)} → ${planting.endOn ? formatDay(planting.endOn, true) : 'en place'}`}
                    {despite && " · plantée malgré l'alerte"}
                  </span>
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}

interface Props {
  bed: Bed;
  gardenName: string | null;
  catalog: Catalog;
  /** Crops of the bed and of the beds it replaces (R5). */
  plantings: Planting[];
  today: IsoDate;
  onAddHere: () => void;
  /** Lot P2: places and vegetable library, under the head of the bed. */
  children?: ReactNode;
}

/** A bed clicked outside a placement: what grows there now, ending a crop, and its history. */
export function CropBedPanel({ bed, gardenName, catalog, plantings, today, onAddHere, children }: Props) {
  const season = today.slice(0, 4);
  // A crop ended today is no longer listed: "Terminer la culture" takes it off at once.
  const inPlace = plantings
    .filter((p) => !isPlanned(p, today) && (p.endOn === null || p.endOn > today))
    .sort((a, b) => a.startOn.localeCompare(b.startOn));
  const planned = plantings.filter((p) => isPlanned(p, today)).sort((a, b) => a.startOn.localeCompare(b.startOn));
  const [moving, setMoving] = useState<Planting | null>(null);
  const [ending, setEnding] = useState<Planting | null>(null);
  const [deleting, setDeleting] = useState<Planting | null>(null);
  const [harvesting, setHarvesting] = useState<Planting | null>(null);
  const harvests = useHarvests();
  const batches = useGrowing()?.batches;
  const [message, setMessage] = useState<string | null>(null);
  useEffect(() => setMessage(null), [bed.id]);

  /** " · récoltes : 4,2 kg + 6 pièces" (R12: each unit apart), nothing before the first harvest. */
  function harvestedOf(planting: Planting): string {
    const own = (harvests ?? []).filter((h) => h.plantingId === planting.id);
    return own.length ? ` · récoltes : ${formatTotals(harvestTotals(own))}` : '';
  }

  async function remove(planting: Planting) {
    setDeleting(null);
    setMessage(null);
    try {
      const done = await deletePlanting(planting.id);
      setMessage(done ? null : "Cette culture a des récoltes : termine-la plutôt, elle restera dans l'historique.");
    } catch {
      setMessage('Impossible de supprimer. Réessaie.');
    }
  }

  /** A crop of "En place", or of "Prévu": nothing to harvest or to end there. */
  function cropItem(planting: Planting, isPlannedCrop: boolean) {
    const name = plantingName(catalog, planting);
    const act = (label: string, icon: ReactNode, open: (p: Planting) => void) => (
      <button
        type="button"
        className="crop-list__action"
        aria-label={`${label} : ${name}`}
        title={label}
        onClick={() => {
          setMessage(null);
          open(planting);
        }}
      >
        {icon}
      </button>
    );
    return (
      <li key={planting.id}>
        <VegetableIcon icon={iconOfPlanting(catalog, planting)} size={40} />
        <span className="crop-list__text">
          <strong>{name}</strong>
          <span className="caption">
            {formatDay(planting.startOn, planting.startOn.slice(0, 4) !== season)} ·{' '}
            {planting.slots.length > 0 ? plural(planting.slots.length, 'plant', 'plants') : SHARE_LABELS[planting.share]}
            {harvestedOf(planting)}
          </span>
        </span>
        <span className="crop-list__actions">
          {!isPlannedCrop && act('Ajouter une récolte', <HarvestIcon />, setHarvesting)}
          {act('Changer la date de plantation', <CalendarIcon />, setMoving)}
          {!isPlannedCrop && act('Terminer la culture', <CheckCircleIcon />, setEnding)}
          {act('Supprimer', <TrashIcon />, setDeleting)}
        </span>
      </li>
    );
  }

  return (
    <section className="plan-panel__section" aria-labelledby="crop-bed-title">
      <BedHead bed={bed} gardenName={gardenName} />
      {children}
      <h3 className="crop-panel__title">En place</h3>
      {inPlace.length === 0 ? (
        <p className="hint">Rien en place aujourd'hui.</p>
      ) : (
        <ul className="crop-list crop-list--compact">{inPlace.map((planting) => cropItem(planting, false))}</ul>
      )}
      {planned.length > 0 && (
        <>
          <h3 className="crop-panel__title">Prévu</h3>
          <ul className="crop-list crop-list--compact">{planned.map((planting) => cropItem(planting, true))}</ul>
        </>
      )}
      <div aria-live="polite">{message && <p className="field__warn">{message}</p>}</div>
      <button type="button" className="button button--strong-border" onClick={onAddHere}>
        Ajouter une culture ici
      </button>
      <BedHistory catalog={catalog} plantings={plantings} />

      <HarvestDialog
        planting={harvesting}
        name={harvesting ? plantingName(catalog, harvesting) : ''}
        catalog={catalog}
        today={today}
        onClose={() => setHarvesting(null)}
      />
      <StartDialog
        planting={moving}
        name={moving ? plantingName(catalog, moving) : ''}
        firstHarvestOn={(harvests ?? []).filter((h) => h.plantingId === moving?.id).map((h) => h.harvestedOn).sort()[0] ?? null}
        sownOn={batches?.find((b) => b.id === moving?.batchId)?.sownOn ?? null}
        onClose={() => setMoving(null)}
      />
      <EndDialog planting={ending} name={ending ? plantingName(catalog, ending) : ''} today={today} onClose={() => setEnding(null)} />
      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer cette culture"
        confirmLabel="Supprimer"
        onConfirm={() => deleting && void remove(deleting)}
        onCancel={() => setDeleting(null)}
      >
        <p>
          À utiliser pour une erreur de saisie : la culture disparaît aussi de l'historique. Une culture finie se termine, elle reste
          alors dans l'historique des rotations.
        </p>
      </ConfirmDialog>
    </section>
  );
}

interface StartProps {
  planting: Planting | null;
  name: string;
  firstHarvestOn: IsoDate | null;
  sownOn: IsoDate | null;
  onClose: () => void;
}

/** "Changer la date de plantation": the day the crop was really put on the bed. */
function StartDialog({ planting, name, firstHarvestOn, sownOn, onClose }: StartProps) {
  const [startOn, setStartOn] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!planting) return;
    setStartOn(planting.startOn);
    setError(null);
  }, [planting?.id]);

  async function submit() {
    if (!planting) return;
    const problem = startDateError(startOn, { endOn: planting.endOn, firstHarvestOn, sownOn });
    if (problem) return setError(problem);
    setBusy(true);
    try {
      await changePlantingStart(planting.id, startOn);
      onClose();
    } catch {
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormDialog open={planting !== null} title="Changer la date de plantation" submitLabel="Enregistrer" busy={busy} onSubmit={() => void submit()} onCancel={onClose}>
      <p>{name}. L'historique de la planche et les rotations suivent la nouvelle date. Après aujourd'hui, la culture est rangée dans « Prévu ».</p>
      <label className="field">
        Mise en place le
        <input className="input" type="date" value={startOn} onChange={(event) => setStartOn(event.target.value)} />
      </label>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </FormDialog>
  );
}

/** "Terminer la culture": its end date, today by default, a past day if needed (decision 3 of 2 December). */
function EndDialog({ planting, name, today, onClose }: { planting: Planting | null; name: string; today: IsoDate; onClose: () => void }) {
  const [endOn, setEndOn] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!planting) return;
    setEndOn(planting.startOn > today ? planting.startOn : today);
    setError(null);
  }, [planting?.id, today]);

  async function submit() {
    if (!planting) return;
    const problem = endDateError(planting, endOn);
    if (problem) return setError(problem);
    if (endOn > today) return setError("La fin ne peut pas être après aujourd'hui.");
    setBusy(true);
    try {
      await endPlanting(planting.id, endOn);
      onClose();
    } catch {
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <FormDialog open={planting !== null} title="Terminer la culture" submitLabel="Terminer" busy={busy} onSubmit={() => void submit()} onCancel={onClose}>
      <p>
        {name}, en place depuis le {planting ? formatDay(planting.startOn, true) : ''}. Elle reste dans l'historique de la planche.
      </p>
      <label className="field">
        Fin de la culture
        <input className="input" type="date" value={endOn} min={planting?.startOn} max={today} onChange={(event) => setEndOn(event.target.value)} />
      </label>
      {error && (
        <p className="field__error" role="alert">
          {error}
        </p>
      )}
    </FormDialog>
  );
}
