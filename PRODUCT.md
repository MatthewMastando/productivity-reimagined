# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

One person today: Matt, using it as his daily notebook, task list and calendar on a laptop during the working day, and on a phone for quick capture. Built so it can become a multi-user product later.

## Product Purpose

A notes-first personal productivity app. Thoughts are captured in seconds, land in an Inbox, and become notes or tasks. Tasks can be dragged onto the calendar to become time blocks in Google Calendar. Success for v1: Matt uses it for notes every day.

## Positioning

An agent-native notebook with a calendar attached. Calendar-plus-tasks tools have no real notes; notes tools have no calendar or tasks. Here every action in the UI will also be an MCP tool, so Claude can read and edit everything.

## Operating Context

- Quick capture syntax: `[]` at the start makes a task, `#tag` tags, `@today`, `@tomorrow`, `@fri`, `@2026-12-24` set a date.
- Notes are Markdown, organised by folders one level deep plus tags, with backlinks, full-text search and a daily note.
- Calendar events stay in Google Calendar and are read through a pluggable source adapter.
- Keyboard-first use on desktop; a phone home-screen web app for capture.

## Capabilities and Constraints

- Stack: Next.js (App Router, React) on Vercel Hobby, Supabase (Postgres, Google sign-in), all free tiers.
- All data access goes through the typed service layer in `src/services`. Components never touch the database.
- Deletes are soft so mistakes are recoverable.
- The MCP server is built after the app, in weeks 7 to 8, as thin wrappers over the service layer.
- Out of scope for v1: Notion and Todoist sources, auto-scheduling, sharing and teams, offline mobile app, AI built into the UI.
- Undecided: whether capture needs a native mobile app.

## Brand Commitments

- Extremely modern, clean and intuitive. Linear is the reference for how clean it should be.
- Err on the side of simplicity; do not overcomplicate.
- No product name is settled; the working name is "Productivity".

## Evidence on Hand

No logo, brand assets, customers or testimonials exist. Do not invent any.

## Product Principles

1. Capture must be faster than opening any other app.
2. Notes come first; tasks and calendar serve them.
3. Simple beats complete: fewer features, each one finished.
4. Anything the UI can do, an agent will be able to do.
5. Nothing is lost: deletes are recoverable.
