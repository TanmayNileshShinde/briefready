"use client";
import { useEffect, useState } from "react";
import type { BriefAnalysisResult, BriefItem } from "@/types/brief";
import { SAMPLE_REQUESTS } from "@/lib/sampleRequests";
import { encodeScope } from "@/lib/scope";

const KEY = "briefready_draft_v2";

function Marked({ text, items }: { text: string; items: BriefItem[] }) {
  // Prioritize unclear spans over confirmed spans when they overlap so vague terms stand out inline
  const raw = items
    .map((i) => {
      const q = i.sourceQuote || "";
      const at = q ? text.indexOf(q) : -1;
      return { i, at, end: at + q.length };
    })
    .filter((s) => s.at >= 0);

  const unclearSpans = raw.filter((s) => s.i.status === "unclear");
  const resolved: typeof raw = [];

  for (const s of raw) {
    if (s.i.status === "unclear") {
      resolved.push(s);
    } else {
      // Split confirmed span around any overlapping unclear spans
      let cur = s.at;
      const overlaps = unclearSpans
        .filter((u) => u.at < s.end && u.end > s.at)
        .sort((a, b) => a.at - b.at);
      for (const u of overlaps) {
        if (u.at > cur) {
          resolved.push({
            i: { ...s.i, id: `${s.i.id}-${cur}`, sourceQuote: text.slice(cur, u.at) },
            at: cur,
            end: u.at,
          });
        }
        cur = Math.max(cur, u.end);
      }
      if (cur < s.end) {
        resolved.push({
          i: { ...s.i, id: `${s.i.id}-${cur}`, sourceQuote: text.slice(cur, s.end) },
          at: cur,
          end: s.end,
        });
      }
    }
  }

  const spans = resolved.sort((a, b) => a.at - b.at);
  const out: React.ReactNode[] = [];
  let end = 0;
  for (const { i, at } of spans) {
    if (at < end) continue;
    out.push(text.slice(end, at), <mark key={i.id} className={i.status} title={i.title}>{i.sourceQuote}</mark>);
    end = at + i.sourceQuote!.length;
  }
  out.push(text.slice(end));
  return <p className="source">{out}</p>;
}

export default function Home() {
  const [client, setClient] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d) { setClient(d.client); setText(d.text); setResult(d.result); setAnswers(d.answers); }
    } catch {}
    setReady(true);
  }, []);
  useEffect(() => {
    if (!ready) return;
    try { localStorage.setItem(KEY, JSON.stringify({ client, text, result, answers })); } catch {}
  }, [ready, client, text, result, answers]);

  async function analyze() {
    setBusy(true); setNote("");
    try {
      const res = await fetch("/api/analyze", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ requestText: text, clientName: client }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data); setAnswers({});
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Could not analyze. Try again.");
    }
    setBusy(false);
  }

  async function copy(value: string, done: string) {
    try { await navigator.clipboard.writeText(value); setNote(done); }
    catch { setNote("Copy was blocked by the browser."); }
  }

  const gaps = result ? [...result.unclear, ...result.missing] : [];
  const filled = gaps.filter((g) => answers[g.id]?.trim());

  function share() {
    if (!result) return;
    const scope = {
      client: client || "Client",
      title: result.draftBrief.projectTitle,
      agreed: [...result.confirmed.map((c) => c.detail), ...filled.map((g) => `${g.title}: ${answers[g.id].trim()}`)],
      open: gaps.filter((g) => !answers[g.id]?.trim()).map((g) => g.title),
    };
    copy(`${location.origin}/approve#${encodeScope(scope)}`, "Sign-off link copied. Send it to your client.");
  }

  if (!result)
    return (
      <main className="start">
        <h1>Agree the scope before you write the code.</h1>
        <p className="lead">Paste what your client sent. See what they really asked for, what is vague and what is missing, then send them a scope to approve.</p>
        <input aria-label="Client name" placeholder="Client name" value={client} onChange={(e) => setClient(e.target.value)} />
        <textarea aria-label="Client message" placeholder="Paste the WhatsApp, Slack or email message here" rows={8} maxLength={12000} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="row">
          <button onClick={analyze} disabled={busy || text.trim().length < 10}>{busy ? "Reading message…" : "Analyze message"}</button>
          {SAMPLE_REQUESTS.map((s) => <button key={s.id} className="quiet" onClick={() => setText(s.text)}>Try {s.channel} sample</button>)}
        </div>
        <p role="status">{note}</p>
      </main>
    );

  return (
    <main className="work">
      <section>
        <h2>{client || "Client"} wrote</h2>
        <Marked text={result.originalRequest} items={[...result.confirmed, ...result.unclear]} />
        <p className="legend"><mark className="confirmed">Stated clearly</mark> <mark className="unclear">Vague</mark></p>
        {result.aiNotice && <p className="notice">{result.aiNotice} Results are basic.</p>}
        <button className="quiet" onClick={() => { setResult(null); setText(""); setClient(""); setNote(""); }}>Start a new brief</button>
      </section>
      <section>
        <h2>{result.draftBrief.projectTitle}</h2>
        <h3>Confirmed</h3>
        <ul>{result.confirmed.map((c) => <li key={c.id}>{c.detail}</li>)}</ul>
        <h3>Settle these ({filled.length} of {gaps.length} answered)</h3>
        <progress value={filled.length} max={gaps.length || 1} />
        {gaps.map((g) => (
          <label key={g.id} className={`gap ${g.status}`}>
            <b>{g.title}</b>
            <span>{g.clarificationReason || g.detail}</span>
            <input placeholder="Type the agreed answer" value={answers[g.id] || ""} onChange={(e) => setAnswers({ ...answers, [g.id]: e.target.value })} />
          </label>
        ))}
        <div className="row bar">
          <button onClick={share}>Copy sign-off link</button>
          <button className="quiet" onClick={() => copy(result.clientReply || result.clientQuestions.map((q, n) => `${n + 1}. ${q.question}`).join("\n"), "Questions copied.")}>Copy questions for client</button>
          <span role="status">{note}</span>
        </div>
      </section>
    </main>
  );
}
