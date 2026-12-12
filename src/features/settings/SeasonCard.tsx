import { useState } from 'react';
import { Link } from 'react-router';
import { openSeason, useCatalog, useCurrentSeason, useGrowing } from '../../data/index.ts';
import type { Id } from '../../domain/model.ts';
import { seasonOf } from '../../domain/rotation.ts';
import { cropsToCarry } from '../../domain/season.ts';
import { cropName, todayIso } from '../../domain/sowing.ts';
import { Banner } from '../../ui/Banner.tsx';
import { ConfirmDialog } from '../../ui/ConfirmDialog.tsx';
import { formatDay } from '../../ui/format.ts';

/** Settings › "Saison" (R15): open the next season, carry over perennials and crops in place. */
export function SeasonCard() {
  const season = useCurrentSeason();
  const catalog = useCatalog();
  const growing = useGrowing();
  const [open, setOpen] = useState(false);
  const [dropped, setDropped] = useState<Set<Id>>(new Set());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<number | null>(null);

  if (season === undefined || !catalog || !growing) {
    return (
      <section className="card" aria-labelledby="season-title">
        <h2 id="season-title">Saison</h2>
        <p className="hint">Chargement…</p>
      </section>
    );
  }

  const next = season + 1;
  const previous = season - 1;
  // Already opened ahead of time: the next one opens after 1 January.
  const ahead = season > seasonOf(todayIso());
  const carried = cropsToCarry(season, { plantings: growing.plantings, ...catalog });
  const codes = new Map(growing.beds.map((b) => [b.id, b.code]));

  function start() {
    setDropped(new Set());
    setError(null);
    setDone(null);
    setOpen(true);
  }

  function toggle(id: Id, keep: boolean) {
    const copy = new Set(dropped);
    if (keep) copy.delete(id);
    else copy.add(id);
    setDropped(copy);
  }

  async function confirm() {
    setBusy(true);
    try {
      await openSeason(next, [...dropped]);
      setDone(next);
      setOpen(false);
    } catch {
      setError("La saison n'a pas pu être ouverte. Réessaie.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="card" aria-labelledby="season-title">
      <h2 id="season-title">Saison</h2>
      <p>
        Saison en cours : <strong>{season}</strong>
      </p>

      {done !== null && <Banner tone="ok">La saison {done} est ouverte. {done - 1} reste consultable.</Banner>}

      {ahead ? (
        <p className="hint">
          {season} est ouverte en avance. Le 1er janvier, rien ne change. Tu pourras ouvrir {next} à partir du 1er janvier {season}.
        </p>
      ) : (
        <>
          <p className="hint">
            En ouvrant {next}, les vivaces et les cultures encore en place passent dans la nouvelle saison. Rien n'est effacé :{' '}
            {season} reste consultable.
          </p>
          <div className="button-row">
            <button type="button" className="button button--primary" onClick={start}>
              Ouvrir la saison {next}
            </button>
          </div>
        </>
      )}

      <p className="hint">
        Saison {previous} : <Link to="/rotations">rotations</Link>, <Link to={`/semis?saison=${previous}`}>semis</Link>,{' '}
        <Link to={`/recoltes?saison=${previous}`}>récoltes</Link>.
      </p>

      <ConfirmDialog
        open={open}
        title={`Ouvrir la saison ${next}`}
        confirmLabel={`Ouvrir ${next}`}
        busy={busy}
        onConfirm={() => void confirm()}
        onCancel={() => setOpen(false)}
      >
        {carried.length === 0 ? (
          <p>Aucune culture n'est en place : {next} commence avec des planches libres.</p>
        ) : (
          <>
            <p>
              {carried.length > 1 ? 'Ces cultures passent' : 'Cette culture passe'} en {next}. Décoche celles qui sont finies : elles
              se termineront le 31 décembre {season}.
            </p>
            <ul className="season-list">
              {carried.map(({ planting, species, variety }) => {
                const keep = !dropped.has(planting.id);
                // A crop ended next season already: nothing to choose.
                const fixed = planting.endOn !== null;
                return (
                  <li key={planting.id}>
                    <label className="checkbox">
                      <input
                        type="checkbox"
                        checked={keep}
                        disabled={fixed || busy}
                        onChange={(event) => toggle(planting.id, event.target.checked)}
                      />
                      <span>
                        <strong>{cropName(species, variety)}</strong> · {codes.get(planting.bedId) ?? '?'} ·{' '}
                        {species.perennial ? 'vivace' : `en place depuis le ${formatDay(planting.startOn, seasonOf(planting.startOn) !== season)}`}
                        {!keep && ' · se termine le 31 décembre'}
                      </span>
                    </label>
                  </li>
                );
              })}
            </ul>
          </>
        )}
        {error && <Banner tone="alert">{error}</Banner>}
      </ConfirmDialog>
    </section>
  );
}
