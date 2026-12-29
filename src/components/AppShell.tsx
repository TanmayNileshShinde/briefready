"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertCircle,
  Archive,
  Check,
  ClipboardCopy,
  FileText,
  HelpCircle,
  ListChecks,
  MessageSquareText,
  Search,
  ShieldCheck,
} from "lucide-react";
import type { BriefAnalysisResult } from "@/types/brief";
import { SAMPLE_REQUESTS } from "@/lib/sampleRequests";
import {
  formatCleanBriefMarkdown,
  formatQuestionsMessage,
} from "@/lib/briefSessionStore";

interface AppShellProps {
  title: string;
  subtitle: string;
  activeResult: BriefAnalysisResult | null;
  onSelectSample?: (text: string) => void;
  onResetBlank?: () => void;
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  activeResult,
  onSelectSample,
  onResetBlank,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [sampleFilter, setSampleFilter] = useState("");
  const [rightTab, setRightTab] = useState<"evidence" | "export">("evidence");
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [strictQuoteCheck, setStrictQuoteCheck] = useState(true);
  const [placeholderFirst, setPlaceholderFirst] = useState(true);
  const [priorityRanking, setPriorityRanking] = useState(true);

  const filteredSamples = useMemo(() => {
    const q = sampleFilter.trim().toLowerCase();
    if (!q) return SAMPLE_REQUESTS;
    return SAMPLE_REQUESTS.filter(
      (s) =>
        s.label.toLowerCase().includes(q) ||
        s.channel.toLowerCase().includes(q) ||
        s.text.toLowerCase().includes(q)
    );
  }, [sampleFilter]);

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1800);
    } catch {
      // ignore
    }
  };

  const engineLabel = activeResult
    ? activeResult.engine === "nvidia"
      ? "Nemotron 3.5"
      : activeResult.engine === "gemini"
        ? "Gemini 2.5"
        : activeResult.engine === "groq"
          ? "Llama 3.3"
          : "Deterministic"
    : "Nemotron 3.5";

  const navLinks = [
    {
      href: "/",
      label: "3-Way Review",
      icon: <AlertCircle className="h-4 w-4" strokeWidth={1.5} />,
      count: activeResult
        ? activeResult.confirmed.length +
          activeResult.unclear.length +
          activeResult.missing.length
        : undefined,
    },
    {
      href: "/brief",
      label: "Editable Brief",
      icon: <FileText className="h-4 w-4" strokeWidth={1.5} />,
    },
    {
      href: "/deliverables",
      label: "Deliverables",
      icon: <ListChecks className="h-4 w-4" strokeWidth={1.5} />,
      count: activeResult ? activeResult.deliverables.length : undefined,
    },
    {
      href: "/questions",
      label: "Client Questions",
      icon: <HelpCircle className="h-4 w-4" strokeWidth={1.5} />,
      count: activeResult ? activeResult.clientQuestions.length : undefined,
    },
    {
      href: "/library",
      label: "Brief Library",
      icon: <Archive className="h-4 w-4" strokeWidth={1.5} />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#111113] p-3 sm:p-4 text-[#F4F4F5]">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-4 lg:grid-cols-12">
        {/* LEFT SIDEBAR */}
        <aside className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 lg:col-span-3">
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#5B6BFF] text-white">
                  <ShieldCheck aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                </div>
                <span className="text-base font-medium tracking-tight text-[#F4F4F5]">
                  BriefReady
                </span>
              </Link>
              <span className="font-mono text-xs text-[#8E92A0]">
                team tara
              </span>
            </div>

            {onSelectSample && (
              <div className="relative">
                <Search
                  aria-hidden="true"
                  strokeWidth={1.5}
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#8E92A0]"
                />
                <input
                  type="text"
                  value={sampleFilter}
                  onChange={(e) => setSampleFilter(e.target.value)}
                  aria-label="Search samples"
                  placeholder="Search samples"
                  className="min-h-[40px] w-full rounded-xl border border-white/[0.08] bg-[#111113] py-2 pl-9 pr-3 text-xs text-[#F4F4F5] placeholder:text-[#8E92A0] focus:border-[#5B6BFF]"
                />
              </div>
            )}

            <div className="space-y-2">
              <p className="px-2 text-xs font-medium text-[#8E92A0]">
                Pages
              </p>
              <nav aria-label="Primary pages" className="space-y-1">
                {navLinks.map((item) => {
                  const isActive = pathname === item.href;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={isActive ? "page" : undefined}
                      className={`flex min-h-[40px] w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors duration-150 ${
                        isActive
                          ? "border border-white/10 bg-[#232329] text-[#F4F4F5]"
                          : "border border-transparent text-[#A1A5B5] hover:bg-white/[0.04] hover:text-[#F4F4F5]"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span aria-hidden="true" className="w-4 text-[#8E92A0]">
                          {item.icon}
                        </span>
                        {item.label}
                      </span>
                      {item.count !== undefined && (
                        <span className="font-mono text-xs tabular-nums text-[#8E92A0]">
                          {item.count}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {onSelectSample && (
              <div className="space-y-2">
                <p className="px-2 text-xs font-medium text-[#8E92A0]">
                  Quick samples
                </p>
                <div className="space-y-1">
                  {filteredSamples.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => onSelectSample(sample.text)}
                      className="flex min-h-[36px] w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs text-[#A1A5B5] transition-colors duration-150 hover:bg-white/[0.04] hover:text-[#F4F4F5]"
                    >
                      <span className="truncate">{sample.label}</span>
                      <span className="ml-2 shrink-0 font-mono text-[11px] text-[#8E92A0]">
                        {sample.channel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="mt-6 rounded-xl border border-white/[0.08] bg-[#1C1C21] p-4 space-y-2.5">
            <p className="text-xs font-medium text-[#F4F4F5]">
              Zero-assumption policy
            </p>
            <p className="text-xs leading-relaxed text-[#A1A5B5]">
              Every Confirmed and Unclear item must cite an exact substring from the pasted request.
            </p>
            {onResetBlank ? (
              <button
                type="button"
                onClick={onResetBlank}
                className="min-h-[40px] w-full cursor-pointer rounded-lg bg-[#F4F4F5] py-2 text-xs font-medium text-[#111113] transition-colors duration-150 hover:bg-white"
              >
                New blank review
              </button>
            ) : (
              <Link
                href="/"
                className="flex min-h-[40px] w-full items-center justify-center rounded-lg bg-[#F4F4F5] py-2 text-xs font-medium text-[#111113] transition-colors duration-150 hover:bg-white"
              >
                Open review studio
              </Link>
            )}
          </div>
        </aside>

        {/* CENTER WORKSPACE */}
        <main className="flex flex-col gap-3 lg:col-span-6">
          <div className="px-1">
            <h1 className="text-xl font-medium tracking-tight text-[#F4F4F5]">
              {title}
            </h1>
            <p className="mt-0.5 text-xs text-[#A1A5B5]">{subtitle}</p>
          </div>

          <div className="flex flex-1 flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#151519] p-4 sm:p-5">
            <div className="mb-4 flex items-center justify-between border-b border-white/[0.08] pb-3">
              <span className="text-xs font-medium text-[#A1A5B5]">
                Quote-grounded review
              </span>
              <span className="font-mono text-xs text-[#8E92A0]">
                Public workspace
              </span>
              <div className="flex items-center gap-2">
                {activeResult && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("header-q", formatQuestionsMessage(activeResult))
                      }
                      aria-label="Copy client questions"
                      title="Copy client questions"
                      className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#1C1C21] p-2 text-[#D8DAE5] transition-colors duration-150 hover:bg-white/[0.06]"
                    >
                      {copiedKey === "header-q" ? (
                        <Check aria-hidden="true" className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
                      ) : (
                        <MessageSquareText aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("header-b", formatCleanBriefMarkdown(activeResult))
                      }
                      aria-label="Copy full Markdown brief"
                      title="Copy full Markdown brief"
                      className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#1C1C21] p-2 text-[#D8DAE5] transition-colors duration-150 hover:bg-white/[0.06]"
                    >
                      {copiedKey === "header-b" ? (
                        <Check aria-hidden="true" className="h-4 w-4 text-emerald-400" strokeWidth={1.5} />
                      ) : (
                        <ClipboardCopy aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between">
              {children}
            </div>
          </div>
        </main>

        {/* RIGHT INSPECTOR */}
        <aside className="flex flex-col justify-between rounded-2xl border border-white/[0.08] bg-[#17171A] p-4 lg:col-span-3">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-medium text-[#F4F4F5]">Pipeline</h2>
              <span className="font-mono text-xs text-[#A1A5B5]">
                {engineLabel}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="Pipeline panels"
              className="flex gap-5 border-b border-white/[0.08] text-xs font-medium"
            >
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "evidence"}
                onClick={() => setRightTab("evidence")}
                className={`min-h-[36px] cursor-pointer pb-2.5 transition-colors duration-150 ${
                  rightTab === "evidence"
                    ? "border-b-2 border-[#F4F4F5] text-[#F4F4F5]"
                    : "text-[#8E92A0] hover:text-[#F4F4F5]"
                }`}
              >
                Evidence
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "export"}
                onClick={() => setRightTab("export")}
                className={`min-h-[36px] cursor-pointer pb-2.5 transition-colors duration-150 ${
                  rightTab === "export"
                    ? "border-b-2 border-[#F4F4F5] text-[#F4F4F5]"
                    : "text-[#8E92A0] hover:text-[#F4F4F5]"
                }`}
              >
                Export
              </button>
            </div>

            {rightTab === "evidence" ? (
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-[#A1A5B5]">
                  Structured JSON extraction followed by programmatic substring verification.
                </p>

                <div className="rounded-xl border border-white/[0.08] bg-[#1C1C21] p-3.5 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-medium text-[#F4F4F5]">
                      Verification metrics
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-[11px] text-[#A1A5B5]">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
                      Active
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-lg bg-[#111113] p-2">
                      <p className="text-sm font-medium tabular-nums text-emerald-400">
                        {activeResult
                          ? activeResult.verificationStats.verifiedQuotes
                          : "—"}
                      </p>
                      <p className="text-[11px] text-[#8E92A0]">Quotes</p>
                    </div>
                    <div className="rounded-lg bg-[#111113] p-2">
                      <p className="text-sm font-medium tabular-nums text-[#F4F4F5]">
                        {activeResult
                          ? `${activeResult.verificationStats.clarityScore}%`
                          : "—"}
                      </p>
                      <p className="text-[11px] text-[#8E92A0]">Clarity</p>
                    </div>
                    <div className="rounded-lg bg-[#111113] p-2">
                      <p className="text-sm font-medium tabular-nums text-rose-400">
                        {activeResult
                          ? activeResult.verificationStats.downgradedItems
                          : "—"}
                      </p>
                      <p className="text-[11px] text-[#8E92A0]">Downgraded</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <p className="text-xs font-medium text-[#F4F4F5]">Guardrails</p>
                  {[
                    {
                      name: "Exact quote check",
                      desc: "Downgrades unverified claims to Missing",
                      value: strictQuoteCheck,
                      toggle: () => setStrictQuoteCheck((v) => !v),
                    },
                    {
                      name: "Placeholder-first",
                      desc: "Marks unresolved fields 'To be confirmed'",
                      value: placeholderFirst,
                      toggle: () => setPlaceholderFirst((v) => !v),
                    },
                    {
                      name: "Priority questions",
                      desc: "Ranks questions High, Medium, or Low",
                      value: priorityRanking,
                      toggle: () => setPriorityRanking((v) => !v),
                    },
                  ].map((rule) => (
                    <div
                      key={rule.name}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/[0.06] bg-[#1C1C21]/60 p-3"
                    >
                      <div>
                        <p className="text-xs font-medium text-[#F4F4F5]">{rule.name}</p>
                        <p className="text-[11px] text-[#8E92A0]">{rule.desc}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={rule.value}
                        onClick={rule.toggle}
                        aria-label={`Toggle ${rule.name}`}
                        className={`relative h-5 w-9 shrink-0 cursor-pointer rounded-full transition-colors duration-150 ${
                          rule.value ? "bg-emerald-500" : "bg-white/20"
                        }`}
                      >
                        <span
                          className={`absolute top-0.5 h-4 w-4 rounded-full bg-[#111113] transition-all duration-150 ${
                            rule.value ? "left-4" : "left-0.5"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-2.5">
                <p className="text-xs text-[#A1A5B5]">
                  Copy clean deliverables or client follow-up questions in one click.
                </p>
                <button
                  type="button"
                  disabled={!activeResult}
                  onClick={() =>
                    activeResult &&
                    copyText("exp-brief", formatCleanBriefMarkdown(activeResult))
                  }
                  className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/[0.08] bg-[#1C1C21] px-3.5 py-2 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>
                    {copiedKey === "exp-brief"
                      ? "Copied Markdown brief"
                      : "Copy full Markdown brief"}
                  </span>
                  <ClipboardCopy aria-hidden="true" className="h-4 w-4 text-[#8E92A0]" strokeWidth={1.5} />
                </button>
                <button
                  type="button"
                  disabled={!activeResult}
                  onClick={() =>
                    activeResult &&
                    copyText("exp-q", formatQuestionsMessage(activeResult))
                  }
                  className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/[0.08] bg-[#1C1C21] px-3.5 py-2 text-xs font-medium text-[#F4F4F5] hover:bg-white/[0.06] disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>
                    {copiedKey === "exp-q"
                      ? "Copied client questions"
                      : "Copy WhatsApp or email questions"}
                  </span>
                  <MessageSquareText aria-hidden="true" className="h-4 w-4 text-[#8E92A0]" strokeWidth={1.5} />
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-white/[0.08] pt-3 text-[11px] text-[#8E92A0]">
            CodeOfDuty Hackathon • Round 2 Build
          </div>
        </aside>
      </div>
    </div>
  );
}
