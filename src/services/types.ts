import type { Tables, TaskStatus, SourceKind } from "@/lib/database.types";

export type { TaskStatus, SourceKind };
export type Note = Tables<"notes">;
export type Folder = Tables<"folders">;
export type Tag = Tables<"tags">;
export type Task = Tables<"tasks">;
export type TimeBlock = Tables<"time_blocks">;
export type InboxItem = Tables<"inbox_items">;
export type Source = Tables<"sources">;

/** A calendar event from any source, normalized. */
export type CalendarEvent = {
  id: string;
  sourceId: string;
  title: string;
  start: string; // ISO
  end: string; // ISO
  allDay: boolean;
  /** Set when the event is a time block for one of our tasks. */
  taskId?: string;
  url?: string;
};

export type DateRange = { start: string; end: string };
