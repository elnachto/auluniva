import type { ActivityKind } from './types';

export interface ActivityMarkProps {
  kind: ActivityKind;
  label: string;
  className?: string;
}

export function ActivityMark({ kind, label, className = '' }: ActivityMarkProps) {
  return (
    <span className={`ap3-activity-mark ${className}`.trim()} data-kind={kind}>
      <svg viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        {kind === 'assignment' ? (
          <>
            <path d="M5.5 3.5H12.5L15.5 6.5V16.5H5.5V3.5Z" />
            <path d="M8 10H13M8 13H11.5" />
          </>
        ) : null}
        {kind === 'quiz' ? (
          <>
            <circle cx="10" cy="10" r="7" />
            <path d="M7.2 10.2L9.2 12.2L13 8.2" />
          </>
        ) : null}
        {kind === 'material' ? (
          <>
            <path d="M4.5 5.5H15.5V14.5H4.5Z" />
            <path d="M7.5 5.5V14.5" />
          </>
        ) : null}
        {kind === 'forum' ? (
          <path d="M4 5.5C4 4.7 4.7 4 5.5 4H14.5C15.3 4 16 4.7 16 5.5V11.5C16 12.3 15.3 13 14.5 13H9L5.5 16V13H5.5C4.7 13 4 12.3 4 11.5V5.5Z" />
        ) : null}
        {kind === 'grade' ? (
          <>
            <circle cx="10" cy="10" r="7" />
            <path d="M10 6.8V10.4L12.4 11.8" />
          </>
        ) : null}
      </svg>
      <span>{label}</span>
    </span>
  );
}
