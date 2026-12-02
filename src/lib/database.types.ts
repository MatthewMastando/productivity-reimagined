// Database types for supabase-js. Mirrors supabase/migrations.
// Regenerate with: npx supabase gen types typescript --project-id <id> > src/lib/database.types.ts

type Timestamp = string; // ISO 8601
type DateString = string; // YYYY-MM-DD

type Table<Row, Required extends keyof Row = never> = {
  Row: Row;
  Insert: Partial<Row> & Pick<Row, Required>;
  Update: Partial<Row>;
  Relationships: [];
};

export type TaskStatus = "open" | "done";
export type SourceKind = "google_calendar" | "notion" | "todoist";

export type Database = {
  public: {
    Tables: {
      folders: Table<
        {
          id: string;
          user_id: string;
          name: string;
          parent_id: string | null;
          sort_order: number;
          created_at: Timestamp;
          updated_at: Timestamp;
          deleted_at: Timestamp | null;
        },
        "name"
      >;
      notes: Table<{
        id: string;
        user_id: string;
        title: string;
        body_md: string;
        folder_id: string | null;
        is_daily: boolean;
        daily_date: DateString | null;
        created_at: Timestamp;
        updated_at: Timestamp;
        deleted_at: Timestamp | null;
      }>;
      tags: Table<{ id: string; user_id: string; name: string; created_at: Timestamp }, "name">;
      note_tags: Table<{ note_id: string; tag_id: string; user_id: string }, "note_id" | "tag_id">;
      links: Table<
        { from_note_id: string; to_note_id: string; user_id: string },
        "from_note_id" | "to_note_id"
      >;
      tasks: Table<
        {
          id: string;
          user_id: string;
          title: string;
          notes_md: string;
          status: TaskStatus;
          due_date: DateString | null;
          estimate_min: number | null;
          note_id: string | null;
          sort_order: number;
          completed_at: Timestamp | null;
          created_at: Timestamp;
          updated_at: Timestamp;
          deleted_at: Timestamp | null;
        },
        "title"
      >;
      sources: Table<
        {
          id: string;
          user_id: string;
          kind: SourceKind;
          credentials_ref: string | null;
          sync_token: string | null;
          settings: Record<string, unknown>;
          created_at: Timestamp;
          updated_at: Timestamp;
        },
        "kind"
      >;
      time_blocks: Table<
        {
          id: string;
          user_id: string;
          task_id: string;
          source_id: string | null;
          external_event_id: string | null;
          start_at: Timestamp;
          end_at: Timestamp;
          created_at: Timestamp;
        },
        "task_id" | "start_at" | "end_at"
      >;
      inbox_items: Table<
        {
          id: string;
          user_id: string;
          raw_text: string;
          captured_at: Timestamp;
          processed_at: Timestamp | null;
          processed_note_id: string | null;
          processed_task_id: string | null;
        },
        "raw_text"
      >;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: { task_status: TaskStatus; source_kind: SourceKind };
    CompositeTypes: Record<never, never>;
  };
};

export type Tables<T extends keyof Database["public"]["Tables"]> =
  Database["public"]["Tables"][T]["Row"];
