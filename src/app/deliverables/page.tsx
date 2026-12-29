"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ClipboardCopy, ListChecks, Plus, Trash2 } from "lucide-react";
import type { BriefAnalysisResult, DeliverableItem } from "@/types/brief";
import { AppShell } from "@/components/AppShell";
import { loadActiveBrief, saveActiveBrief } from "@/lib/briefSessionStore";

export default function DeliverablesPage() {
  const [result, setResult] = useState<BriefAnalysisResult | null>(null);
  const [newText, setNewText] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setResult(loadActiveBrief());
  }, []);

  const updateDeliverables = (next: DeliverableItem[]) => {
    setResult((prev) => {
      if (!prev) return prev;
      const updated = { ...prev, deliverables: next };
      saveActiveBrief(updated);
      return updated;
    });
  };

  const toggleItem = (id: string) => {
    if (!result) return;
    updateDeliverables(
      result.deliverables.map((d) => (d.id === id ? { ...d, done: !d.done } : d))
    );
  };

  const updateTitle = (id: string, title: string) => {
    if (!result) return;
    updateDeliverables(
      result.deliverables.map((d) => (d.id === id ? { ...d, title } : d))
    );
  };

  const removeItem = (id: string) => {
    if (!result) return;
    updateDeliverables(result.deliverables.filter((d) => d.id !== id));
  };

  const addItem = () => {
    const trimmed = newText.trim();
    if (!trimmed || !result) return;
    updateDeliverables([
      ...result.deliverables,
      {
        id: `deliv-custom-${Date.now()}`,
        title: trimmed,
        status: "to_be_confirmed",
        sourceQuote: null,
        done: false,
      },
    ]);
    setNewText("");
  };

  const copyChecklist = async () => {
    if (!result) return;
    const text = result.deliverables
      .map(
        (d) =>
          `- [${d.done ? "x" : " "}] ${d.title} (${
            d.status === "confirmed" ? "Confirmed" : "To be confirmed"
          })`
      )
      .join("\n");
    await navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  const completedCount = result
    ? result.deliverables.filter((d) => d.done).length
    : 0;

  return (
    <AppShell
      title="Deliverables Checklist"
      subtitle="Track confirmed scope deliverables separately from 'To be confirmed' items."
      activeResult={result}
    >
      {!result ? (
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <ListChecks aria-hidden="true" className="h-10 w-10 text-[#9CA3B4]" />
          <h2 className="mt-3 text-base font-semibold text-white">
            No deliverables loaded yet
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#9CA3B4]">
            Analyze a client request on the 3-Way Review page to generate a deliverables checklist.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#161316]"
          >
            <ArrowLeft aria-hidden="true" className="h-4 w-4" />
            Go to 3-Way Review
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-[#9CA3B4]">
              {completedCount} of {result.deliverables.length} marked complete
            </span>
            <button
              type="button"
              onClick={copyChecklist}
              className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-[#161316] hover:bg-white/90"
            >
              {copied ? (
                <Check aria-hidden="true" className="h-3.5 w-3.5 text-emerald-700" />
              ) : (
                <ClipboardCopy aria-hidden="true" className="h-3.5 w-3.5" />
              )}
              {copied ? "Copied Checklist!" : "Copy Checklist"}
            </button>
          </div>

          <div className="space-y-2 rounded-2xl border border-white/10 bg-[#181622]/90 p-4">
            {result.deliverables.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-[#100F17] px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => toggleItem(item.id)}
                  aria-label={`Toggle ${item.title}`}
                  className={`flex h-5 w-5 shrink-0 cursor-pointer items-center justify-center rounded border ${
                    item.done
                      ? "border-[#48FFA4] bg-[#48FFA4] text-[#161316]"
                      : "border-white/25 bg-transparent"
                  }`}
                >
                  {item.done && <Check aria-hidden="true" className="h-3.5 w-3.5" />}
                </button>
                <input
                  type="text"
                  value={item.title}
                  onChange={(e) => updateTitle(item.id, e.target.value)}
                  className={`flex-1 bg-transparent text-xs focus:outline-none ${
                    item.done ? "text-[#9CA3B4] line-through" : "text-white"
                  }`}
                />
                <span
                  className={`shrink-0 rounded px-2 py-0.5 text-[10px] font-medium ${
                    item.status === "confirmed"
                      ? "border border-[#48FFA4]/30 bg-[#48FFA4]/10 text-[#48FFA4]"
                      : "border border-[#FF6E5B]/30 bg-[#FF6E5B]/10 text-[#FF8F80]"
                  }`}
                >
                  {item.status === "confirmed" ? "Confirmed" : "To be confirmed"}
                </span>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  aria-label="Remove deliverable"
                  className="cursor-pointer p-1.5 text-[#9CA3B4] hover:text-[#FF6E5B]"
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}

            <div className="flex gap-2 pt-2">
              <input
                type="text"
                value={newText}
                onChange={(e) => setNewText(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") addItem();
                }}
                aria-label="New deliverable title"
                placeholder="Add a deliverable item..."
                className="min-h-[44px] flex-1 rounded-xl border border-white/10 bg-[#100F17] px-3 py-2 text-xs text-white placeholder:text-[#9CA3B4] focus:border-[#4C4CC4]"
              />
              <button
                type="button"
                onClick={addItem}
                className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#161316] hover:bg-white/90"
              >
                <Plus aria-hidden="true" className="h-3.5 w-3.5" />
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
}
