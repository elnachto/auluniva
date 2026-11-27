import type { ReactNode } from 'react';
import type { ActivityKind } from './types';
import { VolumeObject } from './volume-object';

export interface EmptyStateProps {
  kind: ActivityKind;
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({
  kind,
  title,
  description,
  action,
  className = '',
}: EmptyStateProps) {
  return (
    <section className={`ap3-empty-state ${className}`.trim()}>
      <VolumeObject kind={kind} size="md" />
      <div className="ap3-empty-state-copy">
        <h2 className="ap3-empty-state-title">{title}</h2>
        <p className="ap3-empty-state-body">{description}</p>
        {action ? <div className="ap3-empty-state-action">{action}</div> : null}
      </div>
    </section>
  );
}
