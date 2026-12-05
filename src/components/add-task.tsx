"use client";
import { useState } from "react";
import { Plus } from "lucide-react";
import { addTaskAction } from "@/app/(app)/actions";
import { useShell } from "./shell";

/** One-line task entry. Takes the capture syntax, so "Call Sam @fri" sets a date. */
export function AddTask({ noteId, dueToday }: { noteId?: string; dueToday?: boolean }) {
  const [v, setV] = useState("");
  const { act } = useShell();
  return (
    <form
      className="addtask"
      onSubmit={(e) => {
        e.preventDefault();
        if (!v.trim()) return;
        const text = v;
        setV("");
        act(() => addTaskAction(text, { noteId, dueToday }), () => setV(text));
      }}
    >
      <Plus size={17} strokeWidth={1.6} />
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder="Add a task" aria-label="Add a task" autoComplete="off" />
      {v.trim() && <kbd>↵</kbd>}
    </form>
  );
}
