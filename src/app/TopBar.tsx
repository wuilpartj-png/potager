import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { astronomicalSeason, msUntilMidnight } from '../domain/astronomicalSeason.ts';
import { todayIso } from '../domain/sowing.ts';
import { folderSync, useSyncStatus, type SyncStatus } from '../data/index.ts';
import { formatShortSavedTime } from '../ui/format.ts';
import { TOPBAR_SLOT_ID } from '../ui/topBarSlot.ts';
import { CloudSaveIcon, SyncIcon, WarningIcon } from '../ui/icons.tsx';

/** A click shows the animation at least this long, even when the write is quicker. */
const MIN_ANIMATION_MS = 800;

/**
 * Top right of every screen (lot H): season and date of the day, then the save state with
 * "Sauvegarder maintenant". No weather: the app makes no network call.
 */
export function TopBar() {
  return (
    <header className="topbar">
      {/* A screen can put its title and commands here (useTopBarSlot). */}
      <div className="topbar__page" id={TOPBAR_SLOT_ID} />
      <TodayLabel />
      <SaveControl />
    </header>
  );
}

/** "Hiver · samedi 12 décembre 2026", updated at midnight when the app stays open. */
function TodayLabel() {
  const now = useNowByDay();
  const day = todayIso(now);
  const date = new Date(now).toLocaleDateString('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return (
    <p className="topbar__today">
      <span>{astronomicalSeason(day)}</span>
      <span aria-hidden="true"> · </span>
      <time dateTime={day}>{date.replace(/^(\S+) 1 /, '$1 1er ')}</time>
    </p>
  );
}

function useNowByDay(): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setTimeout(() => setNow(Date.now()), msUntilMidnight(now) + 1000);
    // After the PC wakes up, a timer may be late: check again when the window comes back.
    const refresh = () => {
      if (todayIso() !== todayIso(now)) setNow(Date.now());
    };
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('focus', refresh);
    return () => {
      clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('focus', refresh);
    };
  }, [now]);
  return now;
}

function SaveControl() {
  const status = useSyncStatus();
  const [clicked, setClicked] = useState(false);

  useEffect(() => {
    if (!clicked) return;
    const timer = setTimeout(() => setClicked(false), MIN_ANIMATION_MS);
    return () => clearTimeout(timer);
  }, [clicked]);

  if (status.mode === 'starting') {
    return <p className="topbar__save" role="status">Recherche du dossier…</p>;
  }

  // R17: no folder to write to. The link leads to the settings (the menu no longer shows the save state, lot C).
  if (status.mode !== 'connected' && status.mode !== 'error') {
    return (
      <Link to="/reglages" className="topbar__settings-link">
        <WarningIcon size={18} />
        <span>{status.mode === 'needs-permission' ? 'Accès au dossier à autoriser' : 'Données dans ce navigateur seulement'}</span>
      </Link>
    );
  }

  const saving = clicked || status.saving || (status.mode === 'connected' && status.pending);
  return (
    <div className="topbar__save">
      <p role="status" className="topbar__state">
        {saving ? (
          <SyncIcon size={18} className="topbar__spinner" />
        ) : status.mode === 'error' ? (
          <WarningIcon size={18} />
        ) : null}
        <span>{describe(status, saving)}</span>
      </p>
      <button
        type="button"
        className="button topbar__button"
        onClick={() => {
          setClicked(true);
          void folderSync.saveNow();
        }}
      >
        <CloudSaveIcon size={18} />
        <span>Sauvegarder maintenant</span>
      </button>
    </div>
  );
}

function describe(status: SyncStatus, saving: boolean): string {
  if (saving) return 'Enregistrement en cours…';
  if (status.mode === 'error') return 'Enregistrement en échec';
  return status.lastSavedAt ? `Sauvé ${formatShortSavedTime(status.lastSavedAt)}` : 'Pas encore sauvé';
}
