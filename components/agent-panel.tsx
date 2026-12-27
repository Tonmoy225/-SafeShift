"use client";
import { useState } from "react";
import type { RunResult } from "@/lib/ai/agent";

export default function AgentPanel({ name }: { name: "hazard-draft" | "brief" }) {
  const draft = name === "hazard-draft";
  const [result, setResult] = useState<RunResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function generate(form: FormData) {
    setBusy(true); setError(""); setResult(null);
    try {
      const res = await fetch("/api/agents/" + name, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(Object.fromEntries(form)) });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setResult(body);
    } catch (e) { setError(e instanceof Error ? e.message : "Try again"); }
    finally { setBusy(false); }
  }
  function useDraft() {
    const field = document.querySelector<HTMLTextAreaElement>("textarea[name=description]");
    if (field && result) { field.value = result.output.summary; field.focus(); }
  }

  return (
    <section className="card assistant">
      <h2>{draft ? "Hazard report draft assistant" : "Corrective action and inspection brief"}</h2>
      <form action={generate}>
        {draft && (<>
          <label>Observation (no names or personal details)<textarea name="observation" required maxLength={500} rows={3} /></label>
          <label>Location (optional)<input name="location" maxLength={120} /></label>
          <label>Time observed (optional)<input name="time" maxLength={40} /></label>
        </>)}
        <button disabled={busy}>{busy ? "Working…" : draft ? "Draft report" : "Generate brief"}</button>
      </form>
      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {result && (<>
          <p><span className={"badge " + (result.mode === "live" ? "ok" : "warn")}>{result.mode === "live" ? "Live AI: " + result.provider + " / " + result.model : "Fallback (no AI used)"}</span> {new Date(result.generatedAt).toLocaleString()}</p>
          {result.evidence.length === 0 ? <p>No matching records.</p> : <p>{result.output.summary}</p>}
          <ul>{result.output.suggestions.map((s, i) => <li key={i}>{s.text} <small>[{s.evidenceIds.join(", ")}]</small></li>)}</ul>
          {result.evidence.length > 0 && <details><summary>Source evidence</summary><ul>{result.evidence.map((e) => <li key={e.id}><strong>{e.id}</strong> {e.text}</li>)}</ul></details>}
          {draft && <button type="button" className="secondary" onClick={useDraft}>Copy into report form</button>}
        </>)}
      </div>
    </section>
  );
}
