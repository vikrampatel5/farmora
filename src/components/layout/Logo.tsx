export function LogoMark({ size = 40, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" fill="none" aria-hidden="true" className={className}>
      <circle cx="32" cy="32" r="29" stroke="currentColor" strokeWidth="2.2" />
      <path d="M9 42c9-8 17-9 24-3 8-7 15-7 22-1v14H9V42Z" fill="#829b65" />
      <path d="M11 49c9-5 19-5 29 0" stroke="#f4f0e5" strokeWidth="2" />
      <path d="M20 31c1-11 8-18 19-19-1 11-8 18-19 19Z" fill="#829b65" />
      <path d="M22 30c4-5 9-9 15-14" stroke="#f4f0e5" strokeWidth="2" />
      <path d="M37 14c5-6 12-6 16-3-3 6-8 9-15 8" fill="#dba64b" />
    </svg>
  );
}

export function Logo({ inverse }: { inverse?: boolean }) {
  return (
    <span className={`flex items-center gap-2 sm:gap-2.5 ${inverse ? 'text-cream' : 'text-forest'}`}>
      <LogoMark size={40} className="size-9 shrink-0 sm:size-10" />
      <span className="leading-none">
        <span className="block text-lg font-extrabold tracking-[0.06em] sm:text-[1.4rem] sm:tracking-[0.08em]">
          FARMORA
        </span>
        <span
          className={`mt-1 hidden text-[0.6rem] sm:block font-bold tracking-[0.2em] ${inverse ? 'text-[#c6d9a9]' : 'text-leaf-700'}`}
        >
          FROM FARMS TO YOUR HOME
        </span>
      </span>
    </span>
  );
}
