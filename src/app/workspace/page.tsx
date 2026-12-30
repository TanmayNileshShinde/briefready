"use client";
import { useEffect, useState } from "react";
import type { BriefAnalysisResult, BriefItem } from "@/types/brief";
import { SAMPLE_REQUESTS } from "@/lib/sampleRequests";
import { encodeScope } from "@/lib/scope";

const KEY = "briefready_draft_v2";
const HISTORY_KEY = "briefready_history_v2";

interface SavedBrief {
  id: string;
  client: string;
  text: string;
  result: BriefAnalysisResult;
  answers: Record<string, string>;
  updatedAt: number;
}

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
  const [activeId, setActiveId] = useState<string | null>(null);
  const [history, setHistory] = useState<SavedBrief[]>([]);
  const [client, setClient] = useState("");
  const [text, setText] = useState("");
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const h = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
      if (Array.isArray(h)) setHistory(h);
      const d = JSON.parse(localStorage.getItem(KEY) || "null");
      if (d) {
        setActiveId(d.activeId || null);
        setClient(d.client || "");
        setText(d.text || "");
        setResult(d.result || null);
        setAnswers(d.answers || {});
      }
    } catch {}
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(KEY, JSON.stringify({ activeId, client, text, result, answers }));
    } catch {}
  }, [ready, activeId, client, text, result, answers]);

  useEffect(() => {
    if (!ready || !activeId || !result) return;
    setHistory((prev) => {
      const next = prev.map((item) =>
        item.id === activeId
          ? { ...item, client, text, result, answers, updatedAt: Date.now() }
          : item
      );
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
  }, [ready, activeId, client, text, result, answers]);

  async function analyze() {
    setBusy(true); setNote("");
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ requestText: text, clientName: client }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      const newId = `brief-${Date.now()}`;
      const newAnswers: Record<string, string> = {};
      const entry: SavedBrief = {
        id: newId,
        client: client.trim(),
        text,
        result: data,
        answers: newAnswers,
        updatedAt: Date.now(),
      };
      setResult(data);
      setAnswers(newAnswers);
      setActiveId(newId);
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, 30);
        try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
        return next;
      });
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Could not analyze. Try again.");
    }
    setBusy(false);
  }

  function startNewBrief() {
    setActiveId(null);
    setResult(null);
    setText("");
    setClient("");
    setAnswers({});
    setNote("");
  }

  function openSavedBrief(item: SavedBrief) {
    setActiveId(item.id);
    setClient(item.client);
    setText(item.text);
    setResult(item.result);
    setAnswers(item.answers || {});
    setNote("");
  }

  function deleteSavedBrief(id: string) {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      try { localStorage.setItem(HISTORY_KEY, JSON.stringify(next)); } catch {}
      return next;
    });
    if (activeId === id) {
      startNewBrief();
    }
  }

  async function copy(value: string, done: string) {
    try { await navigator.clipboard.writeText(value); setNote(done); }
    catch { setNote("Copy was blocked by the browser."); }
  }

  const gaps = result ? [...result.unclear, ...result.missing] : [];
  const filled = gaps.filter((g) => answers[g.id]?.trim());
  const openGaps = gaps.filter((g) => !answers[g.id]?.trim());
  const allDecided = result
    ? [
        ...result.confirmed.map((c) => c.detail),
        ...filled.map((g) => `${g.title}: ${answers[g.id].trim()}`),
      ]
    : [];

  async function finalizeWithAi() {
    if (!result || filled.length === 0) return;
    setBusy(true);
    setNote("");
    try {
      const settledAnswers = filled.map((g) => ({
        title: g.title,
        answer: answers[g.id].trim(),
      }));
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText: result.originalRequest,
          clientName: client,
          settledAnswers,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data);
      setAnswers({});
      setNote("Final brief updated with your decisions.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Could not finalize brief.");
    }
    setBusy(false);
  }

  function formatFinalBriefText(): string {
    if (!result) return "";
    return [
      `# ${result.draftBrief.projectTitle}`,
      `Client: ${client || "Client"}`,
      ``,
      `## Confirmed & Decided Scope`,
      ...allDecided.map((d) => `- ${d}`),
      ``,
      `## Deliverables`,
      ...(result.deliverables || []).map(
        (d) => `- [${d.done ? "x" : " "}] ${d.title}`
      ),
      ``,
      `## Still Open (To be confirmed)`,
      ...(openGaps.length > 0
        ? openGaps.map((g) => `- ${g.title}`)
        : ["- None — all items settled!"]),
    ].join("\n");
  }

  function share() {
    if (!result) return;
    const scope = {
      client: client || "Client",
      title: result.draftBrief.projectTitle,
      agreed: allDecided,
      open: openGaps.map((g) => g.title),
    };
    copy(`${location.origin}/approve#${encodeScope(scope)}`, "Sign-off link copied. Send it to your client.");
  }

  return (
    <div className="shell">
      <aside className="sidebar" aria-label="Past briefs">
        <button type="button" onClick={startNewBrief}>+ New brief</button>
        <div className="sidebar-head">
          <span>Past briefs</span>
          <span>{history.length}</span>
        </div>
        <div className="history-list">
          {history.length === 0 ? (
            <p className="empty-history">Your reviewed briefs will appear here.</p>
          ) : (
            history.map((item) => (
              <div
                key={item.id}
                className={`history-item ${activeId === item.id ? "active" : ""}`}
                onClick={() => openSavedBrief(item)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    openSavedBrief(item);
                  }
                }}
              >
                <div className="history-meta">
                  <span className="history-title">
                    {item.client || item.result.draftBrief.projectTitle}
                  </span>
                  <span className="history-sub">{item.text}</span>
                </div>
                <button
                  type="button"
                  className="history-del"
                  aria-label={`Delete ${item.client || "brief"}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    deleteSavedBrief(item.id);
                  }}
                >
                  ×
                </button>
              </div>
            ))
          )}
        </div>
      </aside>

      <div>
        {!result ? (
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
        ) : (
          <main className="work">
            <section>
              <h2>{client || "Client"} wrote</h2>
              <Marked text={result.originalRequest} items={[...result.confirmed, ...result.unclear]} />
              <p className="legend"><mark className="confirmed">Stated clearly</mark> <mark className="unclear">Vague</mark></p>
              {result.aiNotice && <p className="notice">{result.aiNotice} Results are basic.</p>}
              <button className="quiet" onClick={startNewBrief}>Start a new brief</button>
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
                <button type="button" onClick={finalizeWithAi} disabled={busy || filled.length === 0}>
                  {busy ? "Finalizing…" : "Finalize brief with AI"}
                </button>
                <button type="button" className="quiet" onClick={share}>Copy sign-off link</button>
                <button type="button" className="quiet" onClick={() => copy(result.clientReply || result.clientQuestions.map((q, n) => `${n + 1}. ${q.question}`).join("\n"), "Questions copied.")}>Copy questions for client</button>
                <span role="status">{note}</span>
              </div>

              {/* Final Decided Brief Summary */}
              <div className="notice" style={{ marginTop: 24 }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                  <h3 style={{ margin: 0 }}>Final Decided Brief</h3>
                  <button
                    type="button"
                    className="quiet"
                    style={{ padding: "6px 12px", fontSize: 13 }}
                    onClick={() => copy(formatFinalBriefText(), "Final brief copied.")}
                  >
                    Copy final brief
                  </button>
                </div>
                <p style={{ fontSize: 13, opacity: 0.75, marginTop: 4 }}>
                  All confirmed requirements + settled answers for {client || "Client"}.
                </p>
                <h4 style={{ marginTop: 12, marginBottom: 4, fontSize: 14 }}>All Decided ({allDecided.length})</h4>
                <ul>
                  {allDecided.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
                {result.deliverables && result.deliverables.length > 0 && (
                  <>
                    <h4 style={{ marginTop: 12, marginBottom: 4, fontSize: 14 }}>Deliverables</h4>
                    <ul>
                      {result.deliverables.map((d) => (
                        <li key={d.id}>{d.title}</li>
                      ))}
                    </ul>
                  </>
                )}
                {openGaps.length > 0 && (
                  <>
                    <h4 style={{ marginTop: 12, marginBottom: 4, fontSize: 14 }}>Still Open ({openGaps.length})</h4>
                    <ul>
                      {openGaps.map((g) => (
                        <li key={g.id}>{g.title}</li>
                      ))}
                    </ul>
                  </>
                )}
              </div>
            </section>
          </main>
        )}
      </div>
    </div>
  );
}
