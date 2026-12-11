import Link from 'next/link';

export default function Logo({ href = '/', claro = false }: { href?: string; claro?: boolean }) {
  return (
    <Link href={href} className={`logo${claro ? ' logo--claro' : ''}`} aria-label="TIC-APRENDE — início">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo-ticaprende.png" alt="" className="logo__img" width={36} height={36} />
      <span className="logo__texto">
        TIC<span>-</span>APRENDE
      </span>
    </Link>
  );
}
