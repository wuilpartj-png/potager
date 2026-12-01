import { Link } from 'react-router';
import type { HarvestUnit } from '../../domain/model.ts';
import { updatePreferences, usePreferences } from '../../data/index.ts';

const UNITS: Array<{ value: HarvestUnit; label: string }> = [
  { value: 'kg', label: 'kg' },
  { value: 'g', label: 'g' },
  { value: 'pieces', label: 'pièces' },
  { value: 'bunches', label: 'bottes' },
];

/** Settings › "Préférences": default harvest unit, end of frosts (R16), version. */
export function PreferencesCard() {
  const prefs = usePreferences();
  const year = new Date().getFullYear();

  return (
    <section className="card" aria-labelledby="preferences-title">
      <h2 id="preferences-title">Préférences</h2>

      <div className="field-inline">
        <label htmlFor="pref-unit">Unité proposée par défaut</label>
        <select
          id="pref-unit"
          className="select"
          value={prefs?.defaultUnit ?? 'kg'}
          disabled={!prefs}
          onChange={(event) => void updatePreferences({ defaultUnit: event.target.value as HarvestUnit })}
        >
          {UNITS.map((unit) => (
            <option key={unit.value} value={unit.value}>
              {unit.label}
            </option>
          ))}
        </select>
      </div>

      <div className="field-inline">
        <label htmlFor="pref-frost">Repère de fin des gelées</label>
        <input
          id="pref-frost"
          className="input"
          type="date"
          min={`${year}-01-01`}
          max={`${year}-12-31`}
          value={`${year}-${prefs?.frostEnd ?? '05-15'}`}
          disabled={!prefs}
          aria-describedby="pref-frost-hint"
          onChange={(event) => {
            const monthDay = event.target.value.slice(5);
            if (/^\d{2}-\d{2}$/.test(monthDay)) void updatePreferences({ frostEnd: monthDay });
          }}
        />
      </div>
      <p id="pref-frost-hint" className="hint">
        Repère indicatif, le même chaque année : garde un œil sur la météo.
      </p>

      <div className="field-inline">
        <span>Délais de rotation par famille</span>
        <Link to="/catalogue">Voir dans le catalogue</Link>
      </div>

      <p className="hint">Mon potager · version {__APP_VERSION__}</p>
    </section>
  );
}
