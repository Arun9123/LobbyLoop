import type { TutorialSlide } from '../../types/game';

function PickRowSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="24" y="18" width="152" height="84" rx="16" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="2.5" />
      <rect x="34" y="28" width="132" height="24" rx="12" fill="#FFE4E6" />
      <rect x="34" y="60" width="132" height="24" rx="12" fill="#D1FAE5" />
      {[56, 86, 116, 146].map((cx, i) => (
        <circle key={i} cx={cx} cy="40" r="8.5" fill={i === 1 || i === 2 ? '#F43F5E' : '#FDA4AF'} stroke={i === 1 || i === 2 ? '#0F172A' : 'none'} strokeWidth="2" />
      ))}
      {[56, 86, 116, 146].map((cx, i) => (
        <circle key={i} cx={cx} cy="72" r="8.5" fill="#10B981" opacity={i === 2 ? 0.35 : 1} />
      ))}
    </svg>
  );
}

function ConnectedOnlySvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="24" y="34" width="152" height="52" rx="16" fill="#FEF3C7" stroke="#FCD34D" strokeWidth="2" />
      <circle cx="52" cy="60" r="10" fill="#F59E0B" />
      <circle cx="84" cy="60" r="10" fill="#FDE68A" stroke="#D97706" strokeDasharray="3 2" strokeWidth="1.8" />
      <circle cx="116" cy="60" r="10" fill="#F59E0B" />
      <circle cx="148" cy="60" r="10" fill="#F59E0B" stroke="#0F172A" strokeWidth="2.5" />
      <line x1="116" y1="60" x2="148" y2="60" stroke="#0F172A" strokeWidth="2.5" strokeDasharray="3 3" />
      <text x="100" y="102" textAnchor="middle" fill="#64748B" fontSize="9.5" fontWeight="700">
        Cannot skip over popped bubbles
      </text>
    </svg>
  );
}

function LastLosesSvg({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 200 120" className={className} fill="none">
      <rect x="30" y="26" width="140" height="68" rx="16" fill="#E0E7FF" stroke="#A5B4FC" strokeWidth="2" />
      <circle cx="70" cy="60" r="11" fill="#C7D2FE" />
      <circle cx="100" cy="60" r="12" fill="#6366F1" className="animate-tut-pulse" />
      <circle cx="130" cy="60" r="11" fill="#C7D2FE" />
      <text x="100" y="64" textAnchor="middle" fill="#FFFFFF" fontSize="11" fontWeight="900">
        1
      </text>
      <text x="100" y="108" textAnchor="middle" fill="#BE123C" fontSize="9.5" fontWeight="800">
        Pop the very last bubble = YOU LOSE!
      </text>
    </svg>
  );
}

export const popItTutorial: TutorialSlide[] = [
  {
    title: 'Pick a Row & Pop',
    description:
      'On your turn, choose any row on the rainbow Pop-It board and pop 1 or more connected unpopped bubbles in that row.',
    Illustration: PickRowSvg,
  },
  {
    title: 'Stay Connected',
    description:
      'You can pop a whole streak at once, but you cannot jump across an already popped bubble or combine multiple rows.',
    Illustration: ConnectedOnlySvg,
  },
  {
    title: 'Last Bubble Loses',
    description:
      'Classic misère duel! Think ahead and force your opponent into a position where they are stuck popping the final bubble.',
    Illustration: LastLosesSvg,
  },
];
