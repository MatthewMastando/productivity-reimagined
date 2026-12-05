---
name: Productivity
description: Notes, tasks and calendar in one quiet place.
colors:
  chrome: "#13100e"
  panel: "#1b1714"
  raise: "#241f1b"
  raise2: "#2e2822"
  line: "rgba(255,235,210,.075)"
  line2: "rgba(255,235,210,.15)"
  island: "rgba(38,32,27,.8)"
  fg: "#f4ece3"
  fg2: "#b8aa9b"
  fg3: "#9a8d7e"
  accent: "#eba05a"
  accent-ink: "#21140a"
  now: "#ff7a59"
  sky: "#8fb8d9"
  mint: "#a3c08f"
  rose: "#dd8f8f"
  amber: "#e9c46a"
  chrome-light: "#efe9e2"
  panel-light: "#fbf8f4"
  raise-light: "#f3ede6"
  raise2-light: "#e9e1d7"
  line-light: "rgba(70,45,20,.09)"
  line2-light: "rgba(70,45,20,.19)"
  island-light: "rgba(251,248,244,.86)"
  fg-light: "#241b14"
  fg2-light: "#665749"
  fg3-light: "#70645a"
  accent-light: "#a35218"
  accent-ink-light: "#fff8f0"
  now-light: "#c93f24"
  sky-light: "#3b78a8"
  mint-light: "#557f3f"
  rose-light: "#b25555"
  amber-light: "#8f6606"
typography:
  display:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "30px"
    fontWeight: 600
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "22px"
    fontWeight: 600
    letterSpacing: "-0.015em"
  title:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "16px"
    fontWeight: 600
    letterSpacing: "-0.012em"
  body:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "15px"
    fontWeight: 400
    lineHeight: 1.72
  ui:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "13.5px"
    fontWeight: 400
    lineHeight: 1.5
    fontFeature: "'tnum'"
  label:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "12px"
    fontWeight: 500
  micro:
    fontFamily: "Hanken Grotesk, ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif"
    fontSize: "11px"
    fontWeight: 400
  mono:
    fontFamily: "Geist Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "11px"
    fontWeight: 500
rounded:
  xs: "5.75px"
  sm: "6.9px"
  md: "8.05px"
  lg: "9.2px"
  xl: "11.5px"
  panel: "13.8px"
  card: "16.1px"
  island: "17.25px"
  full: "50%"
spacing:
  xs: "6px"
  sm: "8px"
  md: "12px"
  lg: "18px"
  xl: "28px"
  2xl: "52px"
components:
  button-primary:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "28px"
  button-secondary:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.fg2}"
    typography: "{typography.label}"
    rounded: "{rounded.lg}"
    padding: "0 10px"
    height: "28px"
  button-secondary-hover:
    backgroundColor: "{colors.raise2}"
    textColor: "{colors.fg}"
  pill:
    textColor: "{colors.fg2}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 9px"
    height: "26px"
  icon-button:
    textColor: "{colors.fg3}"
    rounded: "{rounded.md}"
    size: "28px"
  nav-item:
    textColor: "{colors.fg2}"
    typography: "{typography.ui}"
    rounded: "{rounded.md}"
    padding: "0 9px"
    height: "30px"
  nav-item-active:
    textColor: "{colors.fg}"
  chip:
    textColor: "{colors.fg2}"
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "0 8px"
    height: "22px"
  checkbox:
    rounded: "{rounded.sm}"
    size: "17px"
  checkbox-done:
    backgroundColor: "{colors.accent}"
    textColor: "{colors.accent-ink}"
  kbd:
    textColor: "{colors.fg3}"
    typography: "{typography.mono}"
    rounded: "{rounded.xs}"
    padding: "0 4px"
    height: "18px"
  now-card:
    rounded: "{rounded.card}"
    padding: "14px 16px 12px"
  capture-island:
    backgroundColor: "{colors.island}"
    textColor: "{colors.fg}"
    typography: "{typography.body}"
    rounded: "{rounded.island}"
    height: "46px"
    width: "540px"
  palette:
    backgroundColor: "{colors.raise}"
    textColor: "{colors.fg}"
    rounded: "{rounded.card}"
    width: "620px"
  time-block:
    typography: "{typography.label}"
    rounded: "{rounded.md}"
    padding: "3px 8px"
  toast:
    backgroundColor: "{colors.fg}"
    textColor: "{colors.panel}"
    rounded: "{rounded.xl}"
    padding: "7px 8px 7px 13px"
---

# Design System: Productivity

## Overview

**Creative North Star: "The Kiln"**

Productivity is a warm, quiet workspace. The window is dark fired clay: a near-black chrome holds the navigation, and one inset panel holds everything the person reads or writes. Ink is cream, never white. A single clay accent marks the one primary action, keyboard focus and time that has been planned. The world is dark by default. Light mode is the same world on warm paper with a deeper clay, switched by the system setting or by a saved choice.

The system is dense but calm. The base interface size is 13.5px, writing is 15px, and the largest type on any screen is a 30px title. Structure comes from tone steps and hairline warm borders, not from boxes and rules. Colour outside the clay accent always carries meaning: coral is the present moment, dusty blue is a calendar event, amber is a date, rose is overdue, sage is free time.

The app is keyboard-first, so key hints are part of the visual language. Small outlined key caps in Geist Mono sit inside buttons, the search field and the capture island, and they disappear on touch devices.

**Key Characteristics:**
- Two tones of structure: chrome for the frame, one inset panel for all content.
- One clay accent, used for the primary action, focus, links and planned time.
- One family, Hanken Grotesk, in three weights (400, 500, 600). Geist Mono for keys, timers and code.
- Every radius is a base step multiplied by 1.15.
- Tints are made by mixing a colour into the panel or the ink, not by adding new swatches.
- Motion is short and uses one easing curve. It stops entirely when reduced motion is requested.

## Colors

A warm, low-chroma brown scale from near-black to cream, with one clay accent and a small set of semantic hues that are always diluted into the surface.

### Primary
- **Clay** (`accent`, `accent-light`): the primary button, the checked checkbox, the caret, text selection, the focus ring, note links, planned-time chips and task blocks on the schedule, the drop target while dragging, and the focus progress line. Text on a clay fill uses `accent-ink`.

### Secondary
- **Coral** (`now`, `now-light`): the present moment only. It draws the now line and its time label on the hour grid, the now marker on the day ribbon, and the badge on today's date in the week header.

### Tertiary
- **Dusty Blue** (`sky`): calendar events on the schedule and ribbon.
- **Sage** (`mint`): the status dot on the now card when the person is free.
- **Amber** (`amber`): due-date chips and date tokens in captured text.
- **Rose** (`rose`): overdue chips.

### Neutral
- **Chrome** (`chrome`): the page background, the sidebar and the phone tab bar. Also the tint of the scrim behind the command palette.
- **Panel** (`panel`): the single content surface. Secondary buttons sit on it at the same tone.
- **Raise** (`raise`): selected rows, the command palette, hover previews, quotes and code blocks.
- **Raise 2** (`raise2`): hover on secondary buttons and the chip that follows the pointer during a drag.
- **Hairline** (`line`): dividers, the panel edge, card edges and hour lines.
- **Strong Hairline** (`line2`): control outlines, key caps, floating surfaces and scrollbar thumbs.
- **Ink** (`fg`): primary text. Inverted with `panel` for the toast.
- **Ink 2** (`fg2`): secondary text and resting navigation labels.
- **Ink 3** (`fg3`): metadata, placeholders, group labels, resting icons and unchecked checkbox outlines.

### Named Rules
**The One Clay Rule.** Clay is the only action colour. Each view has at most one filled clay button, and it is the next thing to do.

**The Coral Is Now Rule.** Coral never decorates and never signals state. If it is on screen it is pointing at the current time or today's date.

**The Diluted Hue Rule.** Semantic hues never appear as flat fills. A time block is 15% of its hue mixed into the panel, with a border at 30% of the hue and text mixed from the hue and the ink. Chips and tokens follow the same recipe at 10 to 13% for the fill and about 30% for the border.

**The Ink Wash Rule.** Hover and selected states on rows are a transparent wash of the ink (3.5 to 8%), so they work unchanged in both themes.

## Typography

**Display Font:** Hanken Grotesk (with ui-sans-serif, system-ui)
**Body Font:** Hanken Grotesk (with ui-sans-serif, system-ui)
**Label/Mono Font:** Geist Mono (with ui-monospace, SFMono-Regular, Menlo)

**Character:** One humanist grotesque does all the work, set tight at large sizes and relaxed in running text. The mono face is reserved for things that are literally keys, clocks or code. Tabular figures are on everywhere so times and counts line up.

### Hierarchy
- **Display** (600, 30px, 1.15, -0.025em): the page or note title, one per view. 25px below 820px.
- **Headline** (600, 22px, -0.015em): a first-level heading inside a note, and the product name on the sign-in page.
- **Title** (600, 16px, -0.012em): section headings such as "Today's tasks" and second-level headings inside a note.
- **Body** (400, 15px, 1.72): note text, task titles, captured text and the capture input. Paragraphs are capped at 66ch.
- **UI** (400 or 500, 13.5px, 1.5): the base size. Navigation, the top bar, list rows and menus. 500 for interactive labels.
- **Label** (500, 12px): buttons, pills, chips, tags, group labels, counts and metadata. Group labels are sentence case in Ink 3.
- **Micro** (400, 11px): hour labels on the grid and ribbon, and phone tab labels.
- **Mono** (500, 11px): key caps. The focus timer uses the same face at 13.5px, and inline code at 13.5px.

### Named Rules
**The Three Weights Rule.** 400 for reading, 500 for anything that can be pressed or scanned, 600 for titles and headings. Nothing heavier.

**The Mono Means Literal Rule.** Geist Mono appears only on key caps, running timers, capture syntax and code.

## Layout

The desktop frame is a two-column grid: a 236px sidebar on the chrome and the panel. The panel is inset 8px from the window edge and is itself split into the main column and a 318px schedule rail (264px when the rail shows only the unscheduled list). The main column has a 46px top bar and a scrolling view.

Reading surfaces (a note, the Inbox, Tasks) are a single centred column 716px wide with 28px side padding, 52px above the title and 150px of clearance at the bottom so content clears the capture island. Notes use a 292px list beside the document. The week view is a seven-column hour grid with a 58px time gutter and a minimum width of 760px. The hour grid runs from 7 AM to 9 PM at 50px per hour.

Density is tight and consistent: rows are 30 to 36px in navigation and menus, 34px for tasks and 44px for list rows. Gaps are 6 to 12px inside a component, 18px between sidebar groups and 26 to 30px between sections.

Responsive behaviour:
- At 1080px and below, the schedule rail leaves the grid and becomes a drawer that slides over the panel from the right (up to 318px or 88vw), opened from the top bar.
- At 820px and below, the sidebar is replaced by a five-item tab bar on the chrome, the panel goes edge to edge with no radius, the notes list and document show one at a time, page padding drops to 28px top and 18px sides, and task rows grow to 38px and wrap to two lines.
- Focus mode collapses the sidebar and rail to zero width so only the note remains.
- Key hints are hidden on devices without hover.

## Elevation & Depth

Depth is tonal first. The chrome sits lowest, the panel one step above it, and raised surfaces one or two steps above that. Hairlines separate regions inside the panel. Shadows are reserved for things that float over the panel.

The panel carries one soft clay glow at its top edge: a radial wash of the accent at 8% that fades out within 380px. In focus mode it widens and rises to 17%. This is the only gradient in the system.

The capture island is the only translucent surface. It uses the `island` colour with an 18px backdrop blur so writing scrolls visibly beneath it.

### Shadow Vocabulary
- **Float** (dark `0 24px 60px -20px rgba(0,0,0,.7), 0 2px 6px rgba(0,0,0,.3)`; light `0 24px 60px -24px rgba(70,45,20,.32), 0 2px 6px rgba(70,45,20,.07)`): the capture island, command palette, hover preview, toast, drag chip and the rail when it is a drawer.
- **Panel seat** (`0 1px 0 rgba(255,255,255,.02) inset, 0 8px 30px -12px rgba(0,0,0,.25)`): the panel only.
- **Focus halo** (`0 0 0 4px` of the accent at 16%, with the border at 65% accent): the capture island while it has focus.
- **Block lift** (`0 6px 16px -8px` of the block's own hue at 60%): a draggable task block on hover.

### Named Rules
**The Floating Only Rule.** A surface gets the float shadow only if it sits above the panel and can be dismissed or moved. Cards and rows inside the panel are flat.

**The One Glow Rule.** The clay glow belongs to the top of the panel and responds to focus mode. It is not repeated on cards, buttons or other regions.

## Shapes

Corners are soft and consistent. Every radius is a whole-pixel base step multiplied by 1.15, so the family stays in proportion: key caps, tokens and note links (5.75px), checkboxes and tags (6.9px), navigation items, chips, pills and time blocks (8.05px), buttons and rows (9.2px), list rows and the toast (11.5px), the panel (13.8px), the now card and palette (16.1px) and the capture island (17.25px). Circles are used only for status dots and the now marker.

Borders are 1px hairlines in warm translucent ink. The exceptions are the unchecked checkbox (1.5px in Ink 3), the now line (1.5px coral) and the drop target (1.5px dashed clay). Icons are outline icons at 13 to 17px with a 1.6 stroke (1.8 for plus and back).

The product mark is a rounded ink square holding a smaller rounded clay square. It appears in the sidebar at 20px and on the sign-in page at 40px.

## Components

Controls are small, flat and quiet. They gain a wash on hover and never move, except the checkbox, which presses in slightly.

### Buttons
- **Shape:** softly rounded (9.2px), 28px tall, 12px medium label, 10px side padding, 7px gap to an optional key cap.
- **Primary:** clay fill with `accent-ink` text and no border. Hover mixes 12% ink into the clay. Its key cap inherits the text colour at 70% opacity.
- **Secondary:** panel fill, strong hairline border, Ink 2 text. Hover moves to Raise 2 with Ink text.
- **Pill:** a borderless 26px text button for the top bar. Hover is a 7% ink wash.
- **Icon button:** a 28px square with an Ink 3 icon. Hover is a 7% ink wash and Ink.
- **Focus:** a 2px outline of the accent at 70%, offset 1px, on every focusable control.
- **Disabled:** 60% opacity.

### Chips
- **Style:** 22px tall, 12px text, hairline border, 8px side padding, optional 5px-gap icon.
- **Variants:** planned time (clay text, 10% clay fill, 30% clay border), due (amber text and border), overdue (rose text and border), past plan (Ink 3, no fill).
- **Tags:** borderless, a 6% ink wash, Ink 2 text.
- **Capture tokens:** inline highlights in captured text. Tags in clay and dates in amber at 13% fill. The task marker is Ink 3 in mono.

### Cards / Containers
- **Now card:** the only card. 16.1px corners, a hairline border, Raise at 70% over the panel, padding 14px 16px 12px. The first row holds a status dot (sage when free, clay when busy), a 15px semibold status, the next item and the primary button. Below it sits the day ribbon.
- **Day ribbon:** an 8px track in a 6% ink wash from 8 AM to 8 PM. Segments take their hue mixed 70% into the panel. A 2px by 18px coral marker shows now. Four 11px labels sit beneath.
- **List rows:** flat, with an ink wash on hover. A selected Inbox row takes Raise and a strong hairline border and reveals its actions as an overlay at the right of the row, so the row never changes height while moving through the list.
- **Shadow Strategy:** none inside the panel. See Elevation & Depth.

### Inputs / Fields
- **Style:** inputs are borderless and transparent, and take their frame from the surface that holds them. The caret is clay. Placeholders are Ink 3.
- **Capture island:** 540px wide and 46px tall, centred 18px above the bottom of the main column. On focus it widens to 620px, takes the focus halo, and opens a hint row that shows the parsed chips and key hints.
- **Checkbox:** 17px, 1.5px Ink 3 outline. Hover turns the outline clay. Done fills with clay and draws the check in `accent-ink` over 220ms. The task title turns Ink 3 with a strikethrough.
- **Search field (sidebar):** a 32px button styled as a field, hairline border, 60% panel fill, that opens the command palette.

### Navigation
- **Sidebar items:** 30px rows, 13.5px medium, Ink 2 with Ink 3 icons. Hover is a 5% ink wash, active is 8% with Ink text and icon. Counts sit right in 12px Ink 3. A count bumps and flashes clay when something lands in it.
- **Top bar:** 46px with a bottom hairline. A medium title followed by a regular Ink 3 detail, then pills and icon buttons on the right.
- **Phone:** five stacked icon and label tabs, 46px tall, 11px labels, on the chrome.

### Schedule
- **Hour grid:** hairline hour lines with 11px right-aligned labels in a 58px gutter.
- **Time block:** 8.05px corners, 12px text, built by the Diluted Hue Rule from its own hue. Task blocks are clay and draggable. Event blocks are dusty blue. Overlapping blocks share the width in columns with a 2px gap. In the week view a block that shares its column shows its title only. Done blocks are struck through. Past blocks recede.
- **Now line:** 1.5px coral with an 8px dot and a semibold 11px time label.
- **Drop target:** a dashed clay outline with a 12% clay fill and the target time in clay.

### Command Palette
A 620px Raise surface with 16.1px corners and the float shadow, over a blurred chrome scrim. A 52px, 16px input, grouped 36px results with 12px group labels, and a footer of key hints. The active result uses the 8% ink wash.

### Key Caps
18px tall, 11px Geist Mono medium, Ink 3, strong hairline border, 5.75px corners. They label every shortcut where it applies and are hidden on touch.

### Toast
An inverted chip (Ink fill, Panel text, 11.5px corners) that rises 8px above the island with an inline undo action.

### Motion
One curve, `cubic-bezier(.2,.8,.2,1)`. 120 to 150ms for hover and press, 200 to 280ms for entering, leaving and the island, 500ms for the sidebar and rail collapsing. All animation and transition is removed under reduced motion.

## Do's and Don'ts

### Do:
- **Do** put all content inside the panel and keep the chrome for navigation only.
- **Do** use the clay accent for the single next action in a view, and the secondary button for everything else.
- **Do** build new tints by mixing an existing token into `panel` or `fg` with `color-mix`, following the Diluted Hue and Ink Wash rules.
- **Do** multiply every radius by the 1.15 scale and pick from the existing steps.
- **Do** show a key cap beside any action that has a shortcut, and hide it where there is no hover.
- **Do** keep group labels in sentence case at 12px medium in Ink 3.
- **Do** define every colour for both themes. Dark is the default and light must pass the same contrast.
- **Do** keep Ink 3 for text at 11px and above on `panel`, `chrome` or `raise` only, where it holds at least 4.7:1 in both themes.

### Don't:
- **Don't** introduce a second action colour or a second filled clay button in the same view.
- **Don't** use coral for errors, alerts, badges or emphasis. It means now.
- **Don't** use sky, mint, rose or amber as flat fills or as decoration without meaning.
- **Don't** add shadows to cards, rows or buttons inside the panel.
- **Don't** repeat the clay glow or add other gradients.
- **Don't** add a second translucent surface. The capture island is the only one.
- **Don't** use font weights above 600, or a second sans family.
- **Don't** use Geist Mono for labels, headings or body text.
- **Don't** use pure black, pure white or cool greys. Every neutral is warm.
