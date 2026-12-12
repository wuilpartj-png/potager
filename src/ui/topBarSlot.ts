import { useEffect, useState } from 'react';

/** Id of the left part of the top bar (src/app/TopBar.tsx), where a screen puts its title and commands. */
export const TOPBAR_SLOT_ID = 'topbar-page';

/**
 * That element, for createPortal. After a menu click the bar is already there, so the title is
 * in place before the app moves the focus to it; at start-up it comes one render later.
 */
export function useTopBarSlot(): HTMLElement | null {
  const [slot, setSlot] = useState<HTMLElement | null>(() => document.getElementById(TOPBAR_SLOT_ID));
  useEffect(() => {
    if (!slot) setSlot(document.getElementById(TOPBAR_SLOT_ID));
  }, [slot]);
  return slot;
}
