import type { TutorialSlide } from '../../types/game';

function PourMatchingSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      {/* Left tube */}
      <rect x="48" y="26" width="28" height="82" rx="14" fill="#F8FAFC" stroke="#4F46E5" strokeWidth="2.5" />
      <rect x="52" y="84" width="20" height="18" rx="6" fill="#0EA5E9" />
      <rect x="52" y="64" width="20" height="18" rx="3" fill="#F43F5E" />
      {/* Right tube */}
      <rect x="124" y="26" width="28" height="82" rx="14" fill="#F8FAFC" stroke="#10B981" strokeWidth="2.5" />
      <rect x="128" y="84" width="20" height="18" rx="6" fill="#F43F5E" />
      <rect x="128" y="64" width="20" height="18" rx="3" fill="#F43F5E" className="animate-tut-pop" />
      {/* Arc arrow */}
      <path d="M68 48 Q100 14 132 48" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" className="animate-tut-draw" />
    </svg>
  );
}

function ExtraTubeSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      <rect x="52" y="26" width="26" height="80" rx="13" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
      <rect x="87" y="26" width="26" height="80" rx="13" fill="#F8FAFC" stroke="#94A3B8" strokeWidth="2.5" />
      <rect x="122" y="26" width="26" height="80" rx="13" fill="#EEF2FF" stroke="#4F46E5" strokeWidth="2.5" strokeDasharray="4 3" className="animate-tut-pulse" />
      <text x="135" y="71" textAnchor="middle" fill="#4F46E5" fontSize="18" fontWeight="700">+</text>
    </svg>
  );
}

function SixColorsDoneSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      {[
        { x: 42, c: '#F43F5E' },
        { x: 76, c: '#0EA5E9' },
        { x: 110, c: '#F59E0B' },
        { x: 144, c: '#10B981' },
      ].map((t, i) => (
        <g key={i}>
          <rect x={t.x} y="28" width="22" height="78" rx="11" fill="#F8FAFC" stroke="#10B981" strokeWidth="2" />
          <rect x={t.x + 3} y="36" width="16" height="64" rx="7" fill={t.c} />
        </g>
      ))}
    </svg>
  );
}

export const colorSortTutorial: TutorialSlide[] = [
  {
    title: 'Pour Matching Colors',
    description:
      'Tap a tube to pick up its top color, then tap a tube with the same top color (or an empty tube) that has space.',
    Illustration: PourMatchingSvg,
  },
  {
    title: 'Use Undo & Extra Tube',
    description:
      'Stuck in a corner? Use Undo to step back or tap +Tube once per round for an extra empty tube.',
    Illustration: ExtraTubeSvg,
  },
  {
    title: 'Sort All 6 Colors to Win',
    description:
      'Group all 4 segments of each of the 6 colors into their own pure tubes. First to finish wins in Online Rooms!',
    Illustration: SixColorsDoneSvg,
  },
];
