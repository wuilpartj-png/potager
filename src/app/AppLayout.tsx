import { useEffect, useRef, type MouseEvent } from 'react';
import { Outlet, useLocation } from 'react-router';
import { NoFolderBanner } from './NoFolderBanner.tsx';
import { Sidebar } from './Sidebar.tsx';
import { TopBar } from './TopBar.tsx';
import { UpdateBanner } from './UpdateBanner.tsx';
import './app.css';

export function AppLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef<HTMLElement>(null);
  const isFirstRender = useRef(true);

  // After a menu click, move keyboard and screen reader focus to the new screen's title.
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    mainRef.current?.querySelector<HTMLElement>('h1')?.focus();
  }, [pathname]);

  return (
    <div className="app">
      <a className="skip-link" href="#content" onClick={focusContent}>
        Aller au contenu
      </a>
      <Sidebar />
      <main id="content" className="app__main" ref={mainRef} tabIndex={-1}>
        <div className="app__top">
          <NoFolderBanner />
          <TopBar />
        </div>
        <UpdateBanner />
        <Outlet />
      </main>
    </div>
  );
}

// With hash routing, a plain #content link would change the route: move focus instead.
function focusContent(event: MouseEvent<HTMLAnchorElement>) {
  event.preventDefault();
  document.getElementById('content')?.focus();
}
