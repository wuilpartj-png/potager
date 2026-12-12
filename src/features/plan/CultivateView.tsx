import { useEffect, useRef, useState } from 'react';
import { addPlanting, harvestSlot, moveSlot, placeInSlots, updateBed, useCatalog, useCurrentSeason, useGrowing, type Catalog, type Plan } from '../../data/index.ts';
import { fromBed, insideBed, slotAt, slotCount, slotPositions, slotsInUse, withShownGrid } from '../../domain/bedSlots.ts';
import { BedCloseUp } from './BedCloseUp.tsx';
import { clash } from '../../domain/companions.ts';
import { HarvestDialog } from '../harvests/HarvestDialog.tsx';
import { ConfirmDialog } from '../../ui/ConfirmDialog.tsx';
import { plural } from '../../ui/format.ts';
import { BedSlotsPanel, SPECIES_DRAG_TYPE } from './BedSlotsPanel.tsx';
import { SlotsLayer, iconOf, type DraggedPlant, type SlotTarget } from './SlotsLayer.tsx';
import type { Bed, BedShare, Id, IsoDate, PlanBackground, Planting, Variety } from '../../domain/model.ts';
import { alertSentences, inPlaceOn, rotation, seasonOf, type Placement } from '../../domain/rotation.ts';
import { SHARE_LABELS, UNSPECIFIED_VARIETY, isIsoDate, overPlacing, plantsOf, todayIso } from '../../domain/sowing.ts';
import { pointInPolygon, rectangleCorners, type Box, type Point } from '../../plan-engine/geometry.ts';
import { PlanCanvas, type DragHandler, type PlanCanvasHandle } from '../../plan-engine/PlanCanvas.tsx';
import { Banner } from '../../ui/Banner.tsx';
import { ChevronIcon } from '../../ui/icons.tsx';
import { parseCount } from '../sowing/BatchDialogs.tsx';
import { BedHead, BedHistory, CropBedPanel, plantingName } from './CropBedPanel.tsx';
import { PlanDrawing } from './PlanDrawing.tsx';
import { PlantingDialog, batchToPlace, type CropToPlace } from './PlantingDialog.tsx';
import { PLACEMENT_LABELS, RotationLayer } from './RotationLayer.tsx';

/** Id of a variety typed in "Ajouter une culture", until the planting creates it. */
const NEW_VARIETY = 'new-variety';

/** A crop being placed: its bed is chosen on the plan. */
interface Placing {
  crop: CropToPlace;
  startOn: string;
  /** Plants, as typed; empty when they are not counted. */
  count: string;
  share: BedShare;
}

interface Props {
  plan: Plan;
  box: Box | null;
  background: PlanBackground | null;
  backgroundUrl: string | null;
  /** Grows by one at each click on "Ajouter une culture", in the head of the page. */
  addRequest: number;
  /** A batch to place, from "Mettre en place sur le plan" (Semis); forgotten once taken. */
  batchId: string | null;
  onBatchTaken: () => void;
}

/**
 * Plan, Cultiver mode (mockup: StyleC): choose a crop, then a bed. While placing, each bed shows
 * whether the rotation allows the crop (R2), with a detailed alert that never blocks (R3).
 */
export function CultivateView({ plan, box, background, backgroundUrl, addRequest, batchId, onBatchTaken }: Props) {
  const catalog = useCatalog();
  const growing = useGrowing();
  const canvas = useRef<PlanCanvasHandle>(null);
  const [placing, setPlacing] = useState<Placing | null>(null);
  const [selectedId, setSelectedId] = useState<Id | null>(null);
  /** The right panel folded to a thin strip, to see more of the plan. */
  const [folded, setFolded] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  /** The bed of "Ajouter une culture ici", chosen again once the crop is. */
  const [bedForDialog, setBedForDialog] = useState<Id | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** Lot P2: species chosen in the library, vegetable dragged on the plan, and "Récolter le légume ?". */
  const [librarySpeciesId, setLibrarySpeciesId] = useState<Id | null>(null);
  const [dragged, setDragged] = useState<DraggedPlant | null>(null);
  const [leaving, setLeaving] = useState<{ planting: Planting; slot: number; bed: Bed } | null>(null);
  const [harvesting, setHarvesting] = useState<Planting | null>(null);
  /** The free place under a vegetable being dragged, and "Déplacer le légume ?". */
  const [dropTarget, setTarget] = useState<SlotTarget | null>(null);
  const [moving, setMoving] = useState<{ planting: Planting; from: number; to: number; bed: Bed } | null>(null);
  const today = todayIso();
  // R15: the season opened ahead of time, or the year of today.
  const currentSeason = useCurrentSeason() ?? seasonOf(today);

  // Only a new click opens the form: coming back to Cultiver must not open it again.
  const handledRequest = useRef(addRequest);
  useEffect(() => {
    if (addRequest === handledRequest.current) return;
    handledRequest.current = addRequest;
    openDialog(null);
  }, [addRequest]);

  useEffect(() => {
    if (!batchId || !growing || !catalog) return;
    const batch = growing.batches.find((b) => b.id === batchId);
    if (batch) start(batchToPlace(batch, growing, catalog), null);
    else setNotice("Ce lot de semis n'existe plus.");
    onBatchTaken();
  }, [batchId, growing, catalog]);

  // Escape stops the placement.
  useEffect(() => {
    if (!placing || dialogOpen) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') cancel();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [placing, dialogOpen]);

  // A drag of the library given up (Escape, dropped elsewhere): no place stays lit.
  useEffect(() => {
    const clear = () => setTarget(null);
    window.addEventListener('dragend', clear);
    return () => window.removeEventListener('dragend', clear);
  }, []);

  if (!catalog || !growing) return <p className="hint">Chargement des cultures…</p>;

  function openDialog(bedId: Id | null) {
    setBedForDialog(bedId);
    setNotice(null);
    setDialogOpen(true);
  }

  function start(crop: CropToPlace, bedId: Id | null) {
    setPlacing({ crop, startOn: todayIso(), count: crop.remaining ? String(crop.remaining) : '', share: 'whole' });
    setSelectedId(bedId);
    setError(null);
    setNotice(null);
  }

  function cancel() {
    setPlacing(null);
    setError(null);
  }

  const target = placing ? rotationVariety(catalog, placing.crop.crop) : null;
  const rot = rotation({
    beds: growing.beds,
    plantings: growing.plantings,
    varieties: target?.extra ? [...catalog.varieties, target.extra] : catalog.varieties,
    species: catalog.species,
    families: catalog.families,
    currentSeason,
  });
  const on = placing && isIsoDate(placing.startOn) ? placing.startOn : today;
  const placements = new Map<Id, Placement>();
  if (placing && target) for (const bed of plan.beds) placements.set(bed.id, rot.placement(bed.id, target.id, on));
  const looks = placing ? new Map([...placements].map(([id, p]) => [id, p.status])) : null;
  const selected = plan.beds.find((b) => b.id === selectedId) ?? null;
  const gardenName = (bed: Bed) => plan.gardens.find((g) => g.id === bed.gardenId)?.name ?? null;
  const ready = plan.beds
    .filter((b) => placements.get(b.id)?.status === 'free')
    .sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true }));

  /** Crops in place today on each bed, by place (lot P2). */
  const used = new Map(plan.beds.map((b) => [b.id, slotsInUse(growing.plantings, b.id, today)]));
  /** Every bed shows its places: a bed not cut yet shows the default grid (saved with its first plant). */
  const shownBeds = plan.beds.map(withShownGrid);
  const byPriority = () => [...shownBeds].sort((a, b) => Number(b.id === selectedId) - Number(a.id === selectedId));
  const iconOfSpecies = (id: Id | null) => catalog.species.find((s) => s.id === id)?.icon ?? '';

  /** The free place of a bed under a point, if any. */
  function freeSlotAt(p: Point, only?: Bed): { bed: Bed; slot: number } | null {
    for (const bed of only ? [only] : byPriority()) {
      const slot = slotAt(bed, p);
      if (slot !== null && !used.get(bed.id)?.has(slot)) return { bed, slot };
    }
    return null;
  }

  /** A vegetable of the library over the plan: it snaps to the free place under it. */
  function onDragOverPoint(p: Point | null) {
    const hit = p && !placing ? freeSlotAt(p) : null;
    const next = hit ? { bedId: hit.bed.id, slot: hit.slot, icon: iconOfSpecies(librarySpeciesId) } : null;
    if (next?.bedId !== dropTarget?.bedId || next?.slot !== dropTarget?.slot) setTarget(next);
  }

  /** Lot P2: plants of a species on places of a bed; creates or completes its crop (R2, R3, R9). */
  async function placeOnBed(bed: Bed, speciesId: Id, slots: number[]) {
    if (!bed.grid || slots.length === 0) return;
    const grid = bed.grid;
    const name = catalog!.species.find((s) => s.id === speciesId)?.name.toLowerCase() ?? '';
    const stand = rotationVariety(catalog!, { speciesId, varietyName: '' });
    const alert = rotation({
      beds: growing!.beds,
      plantings: growing!.plantings,
      varieties: stand.extra ? [...catalog!.varieties, stand.extra] : catalog!.varieties,
      species: catalog!.species,
      families: catalog!.families,
      currentSeason,
    }).alertFor(bed.id, stand.id, seasonOf(today));
    setBusy(true);
    setError(null);
    try {
      // The default grid shown on a bed not cut yet becomes its own.
      if (!plan.beds.find((b) => b.id === bed.id)?.grid) await updateBed(bed.id, (b) => (b.grid ? b : { ...b, grid }));
      const { created } = await placeInSlots({ bedId: bed.id, speciesId, slots, on: today, total: slotCount(grid), placedDespiteAlert: Boolean(alert) });
      const done = `${plural(slots.length, 'plant', 'plants')} de ${name} sur la planche ${bed.code}.`;
      const sentences = created && alert ? alertSentences(alert, name, seasonOf(today), currentSeason) : null;
      const icon = iconOfSpecies(speciesId);
      const neighbours = new Set([...(used.get(bed.id)?.values() ?? [])].map((p) => iconOf(catalog!, p)));
      const enemy = [...neighbours].find((other) => clash(icon, other));
      const enemyName = catalog!.species.find((s) => s.icon === enemy)?.name.toLowerCase();
      const warn = enemy ? ` Attention : ${name} et ${enemyName} ne s'entendent pas, ${clash(icon, enemy)}` : '';
      setNotice((sentences ? `${done} ${sentences.title} ${sentences.detail}` : done) + warn);
    } catch {
      setNotice("Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  /** A species dropped from the library on a place of a bed. */
  function onDropSpecies(speciesId: string, p: Point) {
    if (placing) return;
    const order = byPriority();
    const bed = order.find((b) => b.grid && slotAt(b, p) !== null);
    if (!bed) {
      const under = order.find((b) => insideBed(b, p));
      if (under) {
        setSelectedId(under.id);
        setNotice(under.grid ? 'Pose le légume sur un rond.' : `Découpe d'abord la planche ${under.code} en emplacements.`);
      }
      return;
    }
    const slot = slotAt(bed, p) as number;
    setSelectedId(bed.id);
    if (used.get(bed.id)?.has(slot)) return setNotice('Cet emplacement est déjà pris.');
    void placeOnBed(bed, speciesId, [slot]);
  }

  /** A press on a vegetable of the plan: it follows the pointer; let go outside its bed to harvest it. */
  function onPress(p: Point): DragHandler | null {
    if (placing) return null;
    for (const bed of byPriority()) {
      const slot = slotAt(bed, p);
      const planting = slot === null ? undefined : used.get(bed.id)?.get(slot);
      if (slot === null || !planting || !bed.grid) continue;
      const centers = slotPositions(bed.grid);
      return {
        move: (q) => {
          // Over a free place of its bed, the vegetable snaps to its center.
          const hit = freeSlotAt(q, bed);
          const center = hit ? centers[hit.slot] : undefined;
          setDragged({ plantingId: planting.id, bedId: bed.id, slot, p: center ? fromBed(bed, center) : q });
          setTarget(hit ? { bedId: bed.id, slot: hit.slot, icon: '' } : null);
        },
        end: (q, moved) => {
          setDragged(null);
          setTarget(null);
          if (!moved) return onClickPoint(q);
          const hit = freeSlotAt(q, bed);
          if (hit) setMoving({ planting, from: slot, to: hit.slot, bed });
          else if (!insideBed(bed, q)) setLeaving({ planting, slot, bed });
        },
      };
    }
    return null;
  }

  async function confirmMove() {
    if (!moving) return;
    const { planting, from, to, bed } = moving;
    setMoving(null);
    try {
      const done = await moveSlot(planting.id, from, to);
      setNotice(done ? `Légume déplacé sur la planche ${bed.code}.` : 'Cet emplacement est déjà pris.');
    } catch {
      setNotice("Impossible d'enregistrer. Réessaie.");
    }
  }

  async function harvestLeaving() {
    if (!leaving) return;
    const { planting, slot, bed } = leaving;
    setLeaving(null);
    try {
      const { ended } = await harvestSlot(planting.id, slot, today);
      setNotice(`Un plant de moins sur la planche ${bed.code}.${ended ? " La culture est terminée, elle reste dans l'historique." : ''}`);
      // "Oui" also proposes to note the harvest.
      setHarvesting(planting);
    } catch {
      setNotice("Impossible d'enregistrer. Réessaie.");
    }
  }

  function onClickPoint(p: Point) {
    const bed = [...plan.beds].reverse().find((b) => pointInPolygon(p, rectangleCorners(b.position, b.width, b.length, b.rotation)));
    setSelectedId(bed?.id ?? null);
    setError(null);
  }

  async function plant() {
    if (!placing || !selected) return;
    const typed = placing.count.trim();
    const count = typed === '' ? null : parseCount(typed);
    if (!isIsoDate(placing.startOn)) return setError('Choisis la date de mise en place.');
    if (typed !== '' && count === null) return setError('Tape un nombre de plants, par exemple 12, ou laisse vide.');
    const { crop } = placing;
    // A batch counts its plants (R9): without a number, they would stay "to place".
    if (crop.origin === 'batch' && count === null) return setError('Tape le nombre de plants que tu places, par exemple 12.');
    setBusy(true);
    setError(null);
    try {
      await addPlanting({
        ...crop.crop,
        bedId: selected.id,
        origin: crop.origin,
        batchId: crop.batchId,
        startOn: placing.startOn,
        endOn: null,
        share: placing.share,
        plantCount: count,
        placedDespiteAlert: Boolean(placements.get(selected.id)?.alert),
      });
      const done = `Culture ajoutée sur la planche ${selected.code} : ${crop.name}.`;
      const left = crop.remaining !== null && count !== null ? crop.remaining - count : 0;
      if (crop.origin === 'batch' && left > 0) {
        // The batch still has plants: the placement goes on with them.
        setPlacing({ ...placing, crop: { ...crop, remaining: left }, count: String(left) });
        setSelectedId(null);
        setNotice(`${done} Il reste ${plantsOf(left, crop.name)} à placer.`);
      } else {
        setPlacing(null);
        setNotice(done);
      }
    } catch {
      setError("Impossible d'enregistrer. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  const shownCount = placing ? parseCount(placing.count) : null;
  const lineage = selected ? new Set(rot.lineage(selected.id)) : null;
  /** Crops of the chosen bed and of the beds it replaces (R5). */
  const bedPlantings = lineage ? growing.plantings.filter((p) => lineage.has(p.bedId)) : [];

  return (
    <div className={folded ? 'plan-layout plan-layout--cultivate plan-layout--folded' : 'plan-layout plan-layout--cultivate'}>
      <div className="plan-center">
        <div className="plan-hint" role="status">
          {placing ? (
            <>
              <p>
                On place <strong>{shownCount ? plantsOf(shownCount, placing.crop.name) : placing.crop.name}</strong>. Clique sur une planche
                verte.
              </p>
              <button type="button" className="button" onClick={cancel}>
                Annuler
              </button>
            </>
          ) : (
            <p>Clique sur une planche pour voir ce qui y pousse, ou ajoute une culture.</p>
          )}
        </div>
        <PlanCanvas
          handle={canvas}
          label="Plan du jardin, mode Cultiver"
          initialBox={box}
          northAngle={plan.terrain?.northAngle ?? 0}
          cursor="pointer"
          onClickPoint={onClickPoint}
          onPress={onPress}
          dropTypes={[SPECIES_DRAG_TYPE]}
          onDropData={(_type, value, p) => onDropSpecies(value, p)}
          onDragOverPoint={onDragOverPoint}
        >
          {(ctx) => (
            <>
              <PlanDrawing
                plan={plan}
                ctx={ctx}
                step="decor"
                background={background}
                backgroundUrl={backgroundUrl}
                backgroundMovable={false}
                draft={[]}
                hover={null}
                editable={false}
                selectedCorner={null}
                selected={[]}
              />
              <RotationLayer beds={plan.beds} px={ctx.px} looks={looks} selectedId={selectedId} />
              {!placing && (
                <SlotsLayer beds={shownBeds} used={used} catalog={catalog} px={ctx.px} selectedId={selectedId} dragged={dragged} target={dropTarget} />
              )}
            </>
          )}
        </PlanCanvas>
        {!placing && selected && (
          <BedCloseUp
            bed={withShownGrid(selected)}
            catalog={catalog}
            used={used.get(selected.id) ?? new Map()}
            wholeBed={growing.plantings
              .filter((p) => p.bedId === selected.id && p.slots.length === 0 && inPlaceOn(p, today))
              .map((p) => `${plantingName(catalog, p)} (${SHARE_LABELS[p.share].toLowerCase()})`)}
            busy={busy}
            draggedIcon={librarySpeciesId ? iconOfSpecies(librarySpeciesId) : null}
            onPlant={(speciesId, slot) => {
              if (used.get(selected.id)?.has(slot)) return setNotice('Cet emplacement est déjà pris.');
              void placeOnBed(withShownGrid(selected), speciesId, [slot]);
            }}
            selectedSpeciesId={librarySpeciesId}
            onSelectSpecies={setLibrarySpeciesId}
            onClose={() => setSelectedId(null)}
          />
        )}
        {placing && (
          <ul className="plan-legend" aria-label="Légende">
            {(['free', 'too-early', 'occupied'] as const).map((status) => (
              <li key={status}>
                <span className={`swatch swatch--${status}`} aria-hidden="true" />
                {PLACEMENT_LABELS[status]}
              </li>
            ))}
          </ul>
        )}
      </div>

      {folded && (
        <button type="button" className="plan-panel__unfold" aria-expanded="false" aria-controls="cultivate-panel" title="Déplier le panneau" onClick={() => setFolded(false)}>
          <ChevronIcon style={{ transform: 'rotate(180deg)' }} />
          <span className="visually-hidden">Déplier le panneau</span>
        </button>
      )}
      <aside id="cultivate-panel" className="plan-panel plan-panel--scroll card" aria-label="Planche choisie" hidden={folded}>
        <button type="button" className="plan-panel__fold" aria-expanded="true" aria-controls="cultivate-panel" onClick={() => setFolded(true)}>
          Replier
          <ChevronIcon />
        </button>
        {notice && <Banner tone="ok">{notice}</Banner>}
        {plan.beds.length > 0 && (
          <label className="field">
            Planche
            <select
              className="select"
              value={selectedId ?? ''}
              onChange={(event) => {
                setSelectedId(event.target.value || null);
                setError(null);
              }}
            >
              <option value="">Choisir une planche</option>
              {[...plan.beds]
                .sort((a, b) => a.code.localeCompare(b.code, 'fr', { numeric: true }))
                .map((b) => {
                  const status = placements.get(b.id)?.status;
                  return (
                    <option key={b.id} value={b.id}>
                      {status ? `${b.code} · ${PLACEMENT_LABELS[status]}` : b.code}
                    </option>
                  );
                })}
            </select>
          </label>
        )}
        {plan.beds.length === 0 ? (
          <p className="hint">Dessine d'abord tes potagers et leurs planches dans « Aménager ».</p>
        ) : placing ? (
          <PlacingPanel
            placing={placing}
            bed={selected}
            gardenName={selected ? gardenName(selected) : null}
            placement={selected ? (placements.get(selected.id) ?? null) : null}
            catalog={catalog}
            history={bedPlantings}
            speciesName={speciesName(catalog, placing.crop.crop)}
            season={seasonOf(on)}
            currentSeason={currentSeason}
            today={today}
            ready={ready}
            busy={busy}
            error={error}
            onChange={(patch) => setPlacing({ ...placing, ...patch })}
            onSelect={setSelectedId}
            onPlant={() => void plant()}
          />
        ) : selected ? (
          <CropBedPanel
            bed={selected}
            gardenName={gardenName(selected)}
            catalog={catalog}
            plantings={bedPlantings}
            today={today}
            onAddHere={() => openDialog(selected.id)}
          >
            <BedSlotsPanel
              bed={withShownGrid(selected)}
              catalog={catalog}
              used={used.get(selected.id) ?? new Map()}
              speciesId={librarySpeciesId}
              onSpecies={setLibrarySpeciesId}
              busy={busy}
              onPlace={(speciesId, slots) => void placeOnBed(withShownGrid(selected), speciesId, slots)}
            />
          </CropBedPanel>
        ) : (
          <p className="hint">Choisis une planche sur le plan, ou ajoute une culture.</p>
        )}
      </aside>

      <ConfirmDialog
        open={leaving !== null}
        title={`Récolter le légume ${leaving ? plantingName(catalog, leaving.planting).toLowerCase() : ''} ?`}
        confirmLabel="Oui"
        cancelLabel="Non"
        onConfirm={() => void harvestLeaving()}
        onCancel={() => setLeaving(null)}
      >
        <p>Il quitte son emplacement de la planche {leaving?.bed.code}. Le dernier plant termine la culture, qui reste dans l'historique.</p>
      </ConfirmDialog>
      <ConfirmDialog
        open={moving !== null}
        title={`Déplacer le légume ${moving ? plantingName(catalog, moving.planting).toLowerCase() : ''} ?`}
        confirmLabel="Déplacer"
        cancelLabel="Annuler"
        onConfirm={() => void confirmMove()}
        onCancel={() => setMoving(null)}
      >
        <p>
          Il passe de l'emplacement {moving ? moving.from + 1 : ''} à l'emplacement {moving ? moving.to + 1 : ''} de la planche {moving?.bed.code}.
        </p>
      </ConfirmDialog>
      <HarvestDialog
        planting={harvesting}
        name={harvesting ? plantingName(catalog, harvesting) : ''}
        catalog={catalog}
        today={today}
        onClose={() => setHarvesting(null)}
      />

      <PlantingDialog
        open={dialogOpen}
        catalog={catalog}
        growing={growing}
        onCancel={() => setDialogOpen(false)}
        onChoose={(crop) => {
          setDialogOpen(false);
          start(crop, bedForDialog);
        }}
      />
    </div>
  );
}

interface PlacingPanelProps {
  placing: Placing;
  bed: Bed | null;
  gardenName: string | null;
  placement: Placement | null;
  catalog: Catalog;
  /** Crops of the chosen bed, for "Ce qui a poussé ici". */
  history: Planting[];
  speciesName: string;
  /** Season of the placement date, and of today (for "cette année"). */
  season: number;
  currentSeason: number;
  today: IsoDate;
  /** Beds where the rotation allows the crop and nothing grows yet. */
  ready: Bed[];
  busy: boolean;
  error: string | null;
  onChange: (patch: Partial<Placing>) => void;
  onSelect: (bedId: Id) => void;
  onPlant: () => void;
}

/** The panel while placing: the chosen bed, its alert (R2), the date, the plants and the share (R8). */
function PlacingPanel(props: PlacingPanelProps) {
  const { placing, bed, placement, ready, onChange } = props;
  const alert = placement?.alert ?? null;
  const sentences = alert ? alertSentences(alert, props.speciesName, props.season, props.currentSeason) : null;
  const count = parseCount(placing.count);
  const over = placing.crop.remaining !== null && count !== null ? overPlacing(placing.crop.remaining, count) : null;
  const past = isIsoDate(placing.startOn) && placing.startOn < props.today;

  return (
    <section className="plan-panel__section" aria-labelledby={bed ? 'crop-bed-title' : 'placing-title'}>
      {bed ? (
        <>
          <BedHead bed={bed} gardenName={props.gardenName} />
          {sentences && (
            <div className="alert-rotation" role="alert">
              <strong>{sentences.title}</strong> {sentences.detail}
            </div>
          )}
          {placement && (
            <p className="crop-state">
              <span className={`swatch swatch--${placement.status}`} aria-hidden="true" />
              {PLACEMENT_LABELS[placement.status]}
            </p>
          )}
          {placement && placement.inPlace.length > 0 && (
            <p className="field__warn">
              Déjà en place ce jour-là : {placement.inPlace.map((p) => plantingName(props.catalog, p)).join(', ')}. Choisis la part de
              planche.
            </p>
          )}
        </>
      ) : (
        <>
          <h2 id="placing-title">Choisis une planche</h2>
          <p className="hint">Clique sur une planche du plan, choisis-la dans la liste, ou prends une des planches prêtes.</p>
        </>
      )}
      <div className="form-row">
        <label className="field">
          Mise en place le
          <input className="input" type="date" value={placing.startOn} onChange={(event) => onChange({ startOn: event.target.value })} />
        </label>
        <label className="field">
          Nombre de plants
          <input
            className="input"
            inputMode="numeric"
            value={placing.count}
            placeholder="Facultatif"
            onChange={(event) => onChange({ count: event.target.value })}
          />
        </label>
      </div>
      {past && <p className="caption">Date passée : la culture est notée comme déjà faite.</p>}
      {over && <p className="field__warn">{over}</p>}
      <label className="field">
        Part de la planche
        <select className="select" value={placing.share} onChange={(event) => onChange({ share: event.target.value as BedShare })}>
          {(Object.keys(SHARE_LABELS) as BedShare[]).map((share) => (
            <option key={share} value={share}>
              {SHARE_LABELS[share]}
            </option>
          ))}
        </select>
      </label>
      {props.error && (
        <p className="field__error" role="alert">
          {props.error}
        </p>
      )}
      {bed && (
        <button type="button" className={alert ? 'button button--warn' : 'button button--primary'} disabled={props.busy} onClick={props.onPlant}>
          {alert ? 'Planter quand même' : 'Planter ici'}
        </button>
      )}
      {bed && <BedHistory catalog={props.catalog} plantings={props.history} />}
      <h3 className="crop-panel__title">Ces planches sont prêtes</h3>
      {ready.length === 0 ? (
        <p className="hint">Aucune planche libre pour cette famille ce jour-là.</p>
      ) : (
        <div className="bed-chips">
          {ready.map((b) => (
            <button key={b.id} type="button" className="bed-chip" aria-pressed={b.id === bed?.id} onClick={() => props.onSelect(b.id)}>
              {b.code}
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

/** The variety to check the rotation with: a typed name that is not known yet gets a stand-in. */
function rotationVariety(catalog: Catalog, crop: CropToPlace['crop']): { id: Id; extra: Variety | null } {
  if ('varietyId' in crop) return { id: crop.varietyId, extra: null };
  const name = (crop.varietyName.trim() || UNSPECIFIED_VARIETY).toLocaleLowerCase('fr-FR');
  const known = catalog.varieties.find((v) => v.speciesId === crop.speciesId && v.name.trim().toLocaleLowerCase('fr-FR') === name);
  if (known) return { id: known.id, extra: null };
  return { id: NEW_VARIETY, extra: { id: NEW_VARIETY, updatedAt: 0, speciesId: crop.speciesId, name: crop.varietyName.trim(), notes: '' } };
}

/** "Tomate", for "Pas de tomate ici cette année.". */
function speciesName(catalog: Catalog, crop: CropToPlace['crop']): string {
  const speciesId = 'varietyId' in crop ? catalog.varieties.find((v) => v.id === crop.varietyId)?.speciesId : crop.speciesId;
  return catalog.species.find((s) => s.id === speciesId)?.name ?? 'cette culture';
}
