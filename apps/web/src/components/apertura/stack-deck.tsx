'use client';

import { ActivityMark } from './activity-mark';
import { ArrowLink } from './arrow-link';
import type { ActivityKind } from './types';

export interface StackDeckItem {
  id: string;
  kind: ActivityKind;
  kindLabel: string;
  title: string;
  course: string;
  dueLabel: string;
  countdown?: string;
  actionLabel: string;
  href?: string;
  onSelect?: () => void;
}

export interface StackDeckProps {
  items: readonly StackDeckItem[];
  activeId?: string;
  ariaLabel: string;
  className?: string;
}

export function StackDeck({ items, activeId, ariaLabel, className = '' }: StackDeckProps) {
  return (
    <div className={`ap3-stack-deck ${className}`.trim()} role="region" aria-label={ariaLabel}>
      <div className="ap3-stack-stage">
        {items.map((item) => (
          <article
            key={item.id}
            className="ap3-stack-card"
            data-active={activeId === item.id ? 'true' : 'false'}
          >
            <div>
              <div className="ap3-stack-card-top">
                <ActivityMark kind={item.kind} label={item.kindLabel} />
                {item.countdown ? (
                  <span className="ap3-stack-countdown">{item.countdown}</span>
                ) : null}
              </div>
              <h3 className="ap3-stack-card-title">{item.title}</h3>
              <p className="ap3-stack-card-course">{item.course}</p>
            </div>
            <div className="ap3-stack-card-footer">
              <span className="ap3-stack-card-date">{item.dueLabel}</span>
              <ArrowLink href={item.href} onClick={item.onSelect} tone="brand">
                {item.actionLabel}
              </ArrowLink>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
