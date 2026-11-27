import Link from 'next/link';
import type { ButtonHTMLAttributes, ReactNode } from 'react';

const ARROWS = {
  'up-right': '↗',
  down: '↓',
  right: '→',
} as const;

export interface PillButtonProps {
  children: ReactNode;
  href?: string;
  arrow?: keyof typeof ARROWS;
  tone?: 'brand' | 'quiet';
  size?: 'md' | 'sm';
  className?: string;
  type?: ButtonHTMLAttributes<HTMLButtonElement>['type'];
  disabled?: boolean;
  onClick?: () => void;
  ariaLabel?: string;
}

export function PillButton({
  children,
  href,
  arrow,
  tone = 'brand',
  size = 'md',
  className = '',
  type = 'button',
  disabled = false,
  onClick,
  ariaLabel,
}: PillButtonProps) {
  const classes = `ap3-pill-button ${className}`.trim();
  const content = (
    <>
      <span>{children}</span>
      {arrow ? (
        <span className="ap3-pill-arrow" aria-hidden="true">
          {ARROWS[arrow]}
        </span>
      ) : null}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        className={classes}
        data-tone={tone}
        data-size={size}
        data-arrow={arrow}
        aria-label={ariaLabel}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type={type}
      className={classes}
      data-tone={tone}
      data-size={size}
      data-arrow={arrow}
      disabled={disabled}
      onClick={onClick}
      aria-label={ariaLabel}
    >
      {content}
    </button>
  );
}
