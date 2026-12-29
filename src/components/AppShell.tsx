"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  AlertTriangle,
  Archive,
  Check,
  ClipboardCopy,
  FileText,
  FolderOpen,
  HelpCircle,
  ListChecks,
  MessageSquareText,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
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
      icon: <AlertTriangle className="h-4 w-4" />,
      count: activeResult
        ? activeResult.confirmed.length +
          activeResult.unclear.length +
          activeResult.missing.length
        : undefined,
    },
    {
      href: "/brief",
      label: "Editable Brief",
      icon: <FileText className="h-4 w-4" />,
    },
    {
      href: "/deliverables",
      label: "Deliverables",
      icon: <ListChecks className="h-4 w-4" />,
      count: activeResult ? activeResult.deliverables.length : undefined,
    },
    {
      href: "/questions",
      label: "Client Questions",
      icon: <HelpCircle className="h-4 w-4" />,
      count: activeResult ? activeResult.clientQuestions.length : undefined,
    },
    {
      href: "/library",
      label: "Brief Library",
      icon: <Archive className="h-4 w-4" />,
    },
  ];

  return (
    <div className="min-h-screen bg-[#0D0C12] p-2.5 sm:p-4 text-white">
      <div className="mx-auto grid max-w-[1440px] grid-cols-1 gap-3.5 lg:grid-cols-12">
        {/* LEFT SIDEBAR */}
        <aside className="relative flex flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-[#161316] p-4 lg:col-span-3">
          <div className="pointer-events-none absolute -left-12 -top-12 h-40 w-40 rounded-full bg-[#4C4CC4]/25 blur-3xl" />

          <div className="relative space-y-5">
            <div className="flex items-center justify-between">
              <Link href="/" className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#4C4CC4] text-white shadow-[0_0_20px_rgba(76,76,196,0.45)]">
                  <ShieldCheck aria-hidden="true" className="h-4 w-4" />
                </div>
                <span className="text-base font-semibold tracking-tight text-white">
                  BriefReady
                </span>
              </Link>
              <span className="rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 text-[10px] font-medium text-[#9CA3B4]">
                v2.1
              </span>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-white/5 bg-white/[0.03] px-3 py-2">
              <div className="flex items-center gap-2.5">
                <div className="flex h-7 w-7 items-center justify-center rounded-full bg-gradient-to-br from-[#4C4CC4] to-[#FF6E5B] text-[11px] font-bold text-white">
                  TT
                </div>
                <div>
                  <p className="text-xs font-medium text-white">team tara</p>
                  <p className="text-[10px] text-[#48FFA4]">Public • No Sign-In</p>
                </div>
              </div>
            </div>

            {onSelectSample && (
              <div className="relative">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#9CA3B4]"
                />
                <input
                  type="text"
                  value={sampleFilter}
                  onChange={(e) => setSampleFilter(e.target.value)}
                  aria-label="Search sample briefs"
                  placeholder="Search sample briefs..."
                  className="min-h-[44px] w-full rounded-xl border border-white/10 bg-white/[0.04] py-2 pl-9 pr-3 text-xs text-white placeholder:text-[#9CA3B4] focus:border-[#4C4CC4]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <p className="px-2 text-[11px] font-semibold uppercase tracking-widest text-[#9CA3B4]">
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
                      className={`flex min-h-[44px] w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-medium transition-colors duration-150 ${
                        isActive
                          ? "bg-white/10 text-white"
                          : "text-[#B8BED0] hover:bg-white/[0.05] hover:text-white"
                      }`}
                    >
                      <span className="flex items-center gap-2.5">
                        <span aria-hidden="true">{item.icon}</span>
                        {item.label}
                      </span>
                      {item.count !== undefined && (
                        <span className="rounded-md bg-white/10 px-2 py-0.5 text-[11px] text-[#E2E4EE]">
                          {item.count}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </nav>
            </div>

            {onSelectSample && (
              <div className="space-y-1.5">
                <p className="px-2 text-[11px] font-semibold uppercase tracking-widest text-[#9CA3B4]">
                  Quick Samples
                </p>
                <div className="space-y-1">
                  {filteredSamples.map((sample) => (
                    <button
                      key={sample.id}
                      type="button"
                      onClick={() => onSelectSample(sample.text)}
                      className="flex min-h-[40px] w-full cursor-pointer items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs text-[#B8BED0] transition-colors duration-150 hover:bg-white/[0.05] hover:text-white"
                    >
                      <span className="truncate">{sample.label}</span>
                      <span className="ml-2 shrink-0 text-[11px] text-[#9CA3B4]">
                        {sample.channel}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="relative mt-6 overflow-hidden rounded-2xl border border-white/10 bg-[#1B1821] p-3.5">
            <div className="pointer-events-none absolute -bottom-8 -left-8 h-24 w-24 rounded-full bg-[#FF6E5B]/25 blur-2xl" />
            <div className="relative space-y-2.5">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-white">
                <Sparkles aria-hidden="true" className="h-3.5 w-3.5 text-[#FF6E5B]" />
                Zero-Assumption Mode
              </div>
              <p className="text-[11px] leading-relaxed text-[#9CA3B4]">
                Every Confirmed and Unclear item cites an exact substring from your request.
              </p>
              {onResetBlank ? (
                <button
                  type="button"
                  onClick={onResetBlank}
                  className="min-h-[44px] w-full cursor-pointer rounded-xl bg-white py-2.5 text-xs font-semibold text-[#161316] transition-colors duration-150 hover:bg-white/90"
                >
                  New Blank Review
                </button>
              ) : (
                <Link
                  href="/"
                  className="flex min-h-[44px] w-full items-center justify-center rounded-xl bg-white py-2.5 text-xs font-semibold text-[#161316] transition-colors duration-150 hover:bg-white/90"
                >
                  Open Review Studio
                </Link>
              )}
            </div>
          </div>
        </aside>

        {/* CENTER WORKSPACE */}
        <main className="flex flex-col gap-3 lg:col-span-6">
          <div className="px-1">
            <h1 className="text-lg font-semibold tracking-tight text-white sm:text-xl">
              {title}
            </h1>
            <p className="text-xs text-[#9CA3B4]">{subtitle}</p>
          </div>

          <div className="relative flex flex-1 flex-col justify-between overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-b from-[#131222] via-[#100F19] to-[#121118] p-4 sm:p-5">
            <div className="pointer-events-none absolute left-1/2 top-0 h-48 w-96 -translate-x-1/2 rounded-full bg-[#4C4CC4]/20 blur-3xl" />

            <div className="relative mb-4 flex items-center justify-between border-b border-white/10 pb-3">
              <span className="rounded-full border border-[#4C4CC4]/40 bg-[#4C4CC4]/15 px-2.5 py-0.5 text-[11px] font-medium text-[#B8B8FF]">
                Quote-Grounded
              </span>
              <div className="flex items-center gap-2">
                <div className="flex h-6 w-6 items-center justify-center rounded-md bg-[#4C4CC4] text-white">
                  <ShieldCheck aria-hidden="true" className="h-3.5 w-3.5" />
                </div>
                <span className="text-xs font-semibold text-white">BriefReady</span>
              </div>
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
                      className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 p-2 text-[#D8DAE5] transition-colors duration-150 hover:bg-white/10"
                    >
                      {copiedKey === "header-q" ? (
                        <Check aria-hidden="true" className="h-4 w-4 text-[#48FFA4]" />
                      ) : (
                        <MessageSquareText aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        copyText("header-b", formatCleanBriefMarkdown(activeResult))
                      }
                      aria-label="Copy full Markdown brief"
                      title="Copy full Markdown brief"
                      className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-full border border-white/10 bg-white/5 p-2 text-[#D8DAE5] transition-colors duration-150 hover:bg-white/10"
                    >
                      {copiedKey === "header-b" ? (
                        <Check aria-hidden="true" className="h-4 w-4 text-[#48FFA4]" />
                      ) : (
                        <ClipboardCopy aria-hidden="true" className="h-4 w-4" />
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="relative flex-1 flex flex-col justify-between">
              {children}
            </div>
          </div>
        </main>

        {/* RIGHT INSPECTOR */}
        <aside className="flex flex-col justify-between rounded-2xl border border-white/10 bg-[#161316] p-4 lg:col-span-3">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-semibold text-white">AI Module</h2>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#FF6E5B]/45 bg-[#FF6E5B]/10 px-2.5 py-1 text-[11px] font-medium text-[#FF8F80]">
                <Zap aria-hidden="true" className="h-3 w-3 text-[#FF6E5B]" />
                {engineLabel}
              </span>
            </div>

            <div
              role="tablist"
              aria-label="AI Module Panels"
              className="flex gap-5 border-b border-white/10 text-xs font-semibold"
            >
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "evidence"}
                onClick={() => setRightTab("evidence")}
                className={`min-h-[40px] cursor-pointer pb-2.5 transition-colors duration-150 ${
                  rightTab === "evidence"
                    ? "border-b-2 border-white text-white"
                    : "text-[#9CA3B4] hover:text-white"
                }`}
              >
                EVIDENCE
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={rightTab === "export"}
                onClick={() => setRightTab("export")}
                className={`min-h-[40px] cursor-pointer pb-2.5 transition-colors duration-150 ${
                  rightTab === "export"
                    ? "border-b-2 border-white text-white"
                    : "text-[#9CA3B4] hover:text-white"
                }`}
              >
                EXPORT
              </button>
            </div>

            {rightTab === "evidence" ? (
              <div className="space-y-4">
                <p className="text-xs leading-relaxed text-[#9CA3B4]">
                  Two-stage pipeline: structured JSON extraction followed by programmatic substring verification.
                </p>

                <div className="rounded-xl border border-[#4C4CC4]/45 bg-[#1B192B]/60 p-3 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white">
                      <FolderOpen aria-hidden="true" className="h-3.5 w-3.5 text-[#FF6E5B]" />
                      Verification Metrics
                    </span>
                    <span className="rounded border border-[#4C4CC4]/50 bg-[#4C4CC4]/20 px-1.5 py-0.5 text-[10px] font-medium text-[#B8B8FF]">
                      Live
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 pt-1 text-center">
                    <div className="rounded-lg bg-black/25 p-2">
                      <p className="text-sm font-bold text-[#48FFA4]">
                        {activeResult
                          ? activeResult.verificationStats.verifiedQuotes
                          : "—"}
                      </p>
                      <p className="text-[11px] text-[#9CA3B4]">Quotes</p>
                    </div>
                    <div className="rounded-lg bg-black/25 p-2">
                      <p className="text-sm font-bold text-white">
                        {activeResult
                          ? `${activeResult.verificationStats.clarityScore}%`
                          : "—"}
                      </p>
                      <p className="text-[11px] text-[#9CA3B4]">Clarity</p>
                    </div>
                    <div className="rounded-lg bg-black/25 p-2">
                      <p className="text-sm font-bold text-[#FF8F80]">
                        {activeResult
                          ? activeResult.verificationStats.downgradedItems
                          : "—"}
                      </p>
                      <p className="text-[11px] text-[#9CA3B4]">Downgraded</p>
                    </div>
                  </div>
                </div>

                <div className="space-y-3 pt-1">
                  <p className="text-xs font-semibold text-white">Active Guardrails</p>
                  {[
                    {
                      name: "Exact Quote Check",
                      desc: "Downgrades unverified claims to Missing.",
                      value: strictQuoteCheck,
                      toggle: () => setStrictQuoteCheck((v) => !v),
                    },
                    {
                      name: "Placeholder-First",
                      desc: "Marks unresolved fields 'To be confirmed'.",
                      value: placeholderFirst,
                      toggle: () => setPlaceholderFirst((v) => !v),
                    },
                    {
                      name: "Priority Questions",
                      desc: "Ranks client questions High / Medium / Low.",
                      value: priorityRanking,
                      toggle: () => setPriorityRanking((v) => !v),
                    },
                  ].map((rule) => (
                    <div
                      key={rule.name}
                      className="flex items-center justify-between gap-3 rounded-xl border border-white/5 bg-white/[0.02] p-2.5"
                    >
                      <div>
                        <p className="text-xs font-medium text-white">{rule.name}</p>
                        <p className="text-[11px] text-[#9CA3B4]">{rule.desc}</p>
                      </div>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={rule.value}
                        onClick={rule.toggle}
                        aria-label={`Toggle ${rule.name}`}
                        className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors duration-150 ${
                          rule.value ? "bg-[#48FFA4]" : "bg-white/20"
                        }`}
                      >
                        <span
                          className={`absolute top-1 h-4 w-4 rounded-full bg-[#161316] transition-all duration-150 ${
                            rule.value ? "left-6" : "left-1"
                          }`}
                        />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <p className="text-xs text-[#9CA3B4]">
                  Copy clean deliverables or client follow-up questions in one click.
                </p>
                <button
                  type="button"
                  disabled={!activeResult}
                  onClick={() =>
                    activeResult &&
                    copyText("exp-brief", formatCleanBriefMarkdown(activeResult))
                  }
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>
                    {copiedKey === "exp-brief"
                      ? "Copied Markdown Brief!"
                      : "Copy Full Markdown Brief"}
                  </span>
                  <ClipboardCopy aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  disabled={!activeResult}
                  onClick={() =>
                    activeResult &&
                    copyText("exp-q", formatQuestionsMessage(activeResult))
                  }
                  className="flex min-h-[44px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-white/5 px-3.5 py-2.5 text-xs font-medium text-white hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <span>
                    {copiedKey === "exp-q"
                      ? "Copied Client Questions!"
                      : "Copy WhatsApp / Email Questions"}
                  </span>
                  <MessageSquareText aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
          </div>

          <div className="mt-4 border-t border-white/10 pt-3 text-[11px] text-[#9CA3B4]">
            CodeOfDuty Hackathon • Round 2 Build
          </div>
        </aside>
      </div>
    </div>
  );
}
