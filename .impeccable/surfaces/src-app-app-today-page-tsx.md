---
version: 1
slug: "src-app-app-today-page-tsx"
primary_target: "src/app/(app)/today/page.tsx"
related_targets: ["src/components/shell.tsx","src/app/globals.css","src/components/note-view.tsx"]
---

# App workspace (Today, Inbox, Notes, Tasks, Calendar)

Scope: the signed-in app shell and its five sections. Mode: Operate. One user (Matt), keyboard-first on a laptop through the working day, phone for quick capture. Job: capture a thought in seconds, write notes, turn tasks into time on the day. Constraints: Linear-level clean, simple over complete, React, all data through `src/services`. Memorable moment: a thought typed in the capture island is parsed live into chips and flies into the Inbox.

Unresolved: Google Calendar events are not connected yet (week 4 to 5); the schedule shows planned tasks only.

## Direction contract

THESIS: The day is one surface: the note you are writing, the schedule beside it, and a capture island that is always one key away. It refuses the category default of three fixed panes with a toolbar, and of a separate "new item" form.

OWN-WORLD: Kiln. Warm near-black chrome (#13100e) with one inset panel (#1b1714) holding all content; cream ink (#f4ece3); a single clay accent (#eba05a) for the primary action, focus and planned time; sage and dusty blue reserved for calendar colours; a hot coral (#ff7a59) only for "now". Hanken Grotesk throughout, Geist Mono for keys and timers. Soft radii (about 1.15x), hairline warm borders, no decoration. Light mode is the same world on warm paper (#fbf8f4) with a deeper clay (#a35218; deepened from the first pick, #b8611f, so clay text and the primary button pass contrast on paper).

STORY: Matt sees where the day stands, writes in the daily note, and plans by dragging a task onto a time. He captures with C from anywhere, sorts the Inbox with single keys, and starts a focus session with F.

FIRST VIEWPORT: Left, a 236px quiet sidebar on the chrome. Centre, the inset panel: a 46px bar, then the daily note at a 716px measure with a 30px date title, the now card (status, next item, Start focus as the one clay button, the day as a ribbon), the editor and today's tasks. Right, a 318px schedule rail with the hour grid and unscheduled tasks. The capture island floats bottom-centre of the panel.

FORM: Operate, code-led, built from the clickable prototype Matt approved. seed: none (pinned) "Okay I like this" (the clickable prototype, pinning the first surface) and "I like Kin" (the Kiln look, chosen from eight switchable looks in the approved prototype).

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
