export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <circle cx="32" cy="32" r="11" className="fill-primary-foreground" />
        <circle
          cx="32"
          cy="32"
          r="19"
          fill="none"
          strokeWidth="4"
          strokeDasharray="30 90"
          strokeLinecap="round"
          transform="rotate(-50 32 32)"
          className="stroke-live animate-spin-slow"
        />
      </svg>
      <span className="font-display text-2xl leading-none">InterviewPilot</span>
    </span>
  );
}
