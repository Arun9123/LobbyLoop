import type { TutorialSlide } from '../../types/game';

function MoveMatchingBallsSvg() {
  return (
    <svg viewBox="0 0 200 130" className="w-full h-full max-w-[240px] max-h-[152px]" fill="none">
      {/* Left tube */}
      <rect x="48" y="34" width="28" height="78" rx="14" fill="#F8FAFC" stroke="#4F46E5" strokeWidth="2.5" />
      <circle cx="62" cy="96" r="8.5" fill="#0EA5E9" />
      <circle cx="62" cy="18" r="8.5" fill="#F43F5E" className="animate-tut-pop" />
      {/* Right tube */}
      <rect x="124" y="34" width="28" height="78" rx="14" fill="#F8FAFC" stroke="#10B981" strokeWidth="2.5" />
      <circle cx="138" cy="96" r="8.5" fill="#F43F5E" />
      <circle cx="138" cy="76" r="8.5" fill="#F43F5E" className="animate-tut-pop" />
      {/* Arc arrow */}
      <path d="M74 22 Q100 6 126 30" stroke="#4F46E5" strokeWidth="2.5" strokeLinecap="round" className="animate-tut-draw" />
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
          <rect x={t.x} y="26" width="22" height="82" rx="11" fill="#F8FAFC" stroke="#10B981" strokeWidth="2" />
          {[0, 1, 2, 3].map((j) => (
            <circle key={j} cx={t.x + 11} cy={95 - j * 18} r="7.2" fill={t.c} />
          ))}
        </g>
      ))}
    </svg>
  );
}

export const colorSortTutorial: TutorialSlide[] = [
  {
    title: 'Move Matching Balls',
    description:
      'Tap a tube to lift its top ball color, then tap a tube with the same top color (or an empty tube) that has space.',
    Illustration: MoveMatchingBallsSvg,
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
      'Group all 4 balls of each of the 6 colors into their own pure tubes. First to finish wins in Online Rooms!',
    Illustration: SixColorsDoneSvg,
  },
];
