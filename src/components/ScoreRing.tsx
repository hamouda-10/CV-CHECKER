import React from 'react';

interface ScoreRingProps {
  score: number;
  label?: string;
  size?: number;
}

export const ScoreRing: React.FC<ScoreRingProps> = ({ score, label, size = 128 }) => {
  const clamped = Math.max(0, Math.min(100, Math.round(score)));
  const r = 50;
  const c = 2 * Math.PI * r;
  const offset = c - (clamped / 100) * c;

  const strokeColor =
    clamped >= 80
      ? 'stroke-emerald-600 dark:stroke-emerald-400'
      : clamped >= 55
      ? 'stroke-amber-500 dark:stroke-amber-400'
      : 'stroke-rose-600 dark:stroke-rose-400';

  const textColor =
    clamped >= 80
      ? 'text-emerald-700 dark:text-emerald-400'
      : clamped >= 55
      ? 'text-amber-700 dark:text-amber-300'
      : 'text-rose-700 dark:text-rose-400';

  return (
    <div className="flex flex-col items-center shrink-0">
      <div className="relative" style={{ width: size, height: size }}>
        <svg viewBox="0 0 120 120" className="w-full h-full -rotate-90" role="img" aria-label={`${label || 'Score'} ${clamped}%`}>
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="10"
            className="stroke-slate-200 dark:stroke-slate-800"
          />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            strokeWidth="10"
            strokeLinecap="round"
            strokeDasharray={c}
            strokeDashoffset={offset}
            className={`${strokeColor} transition-all duration-500 ease-out`}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className={`text-3xl font-extrabold tnum leading-none ${textColor}`}>{clamped}</span>
          <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mt-1 tnum">/ 100</span>
        </div>
      </div>
      {label && (
        <span className="mt-2 text-xs font-semibold text-slate-600 dark:text-slate-300">
          {label}
        </span>
      )}
    </div>
  );
};
