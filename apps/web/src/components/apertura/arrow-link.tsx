import Link from 'next/link';
import type { ReactNode } from 'react';

const GLYPHS = {
  'up-right': '↗',
  down: '↓',
} as const;

export interface ArrowLinkProps {
  children: ReactNode;
  href?: string;
  onClick?: () => void;
  direction?: keyof typeof GLYPHS;
  tone?: 'default' | 'brand';
  className?: string;
  ariaLabel?: string;
}

export function ArrowLink({
  children,
  href,
  onClick,
  direction = 'up-right',
  tone = 'default',
  className = '',
  ariaLabel,
}: ArrowLinkProps) {
  const classes = `ap3-arrow-link ${className}`.trim();
  const content = (
    <>
      <span className="ap3-arrow-link-label">{children}</span>
      <span className="ap3-arrow-link-glyph" aria-hidden="true">
        {GLYPHS[direction]}
      </span>
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        data-direction={direction}
        data-tone={tone}
        aria-label={ariaLabel}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      className={classes}
      data-direction={direction}
      data-tone={tone}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {content}
    </button>
  );
}
