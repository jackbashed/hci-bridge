import { useState, type FormEvent } from "react";
import { workspaceRequest } from "../workspace";
import { topics, type Paper } from "./research";
import { Dialog } from "./ui";

export function SubmitResearch({ close, published }: { close: () => void; published: (paper: Paper) => void }) {
  const [id] = useState(() => crypto.randomUUID());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setError("");
    setBusy(true);
    try {
      const response = await workspaceRequest({
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...fields, op: "paper", id }),
      });
      const result = await response.json();
      if (!response.ok) {
        setError(result.error || "Your paper could not be published. Try again.");
        return;
      }
      published(result.paper);
    } catch {
      setError("Couldn’t confirm publication. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return <Dialog title="Submit research" close={() => { if (!busy) close(); }}>
    <h2>Submit research</h2>
    <p>Your paper and summary will appear in the public research library.</p>
    <form onSubmit={submit}>
      <label className="formlabel">Paper title<input name="title" required maxLength={500} /></label>
      <label className="formlabel">Authors<input name="authors" required maxLength={600} /></label>
      <label className="formlabel">Journal, conference, or repository<input name="citation" required maxLength={250} /></label>
      <label className="formlabel">Publication date<input type="date" name="date" required /></label>
      <label className="formlabel">Paper link or DOI<input name="url" required maxLength={2048}
        placeholder="https://… or 10.…" autoCapitalize="none" spellCheck={false}
        onInput={event => event.currentTarget.setCustomValidity("")}
        onBlur={event => {
          const input = event.currentTarget;
          const value = input.value.trim();
          const valid = /^(?:doi:\s*)?10\.\d{4,9}\/\S+$/i.test(value) || /^https?:\/\/\S+$/i.test(value);
          input.setCustomValidity(value && !valid ? "Enter a paper link beginning with https:// or http://, or a DOI." : "");
        }} /></label>
      <label className="formlabel">Topic<select name="topic" required defaultValue=""><option value="" disabled>Select a topic</option>{topics.map(topic => <option key={topic}>{topic}</option>)}</select></label>
      <label className="formlabel">Population studied (optional)<input name="population" maxLength={120} /></label>
      <label className="formlabel">Summary<textarea name="summary" required maxLength={3000} rows={4} /></label>
      {error && <p role="alert" className="error">{error}</p>}
      <div className="form-actions"><button type="submit" className="primary" disabled={busy}>{busy ? "Publishing…" : "Publish paper"}</button></div>
    </form>
  </Dialog>;
}
