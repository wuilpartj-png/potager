import { NavLink } from 'react-router';
import { navItems } from './navigation.ts';
import { SaveStatus } from './SaveStatus.tsx';

export function Sidebar() {
  return (
    <nav className="sidebar" aria-label="Navigation principale">
      <div className="sidebar__brand">
        <svg className="sidebar__mark" viewBox="0 0 512 512" aria-hidden="true" focusable="false">
          <ellipse cx="256" cy="382" rx="128" ry="32" fill="#8A6446" />
          <path d="M256 372V252" stroke="#FFFDF7" strokeWidth="26" strokeLinecap="round" fill="none" />
          <path d="M250 300C196 298 150 262 142 196C212 194 250 236 250 300Z" fill="#B5D28A" />
          <path d="M262 258C270 186 320 136 398 130C396 210 340 254 262 258Z" fill="#CFE3A8" />
        </svg>
        <span>Mon potager</span>
      </div>
      <ul className="sidebar__list">
        {navItems.map(({ path, label, icon: Icon }) => (
          <li key={path}>
            <NavLink to={path} end={path === '/'} className="sidebar__item">
              <Icon />
              <span>{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
      <div className="sidebar__footer">
        <SaveStatus />
      </div>
    </nav>
  );
}
