import Link from 'next/link';

interface LogoProps {
  href?: string;
  compact?: boolean;
  inverted?: boolean;
}


export function Logo({ href = '/', compact = false, inverted = false }: LogoProps) {
  return (
    <Link
      href={href}
      className={`group inline-flex items-center gap-2.5 font-display font-bold tracking-tight ${
        inverted ? 'text-[#F6F4EF]' : 'text-base-content'
      }`}
    >
      <span
        className={`grid size-8 shrink-0 place-items-center rounded-[5px] transition-colors ${
          inverted
            ? 'bg-[#C84326] text-white'
            : 'bg-neutral text-neutral-content group-hover:bg-primary'
        }`}
        aria-hidden="true"
      >
        <svg viewBox="0 0 24 24" className="size-[18px]" fill="none" stroke="currentColor" strokeWidth="1.9">
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M8.5 4.5 5 6.5 3 10.5l3 1.5v7.5h12V12l3-1.5-2-4-3.5-2a3.5 3.5 0 0 1-7 0Z"
          />
          <path strokeLinecap="round" d="M12 10.2v4.6M9.7 12.5h4.6" strokeWidth="1.6" />
        </svg>
      </span>
      {!compact && (
        <span className="flex items-baseline gap-0.5 text-[1.125rem] leading-none">
          <span>Print</span>
          <span className={inverted ? 'text-[#F09A84]' : 'text-primary'}>Craft</span>
        </span>
      )}
    </Link>
  );
}
