import { useId } from 'react';

export type BadgeCategory =
  | 'wins'
  | 'streak'
  | 'daily_streak'
  | 'time'
  | 'referral'
  | 'games_played'
  | 'explorer'
  | 'social';

export type BadgeLevel = 'bronze' | 'silver' | 'gold' | 'ruby';

const LEVEL_PALETTES: Record<
  BadgeLevel,
  {
    rimTop: string;
    rimBot: string;
    bgTop: string;
    bgBot: string;
    stroke: string;
    accent: string;
    leaf: string;
  }
> = {
  bronze: {
    rimTop: '#FDBA74',
    rimBot: '#9A3412',
    bgTop: '#7C2D12',
    bgBot: '#431407',
    stroke: '#EA580C',
    accent: '#FED7AA',
    leaf: '#FB923C',
  },
  silver: {
    rimTop: '#F8FAFC',
    rimBot: '#64748B',
    bgTop: '#334155',
    bgBot: '#0F172A',
    stroke: '#94A3B8',
    accent: '#E2E8F0',
    leaf: '#CBD5E1',
  },
  gold: {
    rimTop: '#FEF08A',
    rimBot: '#CA8A04',
    bgTop: '#92400E',
    bgBot: '#451A03',
    stroke: '#FACC15',
    accent: '#FEF9C3',
    leaf: '#FDE047',
  },
  ruby: {
    rimTop: '#FDA4AF',
    rimBot: '#9F1239',
    bgTop: '#881337',
    bgBot: '#4C0519',
    stroke: '#FB7185',
    accent: '#FFE4E6',
    leaf: '#FB7185',
  },
};

function renderMotif(category: BadgeCategory, color: string) {
  switch (category) {
    case 'wins':
      return (
        <path
          d="M14 28.5L12 18L17.5 21.8L22 15L26.5 21.8L32 18L30 28.5H14ZM14 30.5H30V32.5H14V30.5Z"
          fill={color}
        />
      );
    case 'streak':
      return (
        <path
          d="M24 13L15 24.5H22L20 33.5L29 22H22L24 13Z"
          fill={color}
          strokeLinejoin="round"
        />
      );
    case 'daily_streak':
      return (
        <path
          d="M22.5 13C22.5 13 28 17.5 28 23.5C28 27.6 25.2 31 21.5 31C17.8 31 15 27.6 15 23.5C15 20.4 16.8 17.8 18.4 16.3C18.2 18.6 19.6 20.1 20.9 20.1C19.8 17.4 22.5 13 22.5 13Z"
          fill={color}
        />
      );
    case 'time':
      return (
        <path
          d="M16 14H28V17L24 22L28 27V30H16V27L20 22L16 17V14ZM18.5 16.5L22 20.8L25.5 16.5H18.5ZM22 23.2L18.5 27.5H25.5L22 23.2Z"
          fill={color}
        />
      );
    case 'referral':
      return (
        <path
          d="M22 13L24.7 19.3L31.5 20L26.3 24.5L27.9 31.2L22 27.6L16.1 31.2L17.7 24.5L12.5 20L19.3 19.3L22 13Z"
          fill={color}
        />
      );
    case 'games_played':
      return (
        <path
          d="M15 16C13.9 16 13 16.9 13 18V28C13 29.1 13.9 30 15 30H29C30.1 30 31 29.1 31 28V18C31 16.9 30.1 16 29 16H15ZM18 20.5A1.5 1.5 0 1 1 18 23.5A1.5 1.5 0 1 1 18 20.5ZM26 20.5A1.5 1.5 0 1 1 26 23.5A1.5 1.5 0 1 1 26 20.5ZM22 24.5A1.5 1.5 0 1 1 22 27.5A1.5 1.5 0 1 1 22 24.5Z"
          fill={color}
        />
      );
    case 'explorer':
      return (
        <path
          d="M22 13L25.5 20.5L32 22L25.5 23.5L22 31L18.5 23.5L12 22L18.5 20.5L22 13Z"
          fill={color}
        />
      );
    case 'social':
      return (
        <path
          d="M18 20C19.7 20 21 18.7 21 17C21 15.3 19.7 14 18 14C16.3 14 15 15.3 15 17C15 18.7 16.3 20 18 20ZM26.5 21C27.9 21 29 19.9 29 18.5C29 17.1 27.9 16 26.5 16C25.1 16 24 17.1 24 18.5C24 19.9 25.1 21 26.5 21ZM18 22C14.7 22 12 23.7 12 26V29H24V26C24 23.7 21.3 22 18 22ZM26.5 22.8C25.6 22.8 24.7 23 24 23.3C25.2 24.2 25.8 25.4 25.8 26.8V29H31V26.2C31 24.2 29 22.8 26.5 22.8Z"
          fill={color}
        />
      );
  }
}

export function BadgeArt({
  category,
  level,
  locked = false,
  className = 'w-11 h-11',
}: {
  category: BadgeCategory;
  level: BadgeLevel;
  locked?: boolean;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const rimId = `badge-rim-${uid}`;
  const bgId = `badge-bg-${uid}`;

  const pal = locked
    ? {
        rimTop: '#E2E8F0',
        rimBot: '#94A3B8',
        bgTop: '#CBD5E1',
        bgBot: '#94A3B8',
        stroke: '#CBD5E1',
        accent: '#64748B',
        leaf: '#94A3B8',
      }
    : LEVEL_PALETTES[level];

  const showLeaves = level === 'silver' || level === 'gold' || level === 'ruby';
  const showFullWreath = level === 'gold' || level === 'ruby';
  const showCrownGem = level === 'gold' || level === 'ruby';

  return (
    <svg
      viewBox="0 0 44 46"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${locked ? 'opacity-60' : 'drop-shadow-sm'}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={rimId} x1="6" y1="4" x2="38" y2="40" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={pal.rimTop} />
          <stop offset="100%" stopColor={pal.rimBot} />
        </linearGradient>
        <linearGradient id={bgId} x1="22" y1="7" x2="22" y2="38" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={pal.bgTop} />
          <stop offset="100%" stopColor={pal.bgBot} />
        </linearGradient>
      </defs>

      {/* Tier 2+ Laurel Leaves flanking bottom */}
      {showLeaves && (
        <g opacity={locked ? 0.45 : 0.95}>
          {/* Left lower leaves */}
          <path d="M12 37C8.5 35.5 6 32.5 5.5 29C8.8 30.2 11 32.8 12 37Z" fill={pal.leaf} />
          <path d="M16 40.5C12.2 40 9.5 38 8 34.8C11.5 35.5 14 37.5 16 40.5Z" fill={pal.leaf} />
          {/* Right lower leaves */}
          <path d="M32 37C35.5 35.5 38 32.5 38.5 29C35.2 30.2 33 32.8 32 37Z" fill={pal.leaf} />
          <path d="M28 40.5C31.8 40 34.5 38 36 34.8C32.5 35.5 30 37.5 28 40.5Z" fill={pal.leaf} />
        </g>
      )}

      {/* Tier 3+ Extended Upper Wreath Leaves */}
      {showFullWreath && (
        <g opacity={locked ? 0.4 : 0.9}>
          <path d="M8.5 29C5.5 26.5 4 23 4.2 19.5C7.2 21.5 8.8 25 8.5 29Z" fill={pal.leaf} />
          <path d="M35.5 29C38.5 26.5 40 23 39.8 19.5C36.8 21.5 35.2 25 35.5 29Z" fill={pal.leaf} />
        </g>
      )}

      {/* Shield Crest */}
      <path
        d="M22 4L36.5 9.8V21.2C36.5 30 30.2 37 22 40.5C13.8 37 7.5 30 7.5 21.2V9.8L22 4Z"
        fill={`url(#${rimId})`}
      />
      <path
        d="M22 8.2L32.6 12.4V21.2C32.6 27.7 28 32.9 22 35.7C16 32.9 11.4 27.7 11.4 21.2V12.4L22 8.2Z"
        fill={`url(#${bgId})`}
        stroke={pal.stroke}
        strokeWidth="1"
        strokeOpacity="0.65"
      />

      {/* Top Glint */}
      {!locked && (
        <path
          d="M22 8.2L32.6 12.4V16.8C28.8 14.6 15.2 14.6 11.4 16.8V12.4L22 8.2Z"
          fill="#FFFFFF"
          fillOpacity="0.15"
        />
      )}

      {/* Center Emblem (scaled for crisp breathing room) */}
      <g transform="translate(22, 22) scale(0.8) translate(-22, -22)">
        {renderMotif(category, pal.accent)}
      </g>

      {/* Tier 3/4 Top Star or Ruby Gem */}
      {showCrownGem && !locked && (
        level === 'ruby' ? (
          <g>
            <polygon points="22,0.5 25.5,3.8 22,7.2 18.5,3.8" fill="#FB7185" stroke="#FFE4E6" strokeWidth="0.8" />
            <circle cx="8" cy="12" r="1.3" fill="#FFE4E6" />
            <circle cx="36" cy="12" r="1.3" fill="#FFE4E6" />
          </g>
        ) : (
          <polygon points="22,1 23.2,3.4 25.8,3.8 23.9,5.6 24.4,8.2 22,6.9 19.6,8.2 20.1,5.6 18.2,3.8 20.8,3.4" fill="#FEF08A" />
        )
      )}
    </svg>
  );
}
