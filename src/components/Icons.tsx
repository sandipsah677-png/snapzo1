import type { SVGProps } from 'react';

export function AppLogoIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="appLogoGrad" x1="6" y1="4" x2="58" y2="60" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#2A95FF" />
          <stop offset="100%" stopColor="#0853E2" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill="url(#appLogoGrad)" />
      <rect
        x="1"
        y="1"
        width="62"
        height="62"
        rx="15"
        stroke="rgba(255,255,255,0.22)"
        strokeWidth="2"
      />
      <path
        d="M32 14v21m0 0-8.5-8.5M32 35l8.5-8.5"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M17 40.5v5A3.5 3.5 0 0 0 20.5 49h23a3.5 3.5 0 0 0 3.5-3.5v-5"
        stroke="#FFFFFF"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BoltIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M13.5 2L4.5 13.5H11.5L10.5 22L19.5 10.5H12.5L13.5 2Z"
        fill="#FACC15"
        stroke="#F59E0B"
        strokeWidth="1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function YouTubeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <rect x="4" y="10" width="40" height="28" rx="9" fill="#FF0000" />
      <path d="M20 18.5L31 24L20 29.5V18.5Z" fill="#FFFFFF" />
    </svg>
  );
}

export function FacebookIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="20" fill="#1877F2" />
      <path
        d="M26.5 38V25.5H30.5L31.2 20.8H26.5V17.9C26.5 16.5 26.9 15.6 28.9 15.6H31.4V11.4C30.9 11.3 29.4 11.2 27.7 11.2C24.1 11.2 21.6 13.4 21.6 17.5V20.8H17.5V25.5H21.6V38H26.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function InstagramIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <defs>
        <radialGradient id="igGrad" cx="0.28" cy="0.92" r="1.15">
          <stop offset="0%" stopColor="#FED373" />
          <stop offset="28%" stopColor="#F15245" />
          <stop offset="62%" stopColor="#D92E7F" />
          <stop offset="100%" stopColor="#515BD4" />
        </radialGradient>
      </defs>
      <rect x="6" y="6" width="36" height="36" rx="11" fill="url(#igGrad)" />
      <rect x="13" y="13" width="22" height="22" rx="6.5" stroke="#FFFFFF" strokeWidth="2.8" />
      <circle cx="24" cy="24" r="5.2" stroke="#FFFFFF" strokeWidth="2.8" />
      <circle cx="30.5" cy="17.5" r="1.7" fill="#FFFFFF" />
    </svg>
  );
}

export function WhatsAppIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <path
        d="M24 5C13.5 5 5 13.4 5 23.8C5 27.6 6.1 31.1 8.1 34.1L6 42.5L14.7 40.3C17.5 41.8 20.7 42.6 24 42.6C34.5 42.6 43 34.2 43 23.8C43 13.4 34.5 5 24 5Z"
        fill="#25D366"
      />
      <path
        d="M32.4 28.4C32 28.2 29.8 27.1 29.4 27C29 26.8 28.7 26.8 28.4 27.2C28.1 27.6 27.3 28.6 27 28.9C26.7 29.2 26.5 29.3 26.1 29.1C25.7 28.9 24.3 28.4 22.7 27C21.5 25.9 20.6 24.5 20.4 24.1C20.2 23.7 20.4 23.5 20.6 23.3C20.8 23.1 21 22.8 21.2 22.6C21.4 22.3 21.5 22.1 21.6 21.8C21.8 21.5 21.7 21.3 21.6 21.1C21.5 20.9 20.6 18.7 20.2 17.8C19.8 16.9 19.5 17 19.2 17H18.4C18.1 17 17.6 17.1 17.2 17.6C16.8 18 15.7 19.1 15.7 21.3C15.7 23.5 17.3 25.6 17.5 25.9C17.7 26.2 20.6 30.8 25.1 32.7C26.2 33.2 27 33.4 27.7 33.6C28.8 34 29.8 33.9 30.6 33.8C31.5 33.7 33.3 32.7 33.7 31.6C34.1 30.5 34.1 29.6 34 29.4C33.8 29.2 32.9 28.6 32.4 28.4Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function MoreDotsIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="20" fill="#E3EAF8" />
      <circle cx="16.5" cy="24" r="2.6" fill="#233058" />
      <circle cx="24" cy="24" r="2.6" fill="#233058" />
      <circle cx="31.5" cy="24" r="2.6" fill="#233058" />
    </svg>
  );
}

export function TikTokIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="20" fill="#111827" />
      <path
        d="M27.5 13V26.2C27.5 28.7 25.5 30.8 23 30.8C20.5 30.8 18.5 28.7 18.5 26.2C18.5 23.8 20.4 21.8 22.8 21.7V25C22.2 25.1 21.6 25.6 21.6 26.2C21.6 27 22.2 27.6 23 27.6C23.8 27.6 24.4 27 24.4 26.2V13H27.5Z"
        fill="#25F4EE"
      />
      <path
        d="M28.5 13.8C29.8 15.7 31.8 16.9 34 17.1V20.3C31.9 20.2 30 19.4 28.5 18.2V27C28.5 30.3 25.8 33 22.5 33C19.2 33 16.5 30.3 16.5 27C16.5 23.7 19.2 21 22.5 21C22.8 21 23.2 21 23.5 21.1V24.3C23.2 24.2 22.9 24.1 22.5 24.1C20.9 24.1 19.6 25.4 19.6 27C19.6 28.6 20.9 29.9 22.5 29.9C24.1 29.9 25.4 28.6 25.4 27V13.8H28.5Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function XTwitterIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="20" fill="#0F172A" />
      <path
        d="M16.5 15H21.2L24.8 20.1L29.3 15H31.8L25.9 21.6L32.3 33H27.6L23.7 26.4L18.1 33H15.6L22.5 24.9L16.5 15Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function PinterestIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" {...props}>
      <circle cx="24" cy="24" r="20" fill="#E60023" />
      <path
        d="M24.3 13C18.3 13 15 17 15 21.1C15 23.1 16 25.6 17.7 26.4C18 26.5 18.2 26.5 18.3 26.2L18.7 24.6C18.8 24.4 18.7 24.3 18.6 24.1C18 23.4 17.6 22.4 17.6 21.2C17.6 17.9 20.1 15.2 24 15.2C27.5 15.2 29.7 17.4 29.7 20.7C29.7 24.6 27.8 27.5 25.3 27.5C23.9 27.5 22.9 26.4 23.2 25C23.6 23.3 24.4 21.5 24.4 20.3C24.4 19.2 23.8 18.3 22.6 18.3C21.2 18.3 20.1 19.8 20.1 21.7C20.1 22.9 20.5 23.8 20.5 23.8L18.8 31C18.4 32.7 18.7 35 18.8 35.3C18.9 35.4 19.1 35.5 19.2 35.3C19.4 35.1 21.3 32.6 21.9 30.4L22.7 27.4C23.3 28.5 24.8 29.4 26.5 29.4C31.3 29.4 34.6 25 34.6 19.9C34.6 15.5 30.7 13 24.3 13Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

export function ClapperboardIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 64" fill="none" aria-hidden="true" {...props}>
      <g transform="rotate(-8 32 32)">
        <rect x="8" y="21" width="48" height="33" rx="6" fill="#1E293B" stroke="#0F172A" strokeWidth="1.5" />
        <rect x="8" y="13" width="48" height="10" rx="3" fill="#334155" />
        <path d="M14 13L20 23H14L8 13H14Z" fill="#E2E8F0" />
        <path d="M26 13L32 23H26L20 13H26Z" fill="#E2E8F0" />
        <path d="M38 13L44 23H38L32 13H38Z" fill="#E2E8F0" />
        <path d="M50 13L56 23H50L44 13H50Z" fill="#E2E8F0" />
        <rect x="21" y="29" width="22" height="17" rx="4.5" fill="#EF4444" />
        <path d="M29 33.5L37 37.5L29 41.5V33.5Z" fill="#FFFFFF" />
      </g>
    </svg>
  );
}

export function LinkChainIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DownloadTrayIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M12 4v10m0 0-4-4m4 4 4-4"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2"
        stroke="currentColor"
        strokeWidth="2.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function MusicNoteBadgeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <rect width="24" height="24" rx="6" fill="#DBEAFE" />
      <path
        d="M15.5 6.5V15a2.5 2.5 0 1 1-1.8-2.4V8.5L10 9.6v6.9a2.5 2.5 0 1 1-1.8-2.4V8.2l7.3-1.7Z"
        fill="#1D4ED8"
      />
    </svg>
  );
}

export function HdBadgeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 26 20" fill="none" aria-hidden="true" {...props}>
      <rect width="26" height="20" rx="5" fill="#1D4ED8" />
      <text
        x="13"
        y="13.8"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="10.5"
        fontWeight="800"
        fontFamily="Plus Jakarta Sans, sans-serif"
      >
        HD
      </text>
    </svg>
  );
}

export function RocketBadgeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" {...props}>
      <path
        d="M16.5 3.5C20.5 3.5 24 5 24.5 5.5C25 6 26.5 9.5 22.5 13.5L15.5 20.5L7.5 12.5L14.5 5.5C15.2 4.8 15.8 3.5 16.5 3.5Z"
        fill="#EF4444"
      />
      <path
        d="M15 5L23 13L16 20L8 12L15 5Z"
        fill="#3B82F6"
      />
      <circle cx="17" cy="11" r="2.3" fill="#E0F2FE" />
      <path d="M8 14L4 15.5L7 19L11 17L8 14Z" fill="#EF4444" />
      <path d="M14 20L12.5 24L9 21L11 17L14 20Z" fill="#EF4444" />
      <path d="M6.5 20.5L4 24L7.5 21.5L6.5 20.5Z" fill="#F97316" />
    </svg>
  );
}

export function ShieldCheckBadgeIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 28 28" fill="none" aria-hidden="true" {...props}>
      <path
        d="M14 2.5L4.5 6.5V13.2C4.5 19.3 8.5 24.6 14 26C19.5 24.6 23.5 19.3 23.5 13.2V6.5L14 2.5Z"
        fill="#16A34A"
      />
      <path
        d="M10 14.3L12.8 17.1L18.5 11.4"
        stroke="#FFFFFF"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function DiamondIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
      <path d="M8 6H24L29 13L16 27L3 13L8 6Z" fill="#60A5FA" />
      <path d="M8 6L12 13H3L8 6Z" fill="#93C5FD" />
      <path d="M24 6L20 13H29L24 6Z" fill="#3B82F6" />
      <path d="M12 13H20L16 27L12 13Z" fill="#2563EB" />
      <path d="M12 13L16 6L20 13H12Z" fill="#DBEAFE" />
    </svg>
  );
}

export function HeadsetIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" {...props}>
      <path
        d="M6 17V15C6 9.5 10.5 5 16 5C21.5 5 26 9.5 26 15V17"
        stroke="#1D4ED8"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <rect x="4" y="15" width="5" height="9" rx="2.5" fill="#2563EB" />
      <rect x="23" y="15" width="5" height="9" rx="2.5" fill="#2563EB" />
      <path
        d="M25 23C25 25.5 22.5 27 18.5 27H16"
        stroke="#1D4ED8"
        strokeWidth="2.3"
        strokeLinecap="round"
      />
      <circle cx="15" cy="27" r="2" fill="#2563EB" />
    </svg>
  );
}

export function HeartIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" {...props}>
      <path d="M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z" />
    </svg>
  );
}

export function CloudDownloadIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 52" fill="none" aria-hidden="true" {...props}>
      <defs>
        <linearGradient id="cloudGrad" x1="12" y1="4" x2="52" y2="48" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="100%" stopColor="#0284C7" />
        </linearGradient>
      </defs>
      <path
        d="M49.5 21.5C48.3 13.3 41.3 7 32.8 7C25.2 7 18.8 12.1 16.8 19.1C10.7 19.9 6 25.1 6 31.4C6 38.3 11.6 44 18.5 44H48.5C54.3 44 59 39.3 59 33.5C59 27.9 54.7 23.1 49.5 21.5Z"
        fill="url(#cloudGrad)"
      />
      <path
        d="M32 19V34M32 34L26 28M32 34L38 28"
        stroke="#FFFFFF"
        strokeWidth="4.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ChevronRightIcon(props: SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 24 24" fill="none" aria-hidden="true" {...props}>
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
