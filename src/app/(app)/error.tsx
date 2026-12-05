"use client";

/** Shown when a screen fails to load. Nothing is lost; trying again reloads it. */
export default function AppError({ reset }: { error: Error; reset: () => void }) {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-4">
      <div className="w-full max-w-[340px] text-center">
        <h1 className="text-[22px] font-semibold tracking-tight">This screen did not load</h1>
        <p className="mt-1 text-[15px] text-muted">Your notes and tasks are safe. Check your connection and try again.</p>
        <button
          onClick={reset}
          className="mx-auto mt-6 flex h-10 items-center rounded-[10px] bg-accent px-4 text-[13.5px] font-medium text-accent-fg"
        >
          Try again
        </button>
      </div>
    </main>
  );
}
