import { useRef, useState, type KeyboardEvent } from 'react';
import { Picto } from '../../assets/pictos.tsx';
import { useNavigate, useSearchParams } from 'react-router';
import { useCatalog } from '../../data/index.ts';
import { usePageTitle } from '../../ui/usePageTitle.ts';
import { FamiliesTab } from './FamiliesTab.tsx';
import { PlantDrawer } from './PlantDrawer.tsx';
import { SpeciesDialog } from './SpeciesDialog.tsx';
import { SpeciesTab } from './SpeciesTab.tsx';
import { VarietiesTab } from './VarietiesTab.tsx';
import './crops.css';

const TABS = [
  { key: 'especes', label: 'Espèces' },
  { key: 'familles', label: 'Familles' },
  { key: 'varietes', label: 'Variétés' },
] as const;
type TabKey = (typeof TABS)[number]['key'];

/** Catalogue des plantes (mockup: Catalogue). The tab is in the address: #/catalogue?vue=familles. */
export function CropsPage() {
  usePageTitle('Catalogue');
  const catalog = useCatalog();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [adding, setAdding] = useState(false);
  const navigate = useNavigate();
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const tab: TabKey = TABS.some((t) => t.key === params.get('vue')) ? (params.get('vue') as TabKey) : 'especes';
  const counts: Record<TabKey, number | undefined> = {
    especes: catalog?.species.length,
    familles: catalog?.families.length,
    varietes: catalog?.varieties.length,
  };

  const sheetId = params.get('fiche');
  function closeSheet() {
    const next = new URLSearchParams(params);
    next.delete('fiche');
    setParams(next, { replace: true });
  }

  function select(key: TabKey) {
    setParams(key === 'especes' ? {} : { vue: key }, { replace: true });
  }

  // Tabs pattern: arrows move between tabs.
  function onKeyDown(event: KeyboardEvent, index: number) {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + TABS.length) % TABS.length;
    select(TABS[next]!.key);
    tabRefs.current[next]?.focus();
  }

  return (
    <div className="catalog">
      <div className="catalog__head">
        <h1 tabIndex={-1} className="page-title">
        <Picto name="catalogue" size={40} />
        Catalogue des plantes
      </h1>
        <input
          type="search"
          className="input catalog__search"
          placeholder="Tomate, Nantaise…"
          aria-label="Chercher une plante ou une variété"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <button type="button" className="button button--accent" disabled={!catalog} onClick={() => setAdding(true)}>
          Ajouter une espèce
        </button>
      </div>
      {catalog && (
        <SpeciesDialog
          open={adding}
          catalog={catalog}
          onClose={(savedId) => {
            setAdding(false);
            if (savedId) void navigate(`/catalogue?fiche=${savedId}`);
          }}
        />
      )}
      {catalog && <PlantDrawer catalog={catalog} speciesId={sheetId} onClose={closeSheet} />}

      <div className="tabs" role="tablist" aria-label="Contenu du catalogue">
        {TABS.map((t, index) => (
          <button
            key={t.key}
            ref={(element) => {
              tabRefs.current[index] = element;
            }}
            type="button"
            role="tab"
            id={`catalog-tab-${t.key}`}
            className="tabs__tab"
            aria-selected={tab === t.key}
            aria-controls="catalog-panel"
            tabIndex={tab === t.key ? 0 : -1}
            onClick={() => select(t.key)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            {t.label}
            {counts[t.key] !== undefined && ` (${counts[t.key]})`}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="catalog-panel" aria-labelledby={`catalog-tab-${tab}`} className="catalog__panel">
        {!catalog ? (
          <p className="hint">Chargement du catalogue…</p>
        ) : tab === 'especes' ? (
          <SpeciesTab catalog={catalog} query={query} />
        ) : tab === 'familles' ? (
          <FamiliesTab catalog={catalog} query={query} />
        ) : (
          <VarietiesTab catalog={catalog} query={query} />
        )}
      </div>

      <p className="hint">Délais de retour remplis au départ à partir de sources citées, et modifiables.</p>
    </div>
  );
}
