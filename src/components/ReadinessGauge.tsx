import { getScoreTone } from '../lib/scoring';

interface ReadinessGaugeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
}

export function ReadinessGauge({ score, size = 'md' }: ReadinessGaugeProps) {
  const safeScore = Math.max(0, Math.min(100, Math.round(score)));
  const tone = getScoreTone(safeScore);

  const dims =
    size === 'sm'
      ? { box: 44, stroke: 4, font: 'text-xs' }
      : size === 'lg'
      ? { box: 112, stroke: 8, font: 'text-2xl' }
      : { box: 72, stroke: 6, font: 'text-base' };

  const radius = (dims.box - dims.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safeScore / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{ width: dims.box, height: dims.box }}
      aria-label={`Readiness score ${safeScore} out of 100`}
    >
      <svg
        width={dims.box}
        height={dims.box}
        className="-rotate-90"
        viewBox={`0 0 ${dims.box} ${dims.box}`}
      >
        <circle
          cx={dims.box / 2}
          cy={dims.box / 2}
          r={radius}
          fill="none"
          strokeWidth={dims.stroke}
          className="stroke-slate-200 dark:stroke-slate-800"
        />
        <circle
          cx={dims.box / 2}
          cy={dims.box / 2}
          r={radius}
          fill="none"
          strokeWidth={dims.stroke}
          stroke={tone.stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 400ms cubic-bezier(0.16, 1, 0.3, 1), stroke 200ms ease',
          }}
        />
      </svg>
      <span
        className={`absolute font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 ${dims.font}`}
      >
        {safeScore}
      </span>
    </div>
  );
}
