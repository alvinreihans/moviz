export function Logo({ className = "" }: { className?: string }) {
  return (
    <span
      className={`font-display tracking-[0.06em] text-accent select-none leading-none ${className}`}
    >
      MOVIZ
    </span>
  );
}
