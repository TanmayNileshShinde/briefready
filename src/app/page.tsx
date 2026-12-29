"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ClipboardCopy, Loader2, Plus } from "lucide-react";
import type { BriefAnalysisResult, BriefItem, ThreadMessage } from "@/types/brief";
import { SAMPLE_REQUESTS } from "@/lib/sampleRequests";
import { HighlightedSource } from "@/components/HighlightedSource";
import { AppShell } from "@/components/AppShell";
import {
  addClient,
  formatQuestionsMessage,
  loadActiveBrief,
  loadActiveClient,
  loadClients,
  saveActiveBrief,
  saveActiveClient,
  saveToBriefLibrary,
} from "@/lib/briefSessionStore";

export default function ReviewStudioPage() {
  const [clients, setClients] = useState<string[]>([]);
  const [selectedClient, setSelectedClient] = useState("Sweet Crust Bakery");
  const [newClientName, setNewClientName] = useState("");
  const [showNewClient, setShowNewClient] = useState(false);

  const [requestText, setRequestText] = useState(SAMPLE_REQUESTS[0].text);
  const [followUpText, setFollowUpText] = useState("");
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isMergingFollowUp, setIsMergingFollowUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [activeQuote, setActiveQuote] = useState<string | null>(null);
  const [copiedReply, setCopiedReply] = useState(false);

  useEffect(() => {
    setClients(loadClients());
    const savedClient = loadActiveClient();
    setSelectedClient(savedClient);

    const saved = loadActiveBrief();
    if (saved) {
      setResult(saved);
      setRequestText(saved.threadMessages?.[0]?.text || saved.originalRequest);
      if (saved.clientName) setSelectedClient(saved.clientName);
    }
  }, []);

  const handleSelectClient = (name: string) => {
    setSelectedClient(name);
    saveActiveClient(name);
  };

  const handleCreateClient = () => {
    const trimmed = newClientName.trim();
    if (!trimmed) return;
    const updated = addClient(trimmed);
    setClients(updated);
    handleSelectClient(trimmed);
    setNewClientName("");
    setShowNewClient(false);
  };

  const handleAnalyze = async () => {
    const textToAnalyze = requestText.trim();
    if (textToAnalyze.length < 10) {
      setError("Please paste at least 10 characters of a client request.");
      return;
    }

    setIsAnalyzing(true);
    setError(null);
    setActiveQuote(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText: textToAnalyze,
          clientName: selectedClient,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to analyze request.");
        return;
      }
      const initialMessage: ThreadMessage = {
        id: `msg-${Date.now()}`,
        label: "Initial request",
        text: textToAnalyze,
        addedAt: Date.now(),
      };
      const typed: BriefAnalysisResult = {
        ...(data as BriefAnalysisResult),
        clientName: selectedClient,
        threadMessages: [initialMessage],
      };
      setResult(typed);
      saveActiveBrief(typed);
      saveToBriefLibrary(typed, selectedClient);
    } catch {
      setError("Network error while analyzing request. Please try again.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleMergeFollowUp = async () => {
    const trimmed = followUpText.trim();
    if (!result || trimmed.length < 3) {
      setError("Please paste the client's reply before updating the brief.");
      return;
    }

    const existingThread: ThreadMessage[] =
      result.threadMessages && result.threadMessages.length > 0
        ? result.threadMessages
        : [
            {
              id: "msg-initial",
              label: "Initial request",
              text: result.originalRequest,
              addedAt: Date.now(),
            },
          ];

    const nextMsg: ThreadMessage = {
      id: `msg-${Date.now()}`,
      label: `Client reply ${existingThread.length}`,
      text: trimmed,
      addedAt: Date.now(),
    };

    const nextThread = [...existingThread, nextMsg];
    const combinedText = nextThread
      .map((m) => `[${m.label}]\n${m.text}`)
      .join("\n\n");

    setIsMergingFollowUp(true);
    setError(null);
    setActiveQuote(null);
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestText: combinedText,
          clientName: result.clientName || selectedClient,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || "Failed to merge client reply.");
        return;
      }
      const updated: BriefAnalysisResult = {
        ...(data as BriefAnalysisResult),
        clientName: result.clientName || selectedClient,
        threadMessages: nextThread,
      };
      setResult(updated);
      setFollowUpText("");
      saveActiveBrief(updated);
      saveToBriefLibrary(updated, updated.clientName || selectedClient);
    } catch {
      setError("Network error while merging client reply. Please try again.");
    } finally {
      setIsMergingFollowUp(false);
    }
  };

  const renderGroup = (
    title: string,
    items: BriefItem[],
    dotColor: string,
    quoteStyle: string
  ) => (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className={`h-2 w-2 rounded-full ${dotColor}`} />
          <h2 className="text-sm font-medium text-[#F4F4F5]">{title}</h2>
        </div>
        <span className="font-mono text-xs tabular-nums text-[#9CA3B4]">
          {items.length}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="rounded-xl border border-dashed border-white/[0.08] px-3.5 py-2.5 text-xs text-[#9CA3B4]">
          None found
        </p>
      ) : (
        <div className="space-y-2">
          {items.map((item) => (
            <div
              key={item.id}
              onMouseEnter={() =>
                item.sourceQuote && setActiveQuote(item.sourceQuote)
              }
              onMouseLeave={() => setActiveQuote(null)}
              className="rounded-xl border border-white/[0.08] bg-[#17171A] p-3.5"
            >
              <p className="text-sm font-medium text-[#F4F4F5]">{item.title}</p>
              <p className="mt-1 text-xs leading-relaxed text-[#A1A5B5]">
                {item.detail}
              </p>
              {item.clarificationReason && (
                <p className="mt-1.5 text-xs text-amber-300/90">
                  Clarify: {item.clarificationReason}
                </p>
              )}
              {item.sourceQuote && (
                <p
                  className={`mt-2 rounded-lg border px-2.5 py-1.5 font-mono text-xs ${quoteStyle}`}
                >
                  &ldquo;{item.sourceQuote}&rdquo;
                </p>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  return (
    <AppShell
      title="Project Brief Review"
      subtitle="Select a client, paste their request, and separate confirmed facts from unclear wording and missing decisions."
      activeResult={result}
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Client + Input + Quoted Source */}
        <section className="space-y-5 lg:col-span-5">
          <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 space-y-3">
            {/* Client Selector */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="client-select"
                  className="text-xs font-medium text-[#D8DAE5]"
                >
                  Client
                </label>
                <button
                  type="button"
                  onClick={() => setShowNewClient((v) => !v)}
                  className="inline-flex cursor-pointer items-center gap-1 text-xs text-[#9CA3B4] hover:text-[#F4F4F5]"
                >
                  <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                  New client
                </button>
              </div>

              {showNewClient ? (
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={newClientName}
                    onChange={(e) => setNewClientName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCreateClient();
                    }}
                    placeholder="Client or company name"
                    className="min-h-[38px] flex-1 rounded-xl border border-white/[0.08] bg-[#111113] px-3 py-1.5 text-xs text-[#F4F4F5] placeholder:text-[#8E92A0] focus:border-[#5B6BFF]"
                  />
                  <button
                    type="button"
                    onClick={handleCreateClient}
                    className="cursor-pointer rounded-xl bg-[#F4F4F5] px-3 py-1.5 text-xs font-medium text-[#111113] hover:bg-white"
                  >
                    Save
                  </button>
                </div>
              ) : (
                <select
                  id="client-select"
                  value={selectedClient}
                  onChange={(e) => handleSelectClient(e.target.value)}
                  className="min-h-[38px] w-full rounded-xl border border-white/[0.08] bg-[#111113] px-3 py-1.5 text-xs text-[#F4F4F5] focus:border-[#5B6BFF]"
                >
                  {clients.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
              <label
                htmlFor="client-request-input"
                className="text-xs font-medium text-[#D8DAE5]"
              >
                Client request
              </label>
              <div className="flex gap-2">
                {SAMPLE_REQUESTS.map((sample, idx) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => {
                      setRequestText(sample.text);
                      if (clients[idx]) handleSelectClient(clients[idx]);
                      setError(null);
                    }}
                    className="cursor-pointer text-xs text-[#9CA3B4] hover:text-[#F4F4F5]"
                  >
                    {sample.channel}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              id="client-request-input"
              value={requestText}
              onChange={(e) => setRequestText(e.target.value)}
              rows={6}
              placeholder="Paste a WhatsApp, Slack, or email request..."
              className="w-full rounded-xl border border-white/[0.08] bg-[#111113] p-3 text-sm leading-relaxed text-[#F4F4F5] placeholder:text-[#8E92A0] focus:border-[#5B6BFF]"
            />

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <div className="flex items-center justify-between">
              <span className="text-xs text-[#8E92A0]">
                {requestText.trim().length} chars
              </span>
              <button
                type="button"
                onClick={handleAnalyze}
                disabled={isAnalyzing}
                className="inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-xl bg-[#F4F4F5] px-4 py-2 text-xs font-medium text-[#111113] hover:bg-white disabled:opacity-60"
              >
                {isAnalyzing && (
                  <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                )}
                {isAnalyzing ? "Reviewing..." : "Generate brief review"}
              </button>
            </div>
          </div>

          {result && (
            <>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium text-[#D8DAE5]">
                    Quoted source{" "}
                    {result.threadMessages && result.threadMessages.length > 1 && (
                      <span className="ml-1 font-mono text-[11px] text-[#9CA3B4]">
                        ({result.threadMessages.length} messages)
                      </span>
                    )}
                  </span>
                  <div className="flex items-center gap-3 text-[#9CA3B4]">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-emerald-400" />
                      Confirmed
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2 w-2 rounded-full bg-amber-400" />
                      Unclear
                    </span>
                  </div>
                </div>
                <HighlightedSource
                  originalText={result.originalRequest}
                  confirmed={result.confirmed}
                  unclear={result.unclear}
                  activeQuote={activeQuote}
                />
              </div>

              {/* Ready-to-Send Client Reply */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="h-2 w-2 rounded-full bg-[#5B6BFF]" />
                    <span className="text-xs font-medium text-[#D8DAE5]">
                      Reply to send to client
                    </span>
                    <span className="font-mono text-[11px] text-[#8E92A0]">
                      • {result.engine === "nvidia" ? "NVIDIA Nemotron 3.5" : result.engine === "gemini" ? "Gemini 2.5" : result.engine === "groq" ? "Groq Llama 3.3" : "Deterministic"}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard.writeText(formatQuestionsMessage(result));
                      setCopiedReply(true);
                      setTimeout(() => setCopiedReply(false), 1800);
                    }}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#F4F4F5] px-2.5 py-1 text-xs font-medium text-[#111113] hover:bg-white"
                  >
                    {copiedReply ? (
                      <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700" />
                    ) : (
                      <ClipboardCopy aria-hidden="true" className="h-3.5 w-3.5" />
                    )}
                    {copiedReply ? "Copied reply" : "Copy reply"}
                  </button>
                </div>
                {result.aiNotice && (
                  <p className="text-[11px] text-amber-300/90">{result.aiNotice}</p>
                )}
                <pre className="whitespace-pre-wrap rounded-xl border border-white/[0.08] bg-[#17171A] p-4 font-sans text-xs leading-relaxed text-[#E2E4EE]">
                  {formatQuestionsMessage(result)}
                </pre>
              </div>

              {/* Paste Client Follow-Up Reply */}
              <div className="rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 space-y-2.5">
                <label
                  htmlFor="client-followup-input"
                  className="block text-xs font-medium text-[#D8DAE5]"
                >
                  Client replied back? Paste their reply to update this brief
                </label>
                <textarea
                  id="client-followup-input"
                  value={followUpText}
                  onChange={(e) => setFollowUpText(e.target.value)}
                  rows={3}
                  placeholder="Paste the client's follow-up message (past messages are kept)..."
                  className="w-full rounded-xl border border-white/[0.08] bg-[#111113] p-3 text-xs leading-relaxed text-[#F4F4F5] placeholder:text-[#8E92A0] focus:border-[#5B6BFF]"
                />
                <div className="flex items-center justify-between">
                  <span className="text-[11px] text-[#8E92A0]">
                    Keeps all previous messages in thread
                  </span>
                  <button
                    type="button"
                    onClick={handleMergeFollowUp}
                    disabled={isMergingFollowUp || !followUpText.trim()}
                    className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#5B6BFF] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#4c5ce6] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {isMergingFollowUp && (
                      <Loader2 aria-hidden="true" className="h-3.5 w-3.5 animate-spin" />
                    )}
                    {isMergingFollowUp ? "Updating brief..." : "Update brief with reply"}
                  </button>
                </div>
              </div>
            </>
          )}
        </section>

        {/* Right: Clean 3-Way Output */}
        <section className="lg:col-span-7">
          {!result ? (
            <div className="flex min-h-[260px] items-center justify-center rounded-2xl border border-dashed border-white/[0.08] p-8 text-center">
              <p className="max-w-sm text-sm text-[#9CA3B4]">
                Click <span className="text-[#F4F4F5]">Generate brief review</span> to extract confirmed facts, unclear wording, missing decisions, and client questions.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/brief"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#17171A] px-3 py-1.5 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.06]"
                >
                  Edit draft brief
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/deliverables"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#17171A] px-3 py-1.5 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.06]"
                >
                  Deliverables ({result.deliverables.length})
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
                <Link
                  href="/questions"
                  className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#17171A] px-3 py-1.5 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.06]"
                >
                  Client questions ({result.clientQuestions.length})
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </Link>
              </div>

              {renderGroup(
                "Confirmed requirements",
                result.confirmed,
                "bg-emerald-400",
                "border-emerald-500/20 bg-emerald-500/5 text-emerald-200"
              )}
              {renderGroup(
                "Unclear wording",
                result.unclear,
                "bg-amber-400",
                "border-amber-500/20 bg-amber-500/5 text-amber-200"
              )}
              {renderGroup(
                "Missing decisions",
                result.missing,
                "bg-rose-400",
                "border-rose-500/20 bg-rose-500/5 text-rose-200"
              )}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}
