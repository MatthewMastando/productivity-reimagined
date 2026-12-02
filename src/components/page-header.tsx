export function PageHeader({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-border px-5">
      <h1 className="text-[13px] font-medium">{title}</h1>
      {children}
    </header>
  );
}

export function EmptyState({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center py-24 text-center">
      <p className="text-[13px] font-medium text-muted">{title}</p>
      {hint && <p className="mt-1 max-w-xs text-[12px] text-faint">{hint}</p>}
    </div>
  );
}
