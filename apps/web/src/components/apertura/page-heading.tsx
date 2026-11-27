import type { ReactNode } from 'react';

export interface PageHeadingProps {
  primary: string;
  secondary?: string;
  lead?: string;
  humanAccent?: string;
  actions?: ReactNode;
  aside?: ReactNode;
  size?: 'display' | 'compact';
  id?: string;
  className?: string;
}

export function PageHeading({
  primary,
  secondary,
  lead,
  humanAccent,
  actions,
  aside,
  size = 'display',
  id,
  className = '',
}: PageHeadingProps) {
  return (
    <header
      className={`ap3-page-heading ${className}`.trim()}
      data-size={size}
      data-has-aside={aside ? 'true' : 'false'}
    >
      <div className="ap3-page-heading-copy">
        {humanAccent ? <p className="ap3-page-heading-accent">{humanAccent}</p> : null}
        <h1 id={id} className="ap3-page-heading-title">
          {primary}
          {secondary ? <em className="ap3-page-heading-secondary">{secondary}</em> : null}
        </h1>
        {lead ? <p className="ap3-page-heading-lead">{lead}</p> : null}
        {actions ? <div className="ap3-page-heading-actions">{actions}</div> : null}
      </div>
      {aside ? <div className="ap3-page-heading-aside">{aside}</div> : null}
    </header>
  );
}
