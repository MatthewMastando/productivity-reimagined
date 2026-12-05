import { type Db, unwrap, nowIso, ServiceError } from "./db";
import type { Folder, Note } from "./types";
import { extractWikiLinks } from "./wiki-links";

export type NoteSummary = Pick<Note, "id" | "title" | "folder_id" | "is_daily" | "daily_date" | "updated_at">;
const SUMMARY = "id, title, folder_id, is_daily, daily_date, updated_at";

export type CreateNoteInput = { title?: string; bodyMd?: string; folderId?: string | null; tags?: string[] };
export type UpdateNoteInput = { title?: string; bodyMd?: string; folderId?: string | null };

export function notesService(db: Db) {
  const svc = {
    async list(opts: { folderId?: string | null; limit?: number } = {}): Promise<NoteSummary[]> {
      let q = db.from("notes").select(SUMMARY).is("deleted_at", null);
      if (opts.folderId !== undefined)
        q = opts.folderId === null ? q.is("folder_id", null) : q.eq("folder_id", opts.folderId);
      return unwrap(await q.order("updated_at", { ascending: false }).limit(opts.limit ?? 100));
    },

    /** Search: title matches first (as you type), then full-text matches in the body. */
    async search(query: string, limit = 20): Promise<NoteSummary[]> {
      const q = query.trim();
      if (!q) return svc.list({ limit });
      const pattern = `%${q.replace(/[\\%_]/g, "\\$&")}%`;
      const [byTitle, byText] = await Promise.all([
        db.from("notes").select(SUMMARY).is("deleted_at", null).ilike("title", pattern).order("updated_at", { ascending: false }).limit(limit),
        db.from("notes").select(SUMMARY).is("deleted_at", null).textSearch("search_vector", q, { type: "websearch", config: "english" }).limit(limit),
      ]);
      const seen = new Set<string>();
      return [...unwrap(byTitle), ...unwrap(byText)].filter((n) => !seen.has(n.id) && seen.add(n.id)).slice(0, limit);
    },

    /** Exact title match, case-insensitive. Used to resolve [[Title]] links. */
    async findByTitle(title: string): Promise<NoteSummary | null> {
      const pattern = title.trim().replace(/[\\%_]/g, "\\$&");
      if (!pattern) return null;
      const rows = unwrap(
        await db.from("notes").select(SUMMARY).is("deleted_at", null).ilike("title", pattern).order("updated_at", { ascending: false }).limit(1),
      );
      return rows[0] ?? null;
    },

    async get(id: string): Promise<Note> {
      return unwrap(await db.from("notes").select("*").eq("id", id).is("deleted_at", null).single());
    },

    async create(input: CreateNoteInput = {}): Promise<Note> {
      const note = unwrap(
        await db
          .from("notes")
          .insert({ title: input.title ?? "", body_md: input.bodyMd ?? "", folder_id: input.folderId ?? null })
          .select("*")
          .single(),
      );
      if (input.tags?.length) await svc.setTags(note.id, input.tags);
      return note;
    },

    async update(id: string, patch: UpdateNoteInput): Promise<Note> {
      const note = unwrap(
        await db
          .from("notes")
          .update({
            ...(patch.title !== undefined && { title: patch.title }),
            ...(patch.bodyMd !== undefined && { body_md: patch.bodyMd }),
            ...(patch.folderId !== undefined && { folder_id: patch.folderId }),
          })
          .eq("id", id)
          .select("*")
          .single(),
      );
      if (patch.bodyMd !== undefined) await svc.syncLinks(id, patch.bodyMd);
      return note;
    },

    /** Rebuild this note's outgoing links from the [[Title]] references in its body. */
    async syncLinks(noteId: string, bodyMd: string): Promise<void> {
      const titles = extractWikiLinks(bodyMd);
      unwrap(await db.from("links").delete().eq("from_note_id", noteId).select("from_note_id"));
      if (!titles.length) return;
      const candidates = unwrap(await db.from("notes").select("id, title").is("deleted_at", null).limit(2000));
      const wanted = new Set(titles.map((t) => t.toLowerCase()));
      const targets = candidates.filter((n) => n.id !== noteId && wanted.has(n.title.trim().toLowerCase()));
      if (!targets.length) return;
      unwrap(
        await db.from("links").insert(targets.map((t) => ({ from_note_id: noteId, to_note_id: t.id }))).select("to_note_id"),
      );
    },

    /** Soft delete. */
    async trash(id: string): Promise<void> {
      unwrap(await db.from("notes").update({ deleted_at: nowIso() }).eq("id", id).select("id").single());
    },

    async restore(id: string): Promise<void> {
      unwrap(await db.from("notes").update({ deleted_at: null }).eq("id", id).select("id").single());
    },

    /** Get the daily note for a date (YYYY-MM-DD), creating it if missing. */
    async getDailyNote(date: string): Promise<Note> {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ServiceError("Date must be YYYY-MM-DD", "invalid");
      const existing = unwrap(
        await db.from("notes").select("*").eq("is_daily", true).eq("daily_date", date).is("deleted_at", null).limit(1),
      );
      if (existing[0]) return existing[0];
      const created = await db.from("notes").insert({ title: date, is_daily: true, daily_date: date }).select("*").single();
      if (!created.error) return created.data;
      // Two requests can race to create the same day; the unique index lets one win, so read it back.
      const again = unwrap(
        await db.from("notes").select("*").eq("is_daily", true).eq("daily_date", date).is("deleted_at", null).limit(1),
      );
      if (again[0]) return again[0];
      return unwrap(created);
    },

    /** Replace a note's tags with the given names (created as needed). */
    async setTags(noteId: string, names: string[]): Promise<void> {
      const clean = [...new Set(names.map((n) => n.trim().toLowerCase()).filter(Boolean))];
      unwrap(await db.from("note_tags").delete().eq("note_id", noteId).select("note_id"));
      if (!clean.length) return;
      const tags = unwrap(
        await db.from("tags").upsert(clean.map((name) => ({ name })), { onConflict: "user_id,name" }).select("id"),
      );
      unwrap(await db.from("note_tags").insert(tags.map((t) => ({ note_id: noteId, tag_id: t.id }))).select("note_id"));
    },

    async getTags(noteId: string): Promise<string[]> {
      const rows = unwrap(await db.from("note_tags").select("tag_id").eq("note_id", noteId));
      if (!rows.length) return [];
      const tags = unwrap(await db.from("tags").select("name").in("id", rows.map((r) => r.tag_id)).order("name"));
      return tags.map((t) => t.name);
    },

    /** Every tag with the ids of the notes that carry it. */
    async listTags(): Promise<{ name: string; noteIds: string[] }[]> {
      const [tags, links] = await Promise.all([
        db.from("tags").select("id, name").order("name"),
        db.from("note_tags").select("note_id, tag_id"),
      ]);
      const byTag = new Map<string, string[]>();
      for (const l of unwrap(links)) byTag.set(l.tag_id, [...(byTag.get(l.tag_id) ?? []), l.note_id]);
      return unwrap(tags)
        .map((t) => ({ name: t.name, noteIds: byTag.get(t.id) ?? [] }))
        .filter((t) => t.noteIds.length > 0);
    },

    async listBacklinks(noteId: string): Promise<NoteSummary[]> {
      const rows = unwrap(await db.from("links").select("from_note_id").eq("to_note_id", noteId));
      if (!rows.length) return [];
      return unwrap(
        await db.from("notes").select(SUMMARY).in("id", rows.map((r) => r.from_note_id)).is("deleted_at", null),
      );
    },

    folders: {
      async list(): Promise<Folder[]> {
        return unwrap(await db.from("folders").select("*").is("deleted_at", null).order("sort_order"));
      },
      async create(name: string): Promise<Folder> {
        if (!name.trim()) throw new ServiceError("Folder name is required", "invalid");
        return unwrap(await db.from("folders").insert({ name: name.trim() }).select("*").single());
      },
      async rename(id: string, name: string): Promise<Folder> {
        return unwrap(await db.from("folders").update({ name: name.trim() }).eq("id", id).select("*").single());
      },
      /** Soft delete. Notes in the folder move back to "All notes". */
      async trash(id: string): Promise<void> {
        unwrap(await db.from("notes").update({ folder_id: null }).eq("folder_id", id).select("id"));
        unwrap(await db.from("folders").update({ deleted_at: nowIso() }).eq("id", id).select("id").single());
      },
    },
  };
  return svc;
}

export type NotesService = ReturnType<typeof notesService>;
