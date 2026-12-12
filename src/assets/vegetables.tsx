import type { ReactNode } from 'react';

/**
 * Pictograms of the vegetables (mockup: Catalogue), drawn on a 44 px grid.
 * They are illustrations with their own colors, like a picture: the round behind them
 * and every interface color come from the tokens (components.css › .veg-icon).
 * The key is Species.icon; an unknown key shows a leaf.
 */

const GREEN = '#4E8C2F';
const LEAF = '#6FA45A';
const LEAF_LIGHT = '#8CBE70';

function stems(d: string, width = 2.4) {
  return <path d={d} stroke={GREEN} strokeWidth={width} strokeLinecap="round" fill="none" />;
}

const DRAWINGS: Record<string, ReactNode> = {
  tomato: (
    <>
      <circle cx="22" cy="25" r="12" fill="#E2453C" />
      <path d="M15 14l7 4 7-4-3 6h-8z" fill={GREEN} />
    </>
  ),
  potato: (
    <>
      <ellipse cx="22" cy="23" rx="13" ry="10" fill="#C9A06A" />
      <circle cx="17" cy="21" r="1.6" fill="#8A6446" />
      <circle cx="27" cy="26" r="1.6" fill="#8A6446" />
    </>
  ),
  pepper: (
    <>
      <path d="M13 19c0-4 4-5 9-5s9 1 9 5c0 9-4 16-9 16s-9-7-9-16z" fill="#E2453C" />
      {stems('M22 14v-5')}
    </>
  ),
  eggplant: (
    <>
      <path d="M17 17c-6 6-6 15 1 17 6 2 12-4 12-11 0-5-2-8-6-8-3 0-5 0-7 2z" fill="#6B3F7A" />
      <path d="M21 16l4-5 3 6z" fill={GREEN} />
    </>
  ),
  cabbage: (
    <>
      <circle cx="22" cy="23" r="13" fill="#7FA36B" />
      <path d="M12 22c5-5 15-5 20 0M14 28c5-4 11-4 16 0" stroke="#5E8A4E" strokeWidth="2" fill="none" />
    </>
  ),
  cauliflower: (
    <>
      <path d="M9 26c3 6 23 6 26 0z" fill={LEAF} />
      <circle cx="16" cy="21" r="6" fill="#F4EEDD" stroke="#C9B394" strokeWidth="1.5" />
      <circle cx="28" cy="21" r="6" fill="#F4EEDD" stroke="#C9B394" strokeWidth="1.5" />
      <circle cx="22" cy="17" r="6" fill="#F4EEDD" stroke="#C9B394" strokeWidth="1.5" />
    </>
  ),
  broccoli: (
    <>
      <path d="M20 24h4v11h-4z" fill={LEAF_LIGHT} />
      <circle cx="16" cy="19" r="6" fill="#4E8C2F" />
      <circle cx="28" cy="19" r="6" fill="#4E8C2F" />
      <circle cx="22" cy="14" r="6" fill="#5E9C3F" />
    </>
  ),
  'brussels-sprouts': (
    <>
      {stems('M22 8v28', 3)}
      <circle cx="16" cy="15" r="4.5" fill={LEAF_LIGHT} />
      <circle cx="28" cy="21" r="4.5" fill={LEAF_LIGHT} />
      <circle cx="16" cy="28" r="4.5" fill={LEAF_LIGHT} />
    </>
  ),
  kale: (
    <>
      <path d="M22 36c-9-2-13-10-11-17 3 1 5 3 6 6-1-6 1-11 5-14 4 3 6 8 5 14 1-3 3-5 6-6 2 7-2 15-11 17z" fill="#3E7A2A" />
      <path d="M22 35V16" stroke="#8CBE70" strokeWidth="1.6" />
    </>
  ),
  'red-cabbage': (
    <>
      <circle cx="22" cy="23" r="13" fill="#7A3F7A" />
      <path d="M12 22c5-5 15-5 20 0M14 28c5-4 11-4 16 0" stroke="#A9659A" strokeWidth="2" fill="none" />
    </>
  ),
  'savoy-cabbage': (
    <>
      <circle cx="22" cy="23" r="13" fill="#8CBE70" />
      <path d="M11 20c3-2 4 2 7 0s4 2 7 0 4 2 7 0M12 27c3-2 4 2 7 0s4 2 7 0 4 2 6 0" stroke="#5E8A4E" strokeWidth="1.6" fill="none" />
    </>
  ),
  kohlrabi: (
    <>
      <circle cx="22" cy="27" r="9" fill="#B5D98E" />
      {stems('M18 20l-5-9M22 18V8M26 20l5-9', 2)}
    </>
  ),
  'chinese-cabbage': (
    <>
      <path d="M22 8c-7 4-9 14-7 22 1 5 13 5 14 0 2-8 0-18-7-22z" fill="#DCEFC4" stroke={LEAF} strokeWidth="1.6" />
      <path d="M22 12v22" stroke={LEAF} strokeWidth="1.4" />
    </>
  ),
  'black-radish': (
    <>
      <circle cx="22" cy="26" r="9" fill="#3A3A3A" />
      <path d="M22 35v4" stroke="#3A3A3A" strokeWidth="2" strokeLinecap="round" />
      {stems('M20 17l-4-8M24 17l4-8')}
    </>
  ),
  cress: (
    <>
      {stems('M14 36l2-12M22 36V22M30 36l-2-12', 1.6)}
      <circle cx="16" cy="21" r="4" fill={LEAF} />
      <circle cx="22" cy="18" r="4" fill={LEAF_LIGHT} />
      <circle cx="28" cy="21" r="4" fill={LEAF} />
      <circle cx="19" cy="13" r="3.5" fill={LEAF_LIGHT} />
      <circle cx="26" cy="13" r="3.5" fill={LEAF} />
    </>
  ),
  mizuna: (
    <>
      {stems('M22 36V10', 2)}
      <path d="M22 14l-7-3 2 3-3 1 8 3zM22 22l7-3-2 3 3 1-8 3zM22 30l-7-3 2 3-3 1 8 3z" fill="#5E9C3F" />
    </>
  ),
  mustard: (
    <>
      <path d="M22 36c-11-4-13-17-6-25 4-3 8-2 10 2 6 6 4 19-4 23z" fill="#6FA45A" />
      <path d="M22 35c0-8 0-15 2-21" stroke="#B5D98E" strokeWidth="1.6" fill="none" />
    </>
  ),
  'welsh-onion': (
    <>
      <path d="M17 26v9M22 26v9M27 26v9" stroke="#F4EEDD" strokeWidth="3.6" strokeLinecap="round" />
      <path d="M17 26l-2-17M22 26V8M27 26l2-17" stroke={LEAF} strokeWidth="3.2" strokeLinecap="round" />
    </>
  ),
  celeriac: (
    <>
      <circle cx="22" cy="27" r="9" fill="#E3D6B4" stroke="#C9B394" strokeWidth="1.5" />
      <path d="M17 33l-2 3M27 33l2 3M22 36v2" stroke="#C9B394" strokeWidth="1.5" strokeLinecap="round" />
      {stems('M20 18l-3-9M24 18l3-9', 2.4)}
    </>
  ),
  chervil: (
    <>
      {stems('M22 36V22M22 22l-6-6M22 22l6-6', 1.6)}
      <circle cx="15" cy="15" r="4.5" fill={LEAF_LIGHT} />
      <circle cx="29" cy="15" r="4.5" fill={LEAF_LIGHT} />
      <circle cx="22" cy="12" r="4.5" fill="#B5D98E" />
    </>
  ),
  witloof: (
    <>
      <path d="M22 8c-6 5-7 17-4 25 1 3 7 3 8 0 3-8 2-20-4-25z" fill="#F7F2DF" stroke="#C9B394" strokeWidth="1.5" />
      <path d="M22 8c-3 3-4 6-4 9h8c0-3-1-6-4-9z" fill="#E8D36A" />
    </>
  ),
  'jerusalem-artichoke': (
    <>
      <ellipse cx="18" cy="24" rx="7" ry="9" fill="#C9A06A" transform="rotate(-20 18 24)" />
      <ellipse cx="27" cy="25" rx="6" ry="7" fill="#B88C58" />
      <circle cx="16" cy="21" r="1.4" fill="#8A6446" />
      <circle cx="27" cy="23" r="1.4" fill="#8A6446" />
    </>
  ),
  pumpkin: (
    <>
      <ellipse cx="22" cy="26" rx="14" ry="9" fill="#E8742A" />
      <path d="M15 18c-2 5-2 11 0 16M22 17v18M29 18c2 5 2 11 0 16" stroke="#C85F1E" strokeWidth="1.6" fill="none" />
      {stems('M22 17v-5')}
    </>
  ),
  'red-kuri': (
    <>
      <path d="M22 13c-8 6-12 12-10 18 2 5 18 5 20 0 2-6-2-12-10-18z" fill="#D9541E" />
      {stems('M22 14v-5')}
    </>
  ),
  radish: (
    <>
      <circle cx="22" cy="25" r="9" fill="#D9436B" />
      <path d="M22 34v4" stroke="#D9436B" strokeWidth="2" strokeLinecap="round" />
      {stems('M20 16l-4-8M24 16l4-8')}
    </>
  ),
  turnip: (
    <>
      <path d="M13 22c0-5 4-7 9-7s9 2 9 7c0 7-5 11-9 13-4-2-9-6-9-13z" fill="#F4EEDD" />
      <path d="M13 22c0-5 4-7 9-7s9 2 9 7z" fill="#A9659A" />
      {stems('M20 15l-3-7M24 15l3-7')}
    </>
  ),
  rocket: (
    <>
      {stems('M22 36V12', 2)}
      <path d="M22 16c-6-2-9 1-8 4 3 0 6-1 8-4zM22 22c6-2 9 1 8 4-3 0-6-1-8-4zM22 28c-6-2-9 1-8 4 3 0 6-1 8-4z" fill={LEAF} />
    </>
  ),
  'bush-bean': <path d="M12 31c6-2 10-8 12-16 1-3 5-2 5 1-1 9-7 17-15 19-3 1-5-3-2-4z" fill={LEAF} />,
  'pole-bean': (
    <>
      <path d="M30 8v28" stroke="#C9A06A" strokeWidth="2.4" strokeLinecap="round" />
      <path d="M10 31c6-2 10-8 12-16 1-3 5-2 5 1-1 9-7 17-15 19-3 1-5-3-2-4z" fill={LEAF} />
    </>
  ),
  pea: (
    <>
      <path d="M9 24c4-6 22-6 26 0-4 6-22 6-26 0z" fill={LEAF} />
      <circle cx="16" cy="24" r="3" fill={LEAF_LIGHT} />
      <circle cx="22" cy="24" r="3" fill={LEAF_LIGHT} />
      <circle cx="28" cy="24" r="3" fill={LEAF_LIGHT} />
    </>
  ),
  'broad-bean': (
    <>
      <path d="M10 28c2-10 22-14 25-6 2 6-6 8-12 9-7 1-14 3-13-3z" fill={LEAF} />
      <ellipse cx="18" cy="26" rx="3" ry="2.4" fill="#DCEFC4" />
      <ellipse cx="26" cy="23.5" rx="3" ry="2.4" fill="#DCEFC4" />
    </>
  ),
  garlic: (
    <>
      <path d="M22 10c8 6 12 12 10 18-2 6-18 6-20 0-2-6 2-12 10-18z" fill="#F4EEDD" stroke="#C9B394" strokeWidth="1.5" />
      <path d="M22 14v18" stroke="#C9B394" />
    </>
  ),
  onion: (
    <>
      <path d="M22 12c-9 6-12 12-9 18 3 5 15 5 18 0 3-6 0-12-9-18z" fill="#C98A4A" />
      <path d="M22 12V7" stroke="#8A6446" strokeWidth="2" />
    </>
  ),
  shallot: (
    <>
      <path d="M17 14c-6 5-8 10-6 15 2 4 10 4 12 0 2-5 0-10-6-15z" fill="#B5704A" />
      <path d="M27 16c-5 4-7 9-5 13 2 4 9 4 11 0 1-4 0-9-6-13z" fill="#C98A4A" />
    </>
  ),
  leek: (
    <>
      <path d="M19 22h6v12c0 2-6 2-6 0z" fill="#F4EEDD" stroke="#C9B394" strokeWidth="1" />
      <path d="M19 22l-6-13M22 22V8M25 22l6-13" stroke={LEAF} strokeWidth="3.2" strokeLinecap="round" />
    </>
  ),
  carrot: (
    <>
      <path d="M16 17h12l-6 20z" fill="#E8742A" />
      {stems('M19 16l-3-7M22 16V8M25 16l3-7')}
    </>
  ),
  parsnip: (
    <>
      <path d="M16 17h12l-6 20z" fill="#EDE3C8" stroke="#C9B394" strokeWidth="1" />
      {stems('M19 16l-3-7M22 16V8M25 16l3-7')}
    </>
  ),
  celery: (
    <>
      <path d="M15 36l3-18h3l-1 18zM24 36l-1-18h3l3 18z" fill={LEAF_LIGHT} />
      <circle cx="18" cy="15" r="5" fill={LEAF} />
      <circle cx="26" cy="13" r="5" fill={LEAF} />
    </>
  ),
  fennel: (
    <>
      <path d="M12 30c0-6 4-9 10-9s10 3 10 9c0 4-20 4-20 0z" fill="#EEF3E6" stroke="#B5D98E" strokeWidth="1.5" />
      {stems('M18 21l-3-12M22 21V8M26 21l3-12', 2)}
    </>
  ),
  parsley: (
    <>
      {stems('M22 36V22M22 22l-6-6M22 22l6-6', 2)}
      <circle cx="15" cy="15" r="5" fill={LEAF} />
      <circle cx="29" cy="15" r="5" fill={LEAF} />
      <circle cx="22" cy="12" r="5" fill={LEAF_LIGHT} />
    </>
  ),
  zucchini: <rect x="9" y="17" width="26" height="10" rx="5" fill={GREEN} transform="rotate(-25 22 22)" />,
  squash: (
    <>
      <ellipse cx="22" cy="25" rx="13" ry="10" fill="#E8742A" />
      <path d="M17 16c-2 6-2 12 0 18M27 16c2 6 2 12 0 18" stroke="#C85F1E" strokeWidth="1.6" fill="none" />
      {stems('M22 15v-5')}
    </>
  ),
  cucumber: (
    <>
      <rect x="9" y="17" width="26" height="10" rx="5" fill="#3E7A2A" transform="rotate(25 22 22)" />
      <circle cx="17" cy="19" r="1" fill="#B5D98E" />
      <circle cx="24" cy="23" r="1" fill="#B5D98E" />
    </>
  ),
  beetroot: (
    <>
      <circle cx="22" cy="27" r="10" fill="#8A2C5A" />
      {stems('M20 17l-4-8M24 17l4-8', 3)}
    </>
  ),
  chard: (
    <>
      <path d="M20 36V22M24 36V22" stroke="#E2453C" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M20 23c-9-2-10-13-3-15 4 1 4 9 3 15zM24 23c9-2 10-13 3-15-4 1-4 9-3 15z" fill={LEAF} />
    </>
  ),
  spinach: (
    <>
      <path d="M22 35c-10-3-12-14-6-20 4-3 6 6 6 20z" fill={GREEN} />
      <path d="M22 35c10-3 12-14 6-20-4-3-6 6-6 20z" fill={LEAF} />
    </>
  ),
  lettuce: (
    <>
      <circle cx="22" cy="23" r="13" fill={LEAF_LIGHT} />
      <circle cx="22" cy="23" r="8" fill="#B5D98E" />
      <circle cx="22" cy="23" r="3.5" fill="#DCEFC4" />
    </>
  ),
  chicory: (
    <>
      <path d="M22 9c-10 6-14 16-8 24 3 4 13 4 16 0 6-8 2-18-8-24z" fill="#B5D98E" />
      <path d="M22 13v20M16 22l6 5 6-5" stroke={LEAF} strokeWidth="1.6" fill="none" />
    </>
  ),
  'lambs-lettuce': (
    <>
      <circle cx="16" cy="18" r="6" fill={LEAF} />
      <circle cx="28" cy="18" r="6" fill={LEAF} />
      <circle cx="16" cy="29" r="6" fill={LEAF_LIGHT} />
      <circle cx="28" cy="29" r="6" fill={LEAF_LIGHT} />
    </>
  ),
  'sweet-corn': (
    <>
      <ellipse cx="22" cy="21" rx="6" ry="12" fill="#F2C94C" />
      <path d="M22 10v22M18 15h8M17 21h10M18 27h8" stroke="#D9A92A" strokeWidth="1" />
      <path d="M22 36c-6-2-9-8-9-14 3 3 6 6 9 14zM22 36c6-2 9-8 9-14-3 3-6 6-9 14z" fill={LEAF} />
    </>
  ),
  strawberry: (
    <>
      <path d="M22 35c-8-4-12-10-10-16 2-5 8-5 10-1 2-4 8-4 10 1 2 6-2 12-10 16z" fill="#E2453C" />
      <path d="M17 12l5 4 5-4" stroke={GREEN} strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </>
  ),
};

const FALLBACK = (
  <>
    <path d="M12 32c0-12 8-20 21-21 0 13-8 21-21 21z" fill={LEAF} />
    <path d="M12 32l12-12" stroke={GREEN} strokeWidth="2" strokeLinecap="round" />
  </>
);

/**
 * Illustrations of the vegetable library (src/assets/photos, one file per key). When a key has
 * one, it replaces the drawing; the drawings stay for the species without an illustration.
 */
const PHOTOS: Record<string, string> = Object.fromEntries(
  Object.entries(
    import.meta.glob<string>('./photos/*.webp', { eager: true, query: '?url', import: 'default' }),
  ).map(([path, url]) => [path.slice('./photos/'.length, -'.webp'.length), url]),
);

/** Species of the catalogue that share an illustration with another key. */
const PHOTO_ALIASES: Record<string, string> = {
  'bush-bean': 'bean',
  'pole-bean': 'bean',
  'welsh-onion': 'onion',
};

/** Names of the illustrations that are not a species of the starting catalogue. */
export const PHOTO_LABELS: Record<string, string> = {
  bean: 'Haricot',
  'bean-sprouts': 'Germe de soja',
  'celery-white': 'Céleri blanc',
  escarole: 'Scarole',
  'leaf-celery': 'Céleri vert',
  mushroom: 'Champignon de Paris',
  'oyster-mushroom': 'Pleurote',
  salad: 'Salade',
  'white-cabbage': 'Chou blanc',
};

function photoOf(icon: string): string | undefined {
  return PHOTOS[icon] ?? PHOTOS[PHOTO_ALIASES[icon] ?? ''];
}

/** Keys offered when adding a species (lot 2, step 2.4). */
export const VEGETABLE_ICONS = [...new Set([...Object.keys(DRAWINGS), ...Object.keys(PHOTOS)])];

export function VegetableIcon({ icon, size = 44 }: { icon: string; size?: number }) {
  const photo = photoOf(icon);
  if (photo) {
    return (
      <span className="veg-icon veg-icon--photo" style={{ width: size, height: size }} aria-hidden="true">
        <img src={photo} width={size} height={size} alt="" loading="lazy" decoding="async" draggable={false} />
      </span>
    );
  }
  return (
    <span className="veg-icon" style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 44 44" focusable="false">
        {DRAWINGS[icon] ?? FALLBACK}
      </svg>
    </span>
  );
}

/**
 * A vegetable on the plan (lot P2): its illustration (transparent background), or its drawing, inside an
 * SVG. Centered on (cx, cy), radius r, in the units of the plan (meters).
 */
export function VegetableGlyph({ icon, cx, cy, r }: { icon: string; cx: number; cy: number; r: number }) {
  const photo = photoOf(icon);
  return (
    <g className="veg-glyph">
      {/* A round as large as the vegetable catches the pointer; nothing is drawn behind the vegetable. */}
      <circle className="veg-glyph__round" cx={cx} cy={cy} r={r} />
      {photo ? (
        <image href={photo} x={cx - r} y={cy - r} width={r * 2} height={r * 2} preserveAspectRatio="xMidYMid meet" />
      ) : (
        <svg x={cx - r} y={cy - r} width={r * 2} height={r * 2} viewBox="0 0 44 44">
          {DRAWINGS[icon] ?? FALLBACK}
        </svg>
      )}
    </g>
  );
}
