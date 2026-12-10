import Link from 'next/link';

export default function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="TIC-APRENDE — início">
      <span className="logo__marca" aria-hidden>
        T
      </span>
      <span className="logo__texto">
        TIC<span>-</span>APRENDE
      </span>
    </Link>
  );
}
