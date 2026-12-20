export function SectionHeading({
  number,
  eyebrow,
  title,
  subtitle,
  align = 'left',
}: {
  number?: string;
  eyebrow?: string;
  title: string;
  subtitle?: string;
  align?: 'left' | 'center';
}) {
  const centered = align === 'center';
  return (
    <div className={centered ? 'mx-auto max-w-2xl text-center' : 'max-w-2xl'}>
      {(number || eyebrow) && (
        <div
          className={`mb-3 flex items-center gap-2.5 text-xs font-semibold uppercase tracking-widest ${
            centered ? 'justify-center' : ''
          }`}
        >
          {number && (
            <span className="rounded-md border border-cyan-400/30 bg-cyan-500/10 px-2 py-0.5 font-mono text-cyan-400 [data-theme=light]_&:text-cyan-800">
              {number}
            </span>
          )}
          {eyebrow && <span className="text-[var(--text-muted)]">{eyebrow}</span>}
        </div>
      )}
      <h2 className="text-2xl font-bold tracking-tight text-[var(--text)] sm:text-3xl">{title}</h2>
      {subtitle && <p className="mt-3 text-base text-[var(--text-muted)]">{subtitle}</p>}
    </div>
  );
}
