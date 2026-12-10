import Link from 'next/link';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faGraduationCap } from '@fortawesome/free-solid-svg-icons';

export default function Logo({ href = '/' }: { href?: string }) {
  return (
    <Link href={href} className="logo" aria-label="TIC-APRENDE — início">
      <span className="logo__marca" aria-hidden>
        <FontAwesomeIcon icon={faGraduationCap} />
      </span>
      <span className="logo__texto">
        TIC<span>-</span>APRENDE
      </span>
    </Link>
  );
}
