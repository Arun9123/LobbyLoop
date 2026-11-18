export function ConnectFourCardArt({ className = 'w-full h-full' }: { className?: string }) {
  return (
    <svg viewBox="0 0 160 120" fill="none" className={className} aria-hidden="true">
      <rect width="160" height="120" rx="16" fill="#FFF1F2" />
      {/* Board body */}
      <rect x="26" y="20" width="108" height="84" rx="12" fill="#312E81" />
      {/* 5x4 stylized slots */}
      {[0, 1, 2, 3, 4].map((c) =>
        [0, 1, 2, 3].map((r) => {
          const cx = 42 + c * 19;
          const cy = 34 + r * 18;
          let fill = '#1E1B4B';
          // Diagonal coral win
          if (
            (r === 3 && c === 0) ||
            (r === 2 && c === 1) ||
            (r === 1 && c === 2) ||
            (r === 0 && c === 3)
          ) {
            fill = '#FB7185';
          } else if (
            (r === 3 && c === 1) ||
            (r === 3 && c === 2) ||
            (r === 2 && c === 2) ||
            (r === 3 && c === 4)
          ) {
            fill = '#FBBF24';
          }
          return <circle key={`${r}-${c}`} cx={cx} cy={cy} r="6.5" fill={fill} />;
        })
      )}
    </svg>
  );
}
