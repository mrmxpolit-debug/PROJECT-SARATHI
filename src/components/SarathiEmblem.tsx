interface SarathiEmblemProps {
  className?: string;
  state?: 'idle' | 'listening' | 'thinking' | 'responding' | 'error';
}

export function SarathiEmblem({ className = 'w-6 h-6', state = 'idle' }: SarathiEmblemProps) {
  const ringClass =
    state === 'thinking'
      ? 'sarathi-orb-thinking text-[var(--sarathi-mode-accent)]'
      : state === 'responding'
        ? 'sarathi-orb-idle text-[var(--sarathi-mode-accent)]'
        : state === 'listening'
          ? 'sarathi-orb-idle text-[var(--sarathi-success)]'
          : state === 'error'
            ? 'text-[var(--sarathi-error)]'
            : 'text-[var(--sarathi-mode-accent)]';

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${ringClass}`}
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="11" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.92" />
      <circle cx="14" cy="14" r="3.25" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="14" cy="14" r="1.1" fill="currentColor" />
      <path
        d="M14 3V10.75M14 17.25V25M3 14H10.75M17.25 14H25M6.22 6.22L11.7 11.7M16.3 16.3L21.78 21.78M21.78 6.22L16.3 11.7M11.7 16.3L6.22 21.78"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
        strokeOpacity="0.88"
      />
    </svg>
  );
}

