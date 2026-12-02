"use client";
import { useRef, useTransition } from "react";
import { captureAction } from "./actions";

export function CaptureBox() {
  const ref = useRef<HTMLInputElement>(null);
  const [pending, start] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const text = ref.current?.value.trim();
    if (!text) return;
    start(async () => {
      await captureAction(text);
      if (ref.current) ref.current.value = "";
    });
  }

  return (
    <form onSubmit={submit} className="px-5 pt-5">
      <input
        ref={ref}
        autoFocus
        disabled={pending}
        placeholder="Capture anything…   [] task   #tag   @tomorrow"
        className="h-10 w-full rounded-lg border border-border bg-elevated px-3 text-[14px] outline-none transition-shadow placeholder:text-faint focus:border-accent focus:ring-3 focus:ring-ring"
      />
    </form>
  );
}
