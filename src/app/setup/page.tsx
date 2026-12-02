export default function SetupPage() {
  return (
    <main className="mx-auto max-w-lg px-4 py-24">
      <h1 className="text-[17px] font-semibold tracking-tight">Almost there</h1>
      <p className="mt-2 text-[13px] text-muted">
        Add <code className="text-fg">NEXT_PUBLIC_SUPABASE_URL</code> and{" "}
        <code className="text-fg">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> to <code className="text-fg">.env.local</code>,
        then restart. See the README for the full setup.
      </p>
    </main>
  );
}
