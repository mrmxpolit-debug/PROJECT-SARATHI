interface SarathiEmblemProps {
  className?: string;
  state?: 'idle' | 'listening' | 'thinking' | 'responding' | 'error';
}

export function SarathiEmblem({ className = 'w-6 h-6', state = 'idle' }: SarathiEmblemProps) {
  const ringClass =
    state === 'thinking'
      ? 'sarathi-orb-thinking text-cyan-500 dark:text-cyan-400'
      : state === 'responding'
        ? 'sarathi-orb-idle text-cyan-600 dark:text-cyan-300'
        : state === 'listening'
          ? 'sarathi-orb-idle text-emerald-600 dark:text-emerald-400'
          : state === 'error'
            ? 'text-red-600 dark:text-red-400'
            : 'sarathi-orb-idle text-indigo-700 dark:text-indigo-400';

  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`${className} ${ringClass}`}
      aria-hidden="true"
    >
      <circle cx="14" cy="14" r="11" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="14" cy="14" r="3.25" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M14 3V10.75M14 17.25V25M3 14H10.75M17.25 14H25M6.22 6.22L11.7 11.7M16.3 16.3L21.78 21.78M21.78 6.22L16.3 11.7M11.7 16.3L6.22 21.78"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}
