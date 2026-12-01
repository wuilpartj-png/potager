import { useEffect } from 'react';

/** Browser tab title for a screen. */
export function usePageTitle(title: string): void {
  useEffect(() => {
    document.title = `${title} – Mon potager`;
  }, [title]);
}
