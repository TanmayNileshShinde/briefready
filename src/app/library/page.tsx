"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Archive, ArrowRight, Trash2 } from "lucide-react";
import type { BriefAnalysisResult } from "@/types/brief";
import { AppShell } from "@/components/AppShell";
import {
  loadActiveBrief,
  loadBriefLibrary,
  removeFromBriefLibrary,
  saveActiveBrief,
  type SavedBriefEntry,
} from "@/lib/briefSessionStore";

export default function BriefLibraryPage() {
  const router = useRouter();
  const [active, setActive] = useState<BriefAnalysisResult | null>(null);
  const [library, setLibrary] = useState<SavedBriefEntry[]>([]);

  useEffect(() => {
    setActive(loadActiveBrief());
    setLibrary(loadBriefLibrary());
  }, []);

  const handleOpen = (entry: SavedBriefEntry) => {
    saveActiveBrief(entry.result);
    router.push("/");
  };

  const handleDelete = (id: string) => {
    setLibrary(removeFromBriefLibrary(id));
  };

  return (
    <AppShell
      title="Brief Library"
      subtitle="Saved brief reviews stored locally in your browser. Re-open any review in the studio."
      activeResult={active}
    >
      {library.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-16 text-center">
          <Archive aria-hidden="true" className="h-10 w-10 text-[#9CA3B4]" />
          <h2 className="mt-3 text-base font-semibold text-white">
            No saved briefs yet
          </h2>
          <p className="mt-1 max-w-sm text-xs text-[#9CA3B4]">
            Every brief review you generate on the 3-Way Review page is automatically saved here for quick reference.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {library.map((entry) => (
            <div
              key={entry.id}
              className="flex flex-col gap-3 rounded-2xl border border-white/10 bg-[#181622]/90 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate text-sm font-semibold text-white">
                    {entry.result.draftBrief.projectTitle}
                  </h3>
                  <span className="rounded-full border border-[#48FFA4]/30 bg-[#48FFA4]/10 px-2 py-0.5 text-[10px] font-medium text-[#48FFA4]">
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
                  className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-semibold text-[#161316] hover:bg-white/90"
                >
                  Open
                  <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => handleDelete(entry.id)}
                  aria-label="Delete saved brief"
                  className="flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-xl border border-white/10 bg-white/5 text-[#9CA3B4] hover:text-[#FF6E5B]"
                >
                  <Trash2 aria-hidden="true" className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </AppShell>
  );
}
