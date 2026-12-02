-- Fixes from Supabase advisors.

-- Pin search_path on the trigger function.
alter function public.touch_updated_at() set search_path = '';

-- Evaluate auth.uid() once per query, not per row.
do $$
declare t text;
begin
  foreach t in array array[
    'folders','notes','tags','note_tags','links','tasks','sources','time_blocks','inbox_items'
  ] loop
    execute format('drop policy "own rows" on public.%I', t);
    execute format(
      'create policy "own rows" on public.%I for all to authenticated
         using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()))', t);
  end loop;
end $$;

-- Index foreign keys the app joins or filters on.
create index notes_folder_idx      on public.notes (folder_id);
create index tasks_note_idx        on public.tasks (note_id);
create index links_to_note_idx     on public.links (to_note_id);
create index note_tags_tag_idx     on public.note_tags (tag_id);
create index time_blocks_task_idx  on public.time_blocks (task_id);
