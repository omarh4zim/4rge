/** Square-ish brutalist progress ring with the percentage in the middle. */
export function ProgressRing({
  percent,
  size = 56,
  label,
}: {
  percent: number;
  size?: number;
  /** Accessible name, e.g. "Mobile Apps progress". */
  label: string;
}) {
  const value = Math.max(0, Math.min(100, Math.round(percent)));
  const stroke = 6;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={value}
      className="relative shrink-0"
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          className="stroke-border"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          strokeWidth={stroke}
          strokeDasharray={c}
          strokeDashoffset={c - (value / 100) * c}
          strokeLinecap="butt"
          className={value === 100 ? 'stroke-green' : 'stroke-cyan'}
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center font-mono text-xs font-black text-text">
        {value}%
      </span>
    </div>
  );
}
