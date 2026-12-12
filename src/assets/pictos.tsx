import type { ReactNode } from 'react';

/**
 * Colored pictograms (32 px grid) that show what a screen or a number is about, so it is understood
 * without reading: a house, a pot with a sprout, a basket of vegetables… They sit on a light round,
 * readable on the dark menu as on a card. Decorative: the word next to them carries the meaning.
 */
export type PictoName =
  | 'home'
  | 'plan'
  | 'sowing'
  | 'harvest'
  | 'rotation'
  | 'timeline'
  | 'catalogue'
  | 'settings'
  | 'terrain'
  | 'decor'
  | 'nursery'
  | 'transplant'
  | 'ready'
  | 'in-place';

const SOIL = '#8A6446';
const LEAF = '#4E9A2E';
const LEAF_LIGHT = '#8CC152';
const GRASS = '#B5D88A';
const POT = '#C8643B';
const WOOD = '#A57A45';

function Sprout({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M0 0V-6" stroke={LEAF} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M0-4C0-7-2-8.5-5-8.5-5-5.5-3-4 0-4z" fill={LEAF} />
      <path d="M0-5.5C0-8.5 2-10 5-10 5-7 3-5.5 0-5.5z" fill={LEAF_LIGHT} />
    </g>
  );
}

const PICTOS: Record<PictoName, ReactNode> = {
  home: (
    <>
      <rect x="3" y="25" width="26" height="3.5" rx="1.75" fill={GRASS} />
      <rect x="8" y="14" width="16" height="12" fill="#F6E7C8" />
      <path d="M5 15.5 16 6l11 9.5z" fill="#C0563F" />
      <rect x="14" y="19" width="4.5" height="7" rx="0.8" fill={SOIL} />
      <rect x="9.5" y="17" width="3" height="3" fill="#8FC3E0" />
    </>
  ),
  plan: (
    <>
      <rect x="3" y="4" width="26" height="24" rx="3" fill={GRASS} />
      <rect x="6" y="7" width="9" height="7" rx="1" fill={SOIL} />
      <rect x="6" y="17" width="9" height="8" rx="1" fill={SOIL} />
      <circle cx="8.5" cy="10.5" r="1.4" fill={LEAF_LIGHT} />
      <circle cx="12.5" cy="10.5" r="1.4" fill={LEAF_LIGHT} />
      <circle cx="8.5" cy="21" r="1.4" fill={LEAF_LIGHT} />
      <circle cx="12.5" cy="21" r="1.4" fill={LEAF_LIGHT} />
      <circle cx="22" cy="11.5" r="5" fill="#3F8A35" />
      <circle cx="20.5" cy="10" r="2" fill="#5FAE45" />
      <rect x="18.5" y="19.5" width="8" height="5.5" rx="1" fill="#E8D9B5" />
    </>
  ),
  sowing: (
    <>
      <path d="M8.5 19h15l-2 9h-11z" fill={POT} />
      <rect x="7" y="16.5" width="18" height="3.5" rx="1.2" fill="#D9794E" />
      <Sprout x={16} y={16.5} s={1.25} />
    </>
  ),
  harvest: (
    <>
      <path d="M8.5 15c0-8 15-8 15 0" stroke={WOOD} strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="12.5" cy="13.5" r="4" fill="#E2453C" />
      <path d="M11 9.8l1.5 1.2 1.5-1.2" stroke={LEAF} strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <path d="M17 15.5 24 7.5l1.6 1.6-6.5 7.4z" fill="#F08A24" />
      <path d="M24.3 7.8l2-2.3M25 8.6l2.6-1" stroke={LEAF} strokeWidth="1.4" strokeLinecap="round" />
      <path d="M4.5 15h23l-3 12.5h-17z" fill="#D7B27A" />
      <path d="M6 19h20M7 23h18" stroke={WOOD} strokeWidth="1.2" />
    </>
  ),
  rotation: (
    <>
      <path d="M25.5 13A10 10 0 0 0 8.2 9" stroke={LEAF} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M26 6.5V13h-6.5" stroke={LEAF} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M6.5 19a10 10 0 0 0 17.3 4" stroke={POT} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d="M6 25.5V19h6.5" stroke={POT} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <Sprout x={16} y={21} s={0.9} />
    </>
  ),
  timeline: (
    <>
      <rect x="4" y="7" width="12" height="4" rx="2" fill={LEAF_LIGHT} />
      <rect x="9" y="14" width="16" height="4" rx="2" fill={LEAF} />
      <rect x="14" y="21" width="12" height="4" rx="2" fill={POT} />
    </>
  ),
  catalogue: (
    <>
      <rect x="6" y="4.5" width="20" height="23" rx="2.5" fill="#3F7F5A" />
      <rect x="8.5" y="24" width="17.5" height="3.5" rx="1" fill="#F6F1E4" />
      <path d="M16 20.5V14" stroke="#F6F1E4" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M16 15.5c0-3.5 2.4-5.5 6-5.5 0 3.5-2.4 5.5-6 5.5z" fill={LEAF_LIGHT} />
      <path d="M16 17c0-2.6-1.8-4-4.5-4 0 2.6 1.8 4 4.5 4z" fill="#B5D88A" />
    </>
  ),
  settings: (
    <>
      <g fill="#7D8A83">
        {[0, 45, 90, 135].map((a) => (
          <rect key={a} x="14" y="4" width="4" height="24" rx="1.2" transform={`rotate(${a} 16 16)`} />
        ))}
      </g>
      <circle cx="16" cy="16" r="8" fill="#97A39C" />
      <circle cx="16" cy="16" r="3.2" fill="#F6F1E4" />
    </>
  ),
  terrain: (
    <>
      <path d="M5 25 7 7l19-2 2 18z" fill={GRASS} stroke={SOIL} strokeWidth="1.6" strokeDasharray="3 2" strokeLinejoin="round" />
      {[
        [5, 25],
        [7, 7],
        [26, 5],
        [28, 23],
      ].map(([x, y]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r="2.2" fill={SOIL} />
      ))}
    </>
  ),
  decor: (
    <>
      <rect x="9.5" y="15" width="3" height="11" rx="1" fill={SOIL} />
      <circle cx="11" cy="11" r="7" fill="#3F8A35" />
      <circle cx="9" cy="9" r="2.6" fill="#5FAE45" />
      <rect x="16" y="20" width="13" height="7" rx="1.5" fill={SOIL} />
      <circle cx="19.5" cy="23.5" r="1.6" fill={LEAF_LIGHT} />
      <circle cx="25.5" cy="23.5" r="1.6" fill={LEAF_LIGHT} />
    </>
  ),
  nursery: (
    <>
      <rect x="3" y="20" width="26" height="7" rx="1.5" fill="#4F6159" />
      {[8, 16, 24].map((x) => (
        <g key={x}>
          <rect x={x - 3} y="20.5" width="6" height="4" rx="1" fill={SOIL} />
          <Sprout x={x} y={21} s={0.85} />
        </g>
      ))}
    </>
  ),
  transplant: (
    <>
      <rect x="2.5" y="21" width="11" height="6" rx="1.2" fill="#4F6159" />
      <rect x="5" y="21.5" width="6" height="4" rx="1" fill={SOIL} />
      <Sprout x={8} y={22} s={0.8} />
      <path d="M11 11.5c3-4 7-4.5 10-2" stroke="#E07A1F" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M21.5 6.5l.2 3.5-3.4.6" stroke="#E07A1F" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M17.5 21h11l-1.6 6.5h-7.8z" fill={POT} />
      <rect x="16.5" y="19" width="13" height="2.8" rx="1" fill="#D9794E" />
      <Sprout x={23} y={19.5} s={1} />
    </>
  ),
  ready: (
    <>
      <ellipse cx="12" cy="24" rx="7" ry="3.5" fill={SOIL} />
      <path d="M10 26.5l-1 2.5M12.5 27l.2 2.5M15 26.5l1.2 2.2" stroke="#C9A985" strokeWidth="1.2" strokeLinecap="round" />
      <Sprout x={12} y={22} s={1.3} />
      <path d="M21 4.5l6 6-3.5 3.5c-2 2-4.5 1.8-6 .3s-1.7-4 .3-6z" fill="#A9B4AE" />
      <path d="M19.5 14.5l-3 3" stroke={WOOD} strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  'in-place': (
    <>
      <rect x="3" y="20" width="26" height="8" rx="2" fill={SOIL} />
      <Sprout x={9} y={21} />
      <Sprout x={16} y={21} />
      <Sprout x={23} y={21} />
    </>
  ),
};

export function Picto({ name, size = 32, className }: { name: PictoName; size?: number; className?: string }) {
  return (
    <span className={className ? `picto ${className}` : 'picto'} style={{ width: size, height: size }} aria-hidden="true">
      <svg width={size} height={size} viewBox="0 0 32 32" focusable="false">
        {PICTOS[name]}
      </svg>
    </span>
  );
}
