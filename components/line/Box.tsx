import { useId, useState } from "react";
import { withTests, type Change } from "@/lib/line/checks";

type Props = { change: Change; locked: boolean; line?: number; onEdit: (change: Change) => void };

const rowsFor = (text: string, least: number) => Math.min(14, Math.max(least, text.split("\n").length));

/** The change itself, open for editing. */
export function Box({ change, locked, line, onEdit }: Props) {
  const ids = useId();
  // Blank and half-typed lines belong to the text box, not to the change.
  const [typed, setTyped] = useState({ text: "", tests: change.tests });
  const tests = typed.tests === change.tests && typed.text ? typed.text : change.tests.join("\n");
  const edit = (part: Partial<Change>) => onEdit({ ...change, ...part, fault: "edited" });
  const editTests = (text: string) => {
    const list = text.split("\n").map((t) => t.trim()).filter(Boolean);
    setTyped({ text, tests: list });
    edit(withTests(change, list));
  };
  return (
    <div className="line-box">
      <label htmlFor={`${ids}title`}>What it does</label>
      <input id={`${ids}title`} maxLength={80} autoComplete="off" disabled={locked} value={change.title} onChange={(e) => edit({ title: e.target.value })} />
      <label htmlFor={`${ids}code`}>Code</label>
      <div className="line-editor">
        {line && <div className="line-mark" style={{ "--line": line - 1 } as React.CSSProperties} aria-hidden="true" />}
        <textarea id={`${ids}code`} rows={rowsFor(change.code, 3)} wrap="off" spellCheck={false} autoCapitalize="off" autoComplete="off" disabled={locked} value={change.code} onChange={(e) => edit({ code: e.target.value })} />
      </div>
      <label htmlFor={`${ids}tests`}>Tests, one per line</label>
      <textarea id={`${ids}tests`} rows={rowsFor(tests, 2)} wrap="off" spellCheck={false} autoCapitalize="off" autoComplete="off" disabled={locked} value={tests} onChange={(e) => editTests(e.target.value)} />
      <p className="note">Edit anything. The parser, type checker, tests and phone-size screen check all run in this page. They cover a small slice of TypeScript: one function with const, if and return. The line itself is a model of how I work.</p>
    </div>
  );
}
