import { useEffect, useState } from 'react';
import { NavLink } from 'react-router';
import { Picto } from '../assets/pictos.tsx';
import { ChevronIcon } from '../ui/icons.tsx';
import { menuItems } from './navigation.ts';

const STORAGE_KEY = 'potager.menu';

/** The menu can be narrowed to its icons (default): the plan gets the room. The choice is kept in this browser. */
export function Sidebar() {
  const [open, setOpen] = useState(() => readOpen());
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, open ? 'open' : 'narrow');
    } catch {
      // Private browsing: the choice is just not kept.
    }
  }, [open]);

  return (
    <nav className={open ? 'sidebar sidebar--open' : 'sidebar'} aria-label="Navigation principale">
      <div className="sidebar__brand">
        <svg className="sidebar__mark" viewBox="0 0 512 512" aria-hidden="true" focusable="false">
          <ellipse cx="256" cy="382" rx="128" ry="32" fill="#8A6446" />
          <path d="M256 372V252" stroke="#FFFDF7" strokeWidth="26" strokeLinecap="round" fill="none" />
          <path d="M250 300C196 298 150 262 142 196C212 194 250 236 250 300Z" fill="#B5D28A" />
          <path d="M262 258C270 186 320 136 398 130C396 210 340 254 262 258Z" fill="#CFE3A8" />
        </svg>
        <span className="sidebar__name">Mon potager</span>
      </div>
      <ul className="sidebar__list">
        {menuItems.map(({ path, label, picto }) => (
          <li key={path}>
            <NavLink to={path} end={path === '/'} className="sidebar__item">
              <Picto name={picto} size={30} />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
      <button type="button" className="sidebar__toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <ChevronIcon className="sidebar__chevron" />
        <span>{open ? 'Réduire' : 'Ouvrir'}</span>
      </button>
    </nav>
  );
}

function readOpen(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'open';
  } catch {
    return false;
  }
}
