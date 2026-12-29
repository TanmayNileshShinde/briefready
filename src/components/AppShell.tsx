"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Check, ClipboardCopy, ShieldCheck } from "lucide-react";
import type { BriefAnalysisResult } from "@/types/brief";
import { formatCleanBriefMarkdown } from "@/lib/briefSessionStore";

interface AppShellProps {
  title: string;
  subtitle?: string;
  activeResult: BriefAnalysisResult | null;
  children: React.ReactNode;
}

export function AppShell({
  title,
  subtitle,
  activeResult,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);

  const navLinks = [
    { href: "/", label: "Review" },
    { href: "/brief", label: "Draft Brief" },
    { href: "/deliverables", label: "Deliverables" },
    { href: "/questions", label: "Questions" },
    { href: "/library", label: "Library" },
  ];

  const handleCopyBrief = async () => {
    if (!activeResult) return;
    try {
      await navigator.clipboard.writeText(formatCleanBriefMarkdown(activeResult));
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="min-h-screen bg-[#111113] text-[#F4F4F5]">
      {/* Simple Top Bar */}
      <header className="border-b border-white/[0.08] bg-[#151518]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-6">
            <Link href="/" className="flex items-center gap-2">
              <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#5B6BFF] text-white">
                <ShieldCheck aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
              </div>
              <span className="text-sm font-semibold tracking-tight text-[#F4F4F5]">
                BriefReady
              </span>
            </Link>

            <nav aria-label="Main navigation" className="flex flex-wrap items-center gap-1">
              {navLinks.map((item) => {
                const isActive = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    aria-current={isActive ? "page" : undefined}
                    className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                      isActive
                        ? "bg-white/10 text-[#F4F4F5]"
                        : "text-[#9CA3B4] hover:text-[#F4F4F5]"
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>
          </div>

          {activeResult && (
            <div className="flex items-center gap-3">
              {activeResult.clientName && (
                <span className="text-xs text-[#9CA3B4]">
                  Client:{" "}
                  <span className="text-[#F4F4F5] font-medium">
                    {activeResult.clientName}
                  </span>
                </span>
              )}
              <button
                type="button"
                onClick={handleCopyBrief}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#F4F4F5] px-3 py-1.5 text-xs font-medium text-[#111113] hover:bg-white"
              >
                {copied ? (
                  <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700" strokeWidth={1.75} />
                ) : (
                  <ClipboardCopy aria-hidden="true" className="h-3.5 w-3.5" strokeWidth={1.5} />
                )}
                {copied ? "Copied brief" : "Copy brief"}
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Clean Centered Content */}
      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
        <div className="mb-6">
          <h1 className="text-xl font-medium tracking-tight text-[#F4F4F5]">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-1 text-sm text-[#9CA3B4]">{subtitle}</p>
          )}
        </div>

        {children}
      </main>
    </div>
  );
}
