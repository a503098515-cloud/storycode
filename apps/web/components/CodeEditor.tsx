"use client";

// A CodeMirror 6 editor for JavaScript and Python. Controlled-ish: `value`
// seeds the editor and replaces its text when it changes from outside; edits
// flow out through `onChange`. Tab is deliberately not bound, so the editor
// is never a keyboard trap.
import { useEffect, useRef } from "react";
import { EditorView, basicSetup } from "codemirror";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { HighlightStyle, syntaxHighlighting } from "@codemirror/language";
import { Compartment } from "@codemirror/state";
import { tags } from "@lezer/highlight";
import type { ChallengeLanguage } from "@project/domain/challenge";

interface CodeEditorProps {
  value: string;
  onChange: (value: string) => void;
  language: ChallengeLanguage;
  disabled?: boolean;
  /** id of the visible label element */
  labelledBy: string;
}

export function CodeEditor({
  value,
  onChange,
  language,
  disabled = false,
  labelledBy,
}: CodeEditorProps) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<EditorView | null>(null);
  const editable = useRef(new Compartment());
  const languageMode = useRef(new Compartment());
  const appearance = useRef(new Compartment());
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
        syntaxHighlighting(codeHighlight),
        appearance.current.of(editorTheme()),
        languageMode.current.of(languageExtension(language)),
        editable.current.of(EditorView.editable.of(!disabled)),
        EditorView.contentAttributes.of({ "aria-labelledby": labelledBy }),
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
    view.current?.dispatch({
      effects: languageMode.current.reconfigure(languageExtension(language)),
    });
  }, [language]);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      view.current?.dispatch({
        effects: appearance.current.reconfigure(editorTheme()),
      });
    });
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    return () => observer.disconnect();
  }, []);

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

const codeHighlight = HighlightStyle.define([
  { tag: [tags.keyword, tags.operatorKeyword], color: "var(--color-indigo-700)", fontWeight: "600" },
  { tag: [tags.atom, tags.bool, tags.null, tags.number, tags.literal], color: "var(--color-amber-700)" },
  { tag: [tags.string, tags.docString], color: "var(--color-green-700)" },
  { tag: tags.comment, color: "var(--color-neutral-500)", fontStyle: "italic" },
  { tag: tags.function(tags.variableName), color: "var(--color-indigo-600)" },
  { tag: [tags.definition(tags.variableName), tags.typeName, tags.className], color: "var(--color-indigo-700)" },
  { tag: [tags.propertyName, tags.variableName, tags.name], color: "var(--color-neutral-900)" },
  { tag: [tags.operator, tags.punctuation], color: "var(--color-neutral-700)" },
  { tag: tags.invalid, color: "var(--color-red-700)", textDecoration: "underline wavy" },
]);

function editorTheme() {
  return EditorView.theme(
    {
      "&": {
        fontSize: "0.8125rem",
        color: "var(--color-neutral-900)",
        backgroundColor: "var(--color-white)",
      },
      "&.cm-focused": { outline: "none" },
      ".cm-scroller": {
        minHeight: "9rem",
        maxHeight: "24rem",
        lineHeight: "var(--app-line-height)",
        fontFamily: "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
      },
      ".cm-gutters": {
        color: "var(--color-neutral-500)",
        backgroundColor: "var(--color-neutral-100)",
        border: "none",
      },
      ".cm-activeLine, .cm-activeLineGutter": {
        backgroundColor: "var(--color-neutral-200)",
      },
      ".cm-cursor, .cm-dropCursor": {
        borderLeftColor: "var(--color-neutral-900)",
      },
      ".cm-selectionBackground": {
        backgroundColor: "var(--color-indigo-200)",
      },
      "&.cm-focused .cm-selectionBackground": {
        backgroundColor: "var(--color-indigo-300)",
      },
    },
    { dark: document.documentElement.dataset.theme === "dark" },
  );
}

function languageExtension(language: ChallengeLanguage) {
  return language === "python" ? python() : javascript();
}
