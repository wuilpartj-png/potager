import { useMemo, useState } from 'react';
import { Picto } from '../../assets/pictos.tsx';
import { Link, useSearchParams } from 'react-router';
import { deleteHarvest, useCatalog, useGrowing, useHarvests } from '../../data/index.ts';
import {
  filterHarvests,
  formatQuantity,
  formatTotals,
  harvestRows,
  harvestSeasons,
  harvestTotals,
  type HarvestRow,
} from '../../domain/harvest.ts';
import { todayIso } from '../../domain/sowing.ts';
import { ConfirmDialog } from '../../ui/ConfirmDialog.tsx';
import { formatDay } from '../../ui/format.ts';
import { VegetableIcon } from '../../assets/vegetables.tsx';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { QuickEntry } from './QuickEntry.tsx';
import './harvests.css';

/** Rows shown before "Afficher les N autres". */
const FIRST_ROWS = 30;

const MONTHS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

/**
 * Récoltes (mockup: Recoltes): quick entry, then every harvest of the season, filtered by species,
 * bed and month. The filters are in the address: #/recoltes?saison=2027&espece=…&planche=A1&mois=7.
 * The summary in bars and the Excel export come with lot 5b.
 */
export function HarvestsPage() {
  usePageTitle('Récoltes');
  const catalog = useCatalog();
  const growing = useGrowing();
  const harvests = useHarvests();
  const [params, setParams] = useSearchParams();
  const [showAll, setShowAll] = useState(false);
  const [deleting, setDeleting] = useState<HarvestRow | null>(null);
  const today = todayIso();
  const currentSeason = Number(today.slice(0, 4));
  const season = Number(params.get('saison')) || currentSeason;
  const speciesId = params.get('espece') ?? undefined;
  const bedCode = params.get('planche') ?? undefined;
  const month = Number(params.get('mois')) || undefined;

  const rows = useMemo(
    () => (catalog && growing && harvests ? harvestRows({ ...catalog, ...growing, harvests }) : []),
    [catalog, growing, harvests],
  );
  const ofSeason = useMemo(() => filterHarvests(rows, { season }), [rows, season]);
  const shown = useMemo(() => filterHarvests(ofSeason, { speciesId, bedCode, month }), [ofSeason, speciesId, bedCode, month]);
  const visible = showAll ? shown : shown.slice(0, FIRST_ROWS);

  // Filter choices: what the season's harvests contain, plus the current choice.
  const speciesChoices = [...new Map(ofSeason.filter((r) => r.species).map((r) => [r.species!.id, r.species!.name])).entries()].sort(
    (a, b) => a[1].localeCompare(b[1], 'fr'),
  );
  const bedChoices = [...new Set(ofSeason.map((r) => r.bedCode).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b, 'fr', { numeric: true }),
  );
  const monthChoices = [...new Set(ofSeason.map((r) => Number(r.harvest.harvestedOn.slice(5, 7))))].sort((a, b) => a - b);

  function setParam(key: string, value: string | undefined) {
    setShowAll(false);
    setParams(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) next.set(key, value);
        else next.delete(key);
        return next;
      },
      { replace: true },
    );
  }

  if (!catalog || !growing || !harvests) return <p className="hint">Chargement des récoltes…</p>;

  const filtered = speciesId !== undefined || bedCode !== undefined || month !== undefined;
  const seasons = harvestSeasons(harvests, currentSeason);

  return (
    <div className="harvests">
      <div className="harvests__head">
        <h1 tabIndex={-1} className="page-title">
        <Picto name="harvest" size={40} />
        Récoltes
      </h1>
        <label className="field-inline">
          Saison
          <select
            className="select"
            value={season}
            onChange={(event) => {
              setShowAll(false);
              setParams({ saison: event.target.value }, { replace: true });
            }}
          >
            {seasons.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      </div>

      <QuickEntry catalog={catalog} growing={growing} harvests={harvests} today={today} />

      <section className="card" aria-labelledby="harvest-table-title">
        <div className="card__head">
          <h2 id="harvest-table-title">
            {filtered ? 'Récoltes choisies' : 'Toutes les récoltes'}{' '}
            <span className="harvests__count">
              {shown.length} {shown.length > 1 ? 'lignes' : 'ligne'}
              {shown.length > 0 && ` · ${formatTotals(harvestTotals(shown.map((r) => r.harvest)))}`}
            </span>
          </h2>
          <div className="harvests__filters">
            <label className="field-inline">
              Culture
              <select className="select" value={speciesId ?? ''} onChange={(event) => setParam('espece', event.target.value || undefined)}>
                <option value="">Toutes</option>
                {speciesChoices.map(([id, name]) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-inline">
              Planche
              <select className="select" value={bedCode ?? ''} onChange={(event) => setParam('planche', event.target.value || undefined)}>
                <option value="">Toutes</option>
                {bedChoices.map((code) => (
                  <option key={code} value={code}>
                    {code}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-inline">
              Mois
              <select className="select" value={month ?? ''} onChange={(event) => setParam('mois', event.target.value || undefined)}>
                <option value="">Toute la saison</option>
                {monthChoices.map((m) => (
                  <option key={m} value={m}>
                    {MONTHS[m - 1]}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {shown.length === 0 ? (
          <p className="hint">
            {filtered
              ? 'Aucune récolte ne correspond à ces filtres.'
              : `Aucune récolte notée en ${season}. Ajoute la première avec le formulaire ci-dessus.`}
          </p>
        ) : (
          <div className="table-scroll">
            <table className="data-table harvest-table">
              <thead>
                <tr>
                  <th scope="col">Date</th>
                  <th scope="col">Culture</th>
                  <th scope="col">Planche</th>
                  <th scope="col" className="harvest-table__quantity">
                    Quantité
                  </th>
                  <th scope="col">Note</th>
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.harvest.id}>
                    <td>{formatDay(row.harvest.harvestedOn, Number(row.harvest.harvestedOn.slice(0, 4)) !== season)}</td>
                    <td className="harvest-table__name">
                      <span className="harvest-table__crop">
                        <VegetableIcon icon={row.species?.icon ?? ''} size={32} />
                        {row.name}
                      </span>
                    </td>
                    <td>{row.bedCode ? <span className="badge-plot">{row.bedCode}</span> : <span className="hint">–</span>}</td>
                    <td className="harvest-table__quantity">{formatQuantity(row.harvest.quantity, row.harvest.unit)}</td>
                    <td className="harvest-table__note">{row.harvest.note}</td>
                    <td>
                      <button
                        type="button"
                        className="link-button"
                        aria-label={`Supprimer la récolte : ${row.name}, ${formatDay(row.harvest.harvestedOn)}`}
                        onClick={() => setDeleting(row)}
                      >
                        Supprimer
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {!showAll && shown.length > FIRST_ROWS && (
          <button type="button" className="link-button" onClick={() => setShowAll(true)}>
            Afficher les {shown.length - FIRST_ROWS} autres
          </button>
        )}
        {filtered && (
          <Link to={`/recoltes?saison=${season}`} className="harvests__reset">
            Voir toutes les récoltes de {season}
          </Link>
        )}
      </section>

      <ConfirmDialog
        open={deleting !== null}
        title="Supprimer cette récolte"
        confirmLabel="Supprimer"
        onConfirm={() => {
          if (deleting) void deleteHarvest(deleting.harvest.id);
          setDeleting(null);
        }}
        onCancel={() => setDeleting(null)}
      >
        <p>
          {deleting &&
            `${deleting.name}, ${formatQuantity(deleting.harvest.quantity, deleting.harvest.unit)} le ${formatDay(deleting.harvest.harvestedOn, true)}.`}{' '}
          À utiliser pour une erreur de saisie.
        </p>
      </ConfirmDialog>
    </div>
  );
}
