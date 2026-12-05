"use client";
import { useRef } from "react";
import { Extension, InputRule } from "@tiptap/core";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Placeholder } from "@tiptap/extensions";
import { Markdown } from "@tiptap/markdown";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";

/** Shows [[Note title]] as a link chip and opens the note on click. The text itself stays plain Markdown. */
const WikiLinks = Extension.create<{ onOpen: (title: string) => void }>({
  name: "wikiLinks",
  addOptions: () => ({ onOpen: () => {} }),
  addProseMirrorPlugins() {
    const open = (title: string) => this.options.onOpen(title);
    return [
      new Plugin({
        key: new PluginKey("wikiLinks"),
        props: {
          decorations(state) {
            const decos: Decoration[] = [];
            state.doc.descendants((node, pos, parent) => {
              if (!node.isText || !node.text || parent?.type.spec.code || node.marks.some((m) => m.type.spec.code)) return;
              for (const m of node.text.matchAll(/\[\[([^\[\]\n]{1,200})\]\]/g)) {
                const from = pos + (m.index ?? 0);
                const to = from + m[0].length;
                const attrs = { class: "wl", "data-wiki": m[1].trim() };
                // The brackets show only while the cursor is inside the link.
                if (state.selection.from <= to && state.selection.to >= from) decos.push(Decoration.inline(from, to, attrs));
                else
                  decos.push(
                    Decoration.inline(from, from + 2, { class: "wlb" }),
                    Decoration.inline(from + 2, to - 2, attrs),
                    Decoration.inline(to - 2, to, { class: "wlb" }),
                  );
              }
            });
            return DecorationSet.create(state.doc, decos);
          },
          handleClick(_view, _pos, event) {
            const el = (event.target as HTMLElement).closest?.("[data-wiki]");
            if (!el) return false;
            open(el.getAttribute("data-wiki") ?? "");
            return true;
          },
        },
      }),
    ];
  },
});

/** Typing "- [ ] " turns a bullet into a checklist item, the way Markdown writes it. */
const ChecklistShortcut = Extension.create({
  name: "checklistShortcut",
  addInputRules() {
    return [
      new InputRule({
        find: /^\[([ xX]?)\]\s$/,
        handler: ({ state, range, chain, match }) => {
          if (state.selection.$from.node(-1)?.type.name !== "listItem") return null;
          chain().deleteRange(range).toggleTaskList().updateAttributes("taskItem", { checked: /x/i.test(match[1] ?? "") }).run();
        },
      }),
    ];
  },
});

export function Editor({
  initial,
  placeholder,
  onChange,
  onOpenLink,
}: {
  initial: string;
  placeholder: string;
  onChange: (markdown: string) => void;
  onOpenLink: (title: string) => void;
}) {
  const cb = useRef({ onChange, onOpenLink });
  cb.current = { onChange, onOpenLink };
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({ link: { openOnClick: false } }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Placeholder.configure({ placeholder }),
      Markdown,
      ChecklistShortcut,
      WikiLinks.configure({ onOpen: (t) => cb.current.onOpenLink(t) }),
    ],
    content: initial,
    contentType: "markdown",
    onUpdate: ({ editor }) => cb.current.onChange(editor.getMarkdown()),
  });
  return <EditorContent editor={editor} className="body" />;
}
