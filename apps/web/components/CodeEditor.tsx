"use client";

// A CodeMirror 6 editor for the player's chosen language. Controlled-ish:
// `value` seeds the editor and replaces its text when it changes from
// outside; edits flow out through `onChange`. Tab indents (Python needs it);
// Escape then Tab leaves the editor, so it is never a keyboard trap. The
// form shows that hint next to the editor.
import { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { keymap } from "@codemirror/view";
import { indentWithTab } from "@codemirror/commands";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { Compartment } from "@codemirror/state";
import type { Language } from "@project/domain/challenge";

const LANGUAGE_SUPPORT: Record<Language, () => ReturnType<typeof javascript>> = {
  javascript: () => javascript(),
  python: () => python(),
};

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  language: Language;
  /** id of the visible label element */
  labelledBy: string;
  /** id of the keyboard hint */
  describedBy?: string;
}

const theme = EditorView.theme({
  "&": { fontSize: "13px", backgroundColor: "#fffaf0" },
  "&.cm-focused": { outline: "none" },
  ".cm-scroller": {
    minHeight: "9rem",
    maxHeight: "24rem",
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
  },
});

export function CodeEditor({ value, onChange, disabled = false, language, labelledBy, describedBy }: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const editable = useRef(new Compartment());
  const languageSupport = useRef(new Compartment());
  const onChangeRef = useRef(onChange);

  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  // Create the editor once per mount; later prop changes are dispatched below.
  useEffect(() => {
    if (!host.current) return;
    const editor = new EditorView({
      doc: value,
      parent: host.current,
      extensions: [
        basicSetup,
        keymap.of([indentWithTab]),
        languageSupport.current.of(LANGUAGE_SUPPORT[language]()),
        theme,
        editable.current.of(EditorView.editable.of(!disabled)),
        EditorView.contentAttributes.of({
          "aria-labelledby": labelledBy,
          ...(describedBy ? { "aria-describedby": describedBy } : {}),
        }),
        EditorView.updateListener.of((update) => {
          if (update.docChanged) onChangeRef.current(update.state.doc.toString());
        }),
      ],
    });
    view.current = editor;
    return () => {
      editor.destroy();
      view.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- mount-only; see effects below
  }, []);

  useEffect(() => {
    view.current?.dispatch({ effects: editable.current.reconfigure(EditorView.editable.of(!disabled)) });
  }, [disabled]);

  useEffect(() => {
    view.current?.dispatch({ effects: languageSupport.current.reconfigure(LANGUAGE_SUPPORT[language]()) });
  }, [language]);

  useEffect(() => {
    const editor = view.current;
    if (!editor) return;
    const current = editor.state.doc.toString();
    if (current !== value) editor.dispatch({ changes: { from: 0, to: current.length, insert: value } });
  }, [value]);

  return (
    <div
      ref={host}
      className={`overflow-hidden rounded-lg border border-neutral-300 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-200 ${
        disabled ? "opacity-60" : ""
      }`}
    />
  );
}
