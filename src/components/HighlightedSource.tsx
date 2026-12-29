"use client";

import React from "react";
import type { BriefItem } from "@/types/brief";

interface HighlightedSourceProps {
  originalText: string;
  confirmed: BriefItem[];
  unclear: BriefItem[];
  activeQuote: string | null;
}

interface TextSegment {
  text: string;
  kind: "plain" | "confirmed" | "unclear";
  label?: string;
}

export function HighlightedSource({
  originalText,
  confirmed,
  unclear,
  activeQuote,
}: HighlightedSourceProps) {
  const ranges: Array<{
    start: number;
    end: number;
    kind: "confirmed" | "unclear";
    label: string;
  }> = [];

  const addRanges = (items: BriefItem[], kind: "confirmed" | "unclear") => {
    for (const item of items) {
      if (!item.sourceQuote) continue;
      const idx = originalText.toLowerCase().indexOf(item.sourceQuote.toLowerCase());
      if (idx !== -1) {
        ranges.push({
          start: idx,
          end: idx + item.sourceQuote.length,
          kind,
          label: item.title,
        });
      }
    }
  };

  // Add unclear first or confirmed first; prefer shorter/specific unclear highlights on overlap
  addRanges(confirmed, "confirmed");
  addRanges(unclear, "unclear");

  ranges.sort((a, b) => a.start - b.start || (a.kind === "unclear" ? -1 : 1));

  // Merge non-overlapping segments
  const segments: TextSegment[] = [];
  let cursor = 0;

  for (const r of ranges) {
    if (r.start < cursor) continue;
    if (r.start > cursor) {
      segments.push({ text: originalText.slice(cursor, r.start), kind: "plain" });
    }
    segments.push({
      text: originalText.slice(r.start, r.end),
      kind: r.kind,
      label: r.label,
    });
    cursor = r.end;
  }

  if (cursor < originalText.length) {
    segments.push({ text: originalText.slice(cursor), kind: "plain" });
  }

  if (segments.length === 0) {
    segments.push({ text: originalText, kind: "plain" });
  }

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 text-sm leading-7 text-slate-800 whitespace-pre-wrap shadow-sm">
      {segments.map((seg, i) => {
        if (seg.kind === "plain") {
          return <span key={i}>{seg.text}</span>;
        }
        const isActive =
          activeQuote && seg.text.toLowerCase() === activeQuote.toLowerCase();
        const baseClasses =
          seg.kind === "confirmed"
            ? "bg-emerald-100/90 text-emerald-950 border-b-2 border-emerald-500"
            : "bg-amber-100/90 text-amber-950 border-b-2 border-amber-500";
        return (
          <mark
            key={i}
            title={`${seg.kind === "confirmed" ? "Confirmed" : "Unclear"}: ${seg.label || ""}`}
            className={`rounded px-1 py-0.5 transition-all ${baseClasses} ${
              isActive ? "ring-2 ring-slate-900 font-medium" : ""
            }`}
          >
            {seg.text}
          </mark>
        );
      })}
    </div>
  );
}
