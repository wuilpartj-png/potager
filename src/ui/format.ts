/** French formats for the interface (DESIGN.md: numbers written the French way). */

const LOCALE = 'fr-FR';

/** "14:02" today, "hier à 14:02", or "le 3 décembre à 14:02". */
export function formatSavedTime(at: number, now: number = Date.now()): string {
  const date = new Date(at);
  const time = date.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });
  const day = startOfDay(at);
  const today = startOfDay(now);
  if (day === today) return `à ${time}`;
  if (day === startOfDay(today - 12 * 3600 * 1000)) return `hier à ${time}`;
  const options: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' };
  if (date.getFullYear() !== new Date(now).getFullYear()) options.year = 'numeric';
  return `le ${firstOfMonth(date.toLocaleDateString(LOCALE, options))} à ${time}`;
}

/** "Lundi 23 novembre 2026". */
export function formatLongDate(at: number): string {
  const text = new Date(at).toLocaleDateString(LOCALE, {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
  return firstOfMonth(text.charAt(0).toUpperCase() + text.slice(1));
}

/** French writes "1er décembre", not "1 décembre". */
function firstOfMonth(text: string): string {
  return text.replace(/(^|\s)1(\s)/, '$11er$2');
}

/** "186 Ko", "1,2 Mo". */
export function formatSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
  const mo = bytes / (1024 * 1024);
  return `${mo.toLocaleString(LOCALE, { maximumFractionDigits: 1 })} Mo`;
}

function startOfDay(at: number): number {
  const d = new Date(at);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}
