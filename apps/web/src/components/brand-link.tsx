import Image from 'next/image';
import Link from 'next/link';

export function BrandLink({
  footer = false,
  href = '/',
  label,
}: {
  footer?: boolean;
  href?: string;
  label?: string;
}) {
  return (
    <Link
      href={href}
      className="site-name"
      aria-label={label ?? (footer ? 'Auluniva' : 'Auluniva, inicio')}
    >
      <Image src="/marca/auluniva.svg" width={699} height={176} alt="" unoptimized />
    </Link>
  );
}
