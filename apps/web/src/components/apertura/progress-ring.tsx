import { clampProgress } from './types';

export interface ProgressRingProps {
  value: number;
  label: string;
  detail?: string;
  size?: number;
  strokeWidth?: number;
  tone?: 'brand' | 'grade';
  className?: string;
}

export function ProgressRing({
  value,
  label,
  detail,
  size = 68,
  strokeWidth = 6,
  tone = 'brand',
  className = '',
}: ProgressRingProps) {
  const safe = clampProgress(value);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (safe / 100) * circumference;

  return (
    <div
      className={`ap3-progress-ring ${className}`.trim()}
      data-tone={tone}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={safe}
    >
      <div className="ap3-progress-ring-figure" style={{ width: size, height: size }}>
        <svg
          className="ap3-progress-ring-svg"
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          aria-hidden="true"
        >
          <circle
            className="ap3-progress-ring-track"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
          />
          <circle
            className="ap3-progress-ring-fill"
            cx={size / 2}
            cy={size / 2}
            r={radius}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={offset}
          />
        </svg>
        <span
          className="ap3-progress-ring-value"
          style={{ fontSize: `${Math.max(0.8125, size * 0.015)}rem` }}
        >
          {safe}%
        </span>
      </div>
      <div className="ap3-progress-ring-meta">
        <span className="ap3-progress-ring-label">{label}</span>
        {detail ? <span className="ap3-progress-ring-detail">{detail}</span> : null}
      </div>
    </div>
  );
}
