"use client";
import { useEffect, useState } from "react";
import { decodeScope, fingerprint, type Scope } from "@/lib/scope";

export default function Approve() {
  const [scope, setScope] = useState<Scope | null | undefined>(undefined);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [reply, setReply] = useState("");

  useEffect(() => {
    const load = () => {
      const s = decodeScope(location.hash.slice(1));
      setScope(s); setReply("");
      if (s) fingerprint(s).then(setCode);
    };
    load();
    addEventListener("hashchange", load);
    return () => removeEventListener("hashchange", load);
  }, []);

  if (scope === undefined) return <main className="start">Loading…</main>;
  if (!scope) return <main className="start"><h1>This link is incomplete.</h1><p>Ask the sender to copy the sign-off link again.</p></main>;

  return (
    <main className="start">
      <h1>{scope.title}</h1>
      <p className="lead">Scope for {scope.client}. Reference {code}.</p>
      <h3>Included</h3>
      <ul>{scope.agreed.map((a, i) => <li key={i}>{a}</li>)}</ul>
      {scope.open.length > 0 && <><h3>Not decided yet, so not included</h3><ul>{scope.open.map((a, i) => <li key={i}>{a}</li>)}</ul></>}
      <input aria-label="Your name" placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)} />
      <div className="row">
        <button disabled={!name.trim()} onClick={() => setReply(`I, ${name.trim()}, approve the scope "${scope.title}" (reference ${code}) on ${new Date().toLocaleDateString("en-IN")}.`)}>Approve this scope</button>
      </div>
      {reply && <p className="notice">{reply} <a href={`https://wa.me/?text=${encodeURIComponent(reply)}`} target="_blank" rel="noreferrer">Send on WhatsApp</a></p>}
    </main>
  );
}
