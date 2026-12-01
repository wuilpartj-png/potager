import type { ReactNode } from 'react';
import { CheckCircleIcon, InfoIcon, WarningIcon } from './icons.tsx';

export type BannerTone = 'ok' | 'info' | 'warn' | 'alert';

/** Colored message with an icon (DESIGN.md › Bandeaux): the words carry the meaning, not the color. */
export function Banner({ tone, children }: { tone: BannerTone; children: ReactNode }) {
  const Icon = tone === 'ok' ? CheckCircleIcon : tone === 'info' ? InfoIcon : WarningIcon;
  return (
    <div className={`banner banner--${tone}`} role={tone === 'alert' ? 'alert' : 'status'}>
      <Icon className="banner__icon" size={22} />
      <p>{children}</p>
    </div>
  );
}
