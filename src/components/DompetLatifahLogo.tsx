interface DompetLatifahLogoProps {
  size?: number;
  variant?: 'brand' | 'crimson';
  className?: string;
}

export function DompetLatifahLogo({
  size = 34,
  variant = 'brand',
  className = '',
}: DompetLatifahLogoProps) {
  const isCrimson = variant === 'crimson';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Logo DL dompet Latifah — Transparan, Akuntabel, Amanah"
      className={`shrink-0 ${className}`}
    >
      <defs>
        <linearGradient id={`dl-bg-${variant}`} x1="2" y1="2" x2="38" y2="38" gradientUnits="userSpaceOnUse">
          {isCrimson ? (
            <>
              <stop offset="0%" stopColor="#991B1B" />
              <stop offset="100%" stopColor="#7F1D1D" />
            </>
          ) : (
            <>
              <stop offset="0%" stopColor="#15803D" />
              <stop offset="100%" stopColor="#14532D" />
            </>
          )}
        </linearGradient>
      </defs>

      {/* Base Rounded Wallet Emblem */}
      <rect
        x="1"
        y="1"
        width="38"
        height="38"
        rx="10"
        fill={`url(#dl-bg-${variant})`}
        stroke={isCrimson ? '#FCA5A5' : '#22C55E'}
        strokeOpacity={isCrimson ? '0.45' : '0.42'}
        strokeWidth="1.2"
      />

      {/* Subtle Transparent Glass Facet (Prinsip Transparan) */}
      <path
        d="M1 11C1 5.477 5.477 1 11 1H29C34.523 1 39 5.477 39 11V17.5C29 21 13 15 1 19.5V11Z"
        fill="#FFFFFF"
        fillOpacity="0.1"
      />

      {/* Monogram D (Dompet) */}
      <path
        d="M7.5 10.5H13.5C18.2 10.5 20.5 14 20.5 19.5C20.5 25 18.2 28.5 13.5 28.5H7.5V10.5Z"
        stroke="#FFFFFF"
        strokeWidth="3.1"
        strokeLinejoin="round"
      />

      {/* Monogram L (Latifah) */}
      <path
        d="M24.5 10.5V28.5H32.5"
        stroke="#FCD34D"
        strokeWidth="3.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Tiga Pilar Prinsip: Transparan · Akuntabel · Amanah */}
      <rect x="8" y="33.5" width="7" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.55" />
      <rect x="16.5" y="33.5" width="7" height="2" rx="1" fill="#FFFFFF" fillOpacity="0.9" />
      <rect x="25" y="33.5" width="7" height="2" rx="1" fill="#FCD34D" />
    </svg>
  );
}
