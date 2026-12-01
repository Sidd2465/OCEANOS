import type { ReactNode } from 'react';

export type IconName =
  | 'dashboard'
  | 'monitor'
  | 'missions'
  | 'control'
  | 'twin'
  | 'analytics'
  | 'water'
  | 'temperature'
  | 'battery'
  | 'signal'
  | 'gps'
  | 'autopilot'
  | 'bell'
  | 'chevron'
  | 'pin'
  | 'plus'
  | 'play'
  | 'pause'
  | 'stop'
  | 'alert'
  | 'download'
  | 'calendar'
  | 'ship'
  | 'sensor'
  | 'check'
  | 'compass'
  | 'clock'
  | 'speed'
  | 'user'
  | 'close';

const paths: Record<IconName, ReactNode> = {
  dashboard: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  monitor: <><path d="M4 5h16v12H4z" /><path d="M8 21h8M12 17v4M7 10h3l2 3 2-5 1 2h2" /></>,
  missions: <><path d="m3 17 6-7 4 3 7-9" /><circle cx="3" cy="17" r="1.5" /><circle cx="9" cy="10" r="1.5" /><circle cx="13" cy="13" r="1.5" /><circle cx="20" cy="4" r="1.5" /></>,
  control: <><path d="M12 3v18M3 12h18" /><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="2" /></>,
  twin: <><path d="M4 7 12 3l8 4v10l-8 4-8-4z" /><path d="m4 7 8 4 8-4M12 11v10" /></>,
  analytics: <><path d="M4 19V5M4 19h17" /><path d="m7 15 4-5 3 2 6-7" /></>,
  water: <><path d="M12 3s-6 7-6 11a6 6 0 0 0 12 0c0-4-6-11-6-11Z" /><path d="M9 15a3 3 0 0 0 3 3" /></>,
  temperature: <><path d="M14 14.8V5a3 3 0 0 0-6 0v9.8a5 5 0 1 0 6 0Z" /><path d="M11 8v9" /></>,
  battery: <><rect x="3" y="7" width="17" height="10" rx="2" /><path d="M22 10v4M7 10v4" /></>,
  signal: <><path d="M5 10a10 10 0 0 1 14 0M8 13a6 6 0 0 1 8 0M11 16a2 2 0 0 1 2 0M12 19h.01" /></>,
  gps: <><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="3" /><path d="M12 2v3M22 12h-3M12 22v-3M2 12h3" /></>,
  autopilot: <><path d="M12 3 4 7v5c0 5 4 8 8 9 4-1 8-4 8-9V7z" /><path d="m9 12 2 2 4-4" /></>,
  bell: <><path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9" /><path d="M10 21h4" /></>,
  chevron: <path d="m7 10 5 5 5-5" />,
  pin: <><path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z" /><circle cx="12" cy="10" r="2.5" /></>,
  plus: <><path d="M12 5v14M5 12h14" /></>,
  play: <path d="m8 5 11 7-11 7z" />,
  pause: <><path d="M8 5v14M16 5v14" /></>,
  stop: <rect x="6" y="6" width="12" height="12" rx="1" />,
  alert: <><path d="m12 3 10 18H2z" /><path d="M12 9v5M12 17h.01" /></>,
  download: <><path d="M12 3v12M7 10l5 5 5-5M4 20h16" /></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M16 3v4M8 3v4M3 10h18" /></>,
  ship: <><path d="m3 15 2 5h14l2-5-9 2zM12 4v9M7 13h10l-2-4H9z" /><path d="M3 22c3-2 5 2 9 0s6 2 9 0" /></>,
  sensor: <><circle cx="12" cy="12" r="2" /><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14M8 8a6 6 0 0 0 0 8M16 8a6 6 0 0 1 0 8" /></>,
  check: <path d="m5 12 4 4L19 6" />,
  compass: <><circle cx="12" cy="12" r="9" /><path d="m15 9-2 5-5 2 2-5z" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  speed: <><path d="M4 18a9 9 0 1 1 16 0" /><path d="m12 14 4-5M6 18h12" /></>,
  user: <><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></>,
  close: <><path d="m6 6 12 12M18 6 6 18" /></>,
};

export function Icon({ name, size = 18, className }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {paths[name]}
    </svg>
  );
}
