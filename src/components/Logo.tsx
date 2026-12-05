export function Logo({ small, light }: { small?: boolean; light?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2 ${light ? 'text-[var(--ivory)]' : 'text-[var(--ink)]'}`}>
      <svg width={small ? 22 : 26} height={small ? 22 : 26} viewBox="0 0 64 64" aria-hidden>
        <path d="M32 6l6.5 17.5L56 30l-17.5 6.5L32 54l-6.5-17.5L8 30l17.5-6.5z" fill="currentColor" />
        <circle cx="50" cy="12" r="5" fill="var(--rose)" />
      </svg>
      <span className={`font-display italic tracking-tight ${small ? 'text-xl' : 'text-2xl'}`}>Reverie</span>
    </span>
  )
}
