import { useEffect, useRef, useState } from 'react';

const PIPS: Record<number, Array<[number, number]>> = {
  1: [[22, 22]],
  2: [[13, 13], [31, 31]],
  3: [[13, 13], [22, 22], [31, 31]],
  4: [[13, 13], [31, 13], [13, 31], [31, 31]],
  5: [[13, 13], [31, 13], [22, 22], [13, 31], [31, 31]],
  6: [[13, 11], [31, 11], [13, 22], [31, 22], [13, 33], [31, 33]],
};

/**
 * Triggers a transient rolling flag whenever `rollKey` changes to a new defined roll event.
 */
export function useRollAnimation(rollKey: unknown, durationMs = 600): boolean {
  const prevKeyRef = useRef<unknown>(rollKey);
  const [rolling, setRolling] = useState(false);

  useEffect(() => {
    if (Object.is(prevKeyRef.current, rollKey)) return;
    prevKeyRef.current = rollKey;
    if (rollKey === null || rollKey === undefined || rollKey === false) {
      setRolling(false);
      return;
    }
    setRolling(true);
    const timer = window.setTimeout(() => {
      setRolling(false);
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [rollKey, durationMs]);

  return rolling;
}

interface RollingDieProps {
  value: number;
  rolling?: boolean;
  size?: number;
  variant?: 'default' | 'held' | 'used';
  rollSeed?: number;
  className?: string;
}

/**
 * Tactile rounded die SVG that physically tumbles and cycles faces while rolling.
 */
export function RollingDie({
  value,
  rolling = false,
  size = 40,
  variant = 'default',
  rollSeed = 0,
  className = '',
}: RollingDieProps) {
  const [face, setFace] = useState<number>(value);

  useEffect(() => {
    if (!rolling) {
      setFace(value);
      return;
    }
    let step = rollSeed;
    setFace(((step++) % 6) + 1);
    const interval = window.setInterval(() => {
      const next = 1 + Math.floor(Math.random() * 6);
      setFace(next);
    }, 65);
    return () => window.clearInterval(interval);
  }, [rolling, value, rollSeed]);

  const fill = variant === 'held' ? '#FEF3C7' : '#FFFFFF';
  const stroke = variant === 'held' ? '#F59E0B' : '#CBD5E1';
  const pipColor = variant === 'held' ? '#92400E' : '#0F172A';
  const borderWidth = variant === 'held' ? 3 : 2.2;
  const shown = Math.max(1, Math.min(6, rolling ? face : value));

  return (
    <div
      key={rolling ? `rolling-${rollSeed}` : `idle-${value}`}
      className={[
        'inline-flex items-center justify-center shrink-0',
        rolling ? 'animate-dice-tumble' : '',
        variant === 'used' && !rolling ? 'opacity-35' : '',
        className,
      ].join(' ')}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} viewBox="0 0 44 44" fill="none" aria-hidden="true">
        <rect x="2" y="3.5" width="40" height="39" rx="10" fill="#0F172A" fillOpacity="0.12" />
        <rect
          x="2"
          y="2"
          width="40"
          height="39"
          rx="10"
          fill={fill}
          stroke={stroke}
          strokeWidth={borderWidth}
        />
        <rect
          x="4.5"
          y="4"
          width="35"
          height="10"
          rx="6"
          fill="#FFFFFF"
          fillOpacity={variant === 'held' ? 0.35 : 0.65}
        />
        {(PIPS[shown] ?? []).map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy - 0.5} r="3.6" fill={pipColor} />
        ))}
      </svg>
    </div>
  );
}
