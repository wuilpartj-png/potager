import type { ReactNode, SVGProps } from 'react';

/**
 * Line icons drawn for the app (DESIGN.md: 20 px grid, stroke 1.8, currentColor).
 * Decorative by default: the label next to the icon carries the meaning.
 */
type IconProps = Omit<SVGProps<SVGSVGElement>, 'children'> & { size?: number };

function Icon({ size = 20, children, ...rest }: IconProps & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export function HomeIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 9.2 10 3.5l7 5.7" />
      <path d="M5 8v8.5h3.5v-4.5h3v4.5H15V8" />
    </Icon>
  );
}

export function PlanIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <rect x="2.5" y="3.5" width="15" height="13" rx="2" />
      <path d="M2.5 9.5h6M8.5 3.5v13M12.5 9.5h5M12.5 9.5v7" />
    </Icon>
  );
}

export function SowingIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M5.5 13h9l-1.2 4.5H6.7z" />
      <path d="M10 13V8.5" />
      <path d="M10 10C10 7 8 5.2 4.8 5.2c0 3 2 4.8 5.2 4.8z" />
      <path d="M10 8.5c0-3 2-4.8 5.2-4.8 0 3-2 4.8-5.2 4.8z" />
    </Icon>
  );
}

export function HarvestIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 8.5a4 4 0 0 1 8 0" />
      <path d="M2.8 8.5h14.4l-1.6 8H4.4z" />
      <path d="M7.5 11.2v2.6M10 11.2v2.6M12.5 11.2v2.6" />
    </Icon>
  );
}

export function RotationIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M15.8 8A6.2 6.2 0 0 0 4.6 6.4" />
      <path d="M4.2 12a6.2 6.2 0 0 0 11.2 1.6" />
      <path d="M16 3.8V8h-4.2" />
      <path d="M4 16.2V12h4.2" />
    </Icon>
  );
}

export function TimelineIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 5.5h7M6 10h9.5M4.5 14.5h6" />
      <path d="M13 3v14" strokeDasharray="1.6 2.4" />
    </Icon>
  );
}

export function CatalogueIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M4 16V5a2 2 0 0 1 2-2h10v11.5H6a2 2 0 0 0-2 2 1.5 1.5 0 0 0 1.5 1.5H16" />
      <path d="M10 11.5V8M10 9.2c0-1.8 1.2-2.9 3-2.9 0 1.8-1.2 2.9-3 2.9z" />
    </Icon>
  );
}

export function SettingsIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M3 6h3M10 6h7M3 14h7M14 14h3" />
      <circle cx="8" cy="6" r="2" />
      <circle cx="12" cy="14" r="2" />
    </Icon>
  );
}

/** Status icons: always next to a word, never alone (DESIGN.md). */
export function CheckCircleIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="10" cy="10" r="7.5" />
      <path d="m6.8 10.2 2.2 2.2 4.2-4.6" />
    </Icon>
  );
}

export function WarningIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M10 3 2.5 16.5h15z" />
      <path d="M10 8.2v3.6M10 14.2v.1" />
    </Icon>
  );
}

export function InfoIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <circle cx="10" cy="10" r="7.5" />
      <path d="M10 9v4.8M10 6.3v.1" />
    </Icon>
  );
}

/** Top bar (lot H): save to the folder. */
export function CloudSaveIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M6 15.5H5.2a3.7 3.7 0 0 1-.4-7.4 5 5 0 0 1 9.7 1.1h.3a3.2 3.2 0 0 1 0 6.3H14" />
      <path d="M10 16.5V10.5M7.6 12.8 10 10.4l2.4 2.4" />
    </Icon>
  );
}

/** Top bar (lot H): turns while potager.json is being written. */
export function SyncIcon(props: IconProps) {
  return (
    <Icon {...props}>
      <path d="M16 10a6 6 0 0 1-10.4 4.1M4 10a6 6 0 0 1 10.4-4.1" />
      <path d="M14.6 2.8v3.3h-3.3M5.4 17.2v-3.3h3.3" />
    </Icon>
  );
}
