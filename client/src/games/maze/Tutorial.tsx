import type { TutorialSlide } from '../../types/game';

function NavigateMazeSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="44" y="14" width="112" height="102" rx="12" fill="#F8FAFC" stroke="#1E293B" strokeWidth="2.5" />
      <path
        d="M72 14 V65 M100 40 V90 M128 14 V40 M72 90 H128 M44 65 H72 M100 65 H156"
        stroke="#1E293B"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <path
        d="M58 28 V52 H86 V102 H142 V78"
        stroke="#6366F1"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="animate-tut-draw"
      />
      <circle cx="58" cy="28" r="6.5" fill="#4F46E5" />
      <circle cx="142" cy="102" r="6.5" fill="#10B981" />
    </svg>
  );
}

function GlideControlsSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="38" y="34" width="124" height="62" rx="14" fill="#EEF2FF" stroke="#C7D2FE" strokeWidth="2" />
      <line x1="62" y1="65" x2="138" y2="65" stroke="#4F46E5" strokeWidth="3" strokeDasharray="5 4" className="animate-tut-draw" />
      <circle cx="62" cy="65" r="8" fill="#4F46E5" />
      <circle cx="138" cy="65" r="9" fill="none" stroke="#4F46E5" strokeWidth="2" className="animate-tut-pulse" />
    </svg>
  );
}

function RaceExitSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="44" y="14" width="112" height="102" rx="12" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="2" />
      <circle cx="92" cy="84" r="8" fill="#4F46E5" className="animate-tut-pop" />
      <circle cx="72" cy="52" r="7" fill="#F43F5E" opacity="0.85" />
      <circle cx="132" cy="96" r="10" fill="#10B981" />
      <circle cx="132" cy="96" r="14" stroke="#10B981" strokeWidth="2" strokeDasharray="3 3" className="animate-tut-pulse" />
    </svg>
  );
}

export const mazeTutorial: TutorialSlide[] = [
  {
    title: 'Find the Path Out',
    description:
      'Start at the top-left corner and weave through the labyrinth to reach the green exit at the bottom-right.',
    Illustration: NavigateMazeSvg,
  },
  {
    title: 'Move Fast Your Way',
    description:
      'Use Arrow keys, WASD, touch swipes, the D-pad, or tap any cell along an open straight corridor to glide there.',
    Illustration: GlideControlsSvg,
  },
  {
    title: 'Beat the Clock or Friends',
    description:
      'Choose 11×11, 17×17, or 23×23 solo, or race friends in real time on the exact same maze seed!',
    Illustration: RaceExitSvg,
  },
];
