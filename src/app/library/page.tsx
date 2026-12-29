"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArrowRight, Trash2 } from "lucide-react";
import type { BriefAnalysisResult } from "@/types/brief";
import { AppShell } from "@/components/AppShell";
import {
  loadActiveBrief,
  loadBriefLibrary,
  removeFromBriefLibrary,
  saveActiveBrief,
  saveActiveClient,
  type SavedBriefEntry,
} from "@/lib/briefSessionStore";

export default function BriefLibraryPage() {
  const router = useRouter();
  const [active, setActive] = useState<BriefAnalysisResult | null>(null);
  const [library, setLibrary] = useState<SavedBriefEntry[]>([]);
  const [clientFilter, setClientFilter] = useState<string>("all");

  useEffect(() => {
    setActive(loadActiveBrief());
    setLibrary(loadBriefLibrary());
  }, []);

  const clientNames = useMemo(() => {
    const unique = new Set<string>();
    library.forEach((item) => unique.add(item.clientName));
    return Array.from(unique);
  }, [library]);

  const groupedByClient = useMemo(() => {
    const filtered =
      clientFilter === "all"
        ? library
        : library.filter((item) => item.clientName === clientFilter);

    const groups = new Map<string, SavedBriefEntry[]>();
    for (const entry of filtered) {
      const list = groups.get(entry.clientName) || [];
      list.push(entry);
      groups.set(entry.clientName, list);
    }
    return Array.from(groups.entries());
  }, [library, clientFilter]);

  const handleOpen = (entry: SavedBriefEntry) => {
    saveActiveClient(entry.clientName);
    saveActiveBrief({ ...entry.result, clientName: entry.clientName });
    router.push("/");
  };

  const handleDelete = (id: string) => {
    setLibrary(removeFromBriefLibrary(id));
  };

  return (
    <AppShell
      title="Client Brief Library"
      subtitle="Saved brief reviews grouped by client."
      activeResult={active}
    >
      {library.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-white/[0.08] py-16 text-center">
          <Archive aria-hidden="true" className="h-8 w-8 text-[#9CA3B4]" strokeWidth={1.5} />
          <h2 className="mt-3 text-sm font-medium text-[#F4F4F5]">
            No saved briefs yet
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#9CA3B4]">
            Generate a brief review on the Review page and it will be organized here under its client.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Client Filter Bar */}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setClientFilter("all")}
              className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                clientFilter === "all"
                  ? "bg-[#F4F4F5] text-[#111113]"
                  : "border border-white/10 bg-[#17171A] text-[#9CA3B4] hover:text-[#F4F4F5]"
              }`}
            >
              All clients ({library.length})
            </button>
            {clientNames.map((name) => (
              <button
                key={name}
                type="button"
                onClick={() => setClientFilter(name)}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-medium transition-colors ${
                  clientFilter === name
                    ? "bg-[#F4F4F5] text-[#111113]"
                    : "border border-white/10 bg-[#17171A] text-[#9CA3B4] hover:text-[#F4F4F5]"
                }`}
              >
                {name}
              </button>
            ))}
          </div>

          {/* Grouped Client Sections */}
          {groupedByClient.map(([clientName, entries]) => (
            <section key={clientName} className="space-y-2.5">
              <div className="flex items-center justify-between border-b border-white/[0.08] pb-2">
                <h2 className="text-sm font-medium text-[#F4F4F5]">
                  {clientName}
                </h2>
                <span className="font-mono text-xs tabular-nums text-[#9CA3B4]">
                  {entries.length} {entries.length === 1 ? "brief" : "briefs"}
                </span>
              </div>

              <div className="space-y-2.5">
                {entries.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-col gap-3 rounded-xl border border-white/[0.08] bg-[#17171A] p-4 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-medium text-[#F4F4F5]">
                          {entry.result.draftBrief.projectTitle}
                        </h3>
                        <span className="font-mono text-xs text-emerald-400">
                          {entry.result.verificationStats.verifiedQuotes} quotes
                        </span>
                      </div>
                      <p className="line-clamp-2 text-xs text-[#9CA3B4]">
                        {entry.result.originalRequest}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpen(entry)}
                        className="inline-flex min-h-[36px] cursor-pointer items-center gap-1.5 rounded-lg bg-[#F4F4F5] px-3 py-1.5 text-xs font-medium text-[#111113] hover:bg-white"
                      >
                        Open
                        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(entry.id)}
                        aria-label="Delete saved brief"
                        className="flex min-h-[36px] min-w-[36px] cursor-pointer items-center justify-center rounded-lg border border-white/[0.08] bg-[#111113] text-[#9CA3B4] hover:text-rose-400"
                      >
                        <Trash2 aria-hidden="true" className="h-4 w-4" strokeWidth={1.5} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}
    </AppShell>
  );
}
