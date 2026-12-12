import { useState } from "react";
import { motion } from "framer-motion";
import { ChevronDown, ChevronUp, Copy, FileText } from "lucide-react";
import { useToast } from "../context/ToastContext";
import type { CitationItem } from "../types/api";

export function CitationCard({
  citation,
  highlighted = false,
  defaultExpanded = false,
}: {
  citation: CitationItem;
  highlighted?: boolean;
  defaultExpanded?: boolean;
}) {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const { notify } = useToast();
  const simPct = Math.round(citation.retrieval_similarity * 100);

  const copyExcerpt = async () => {
    try {
      await navigator.clipboard.writeText(
        `[${citation.passage_id}] ${citation.document_name} (Page ${citation.page_number}): ${citation.excerpt}`,
      );
      notify(
        `Copied citation [${citation.passage_id}] to clipboard`,
        "success",
      );
    } catch {
      notify("Clipboard unavailable in this context", "info");
    }
  };

  return (
    <motion.div
      layout
      className={`rounded-xl border p-3.5 text-xs backdrop-blur-xl transition-all duration-200 ${
        highlighted
          ? "border-cyan-400/50 bg-cyan-500/10 dark:bg-violet-950/40 ring-2 ring-cyan-400/25 shadow-cyan-glow"
          : "border-slate-200/80 dark:border-white/[0.08] bg-white/60 dark:bg-white/[0.03] hover:border-violet-400/40"
      }`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="inline-flex items-center rounded-md bg-gradient-to-r from-violet-500 to-cyan-500 px-1.5 py-0.5 font-mono font-semibold text-white shadow-sm">
            {citation.passage_id}
          </span>
          <FileText className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
          <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
            {citation.document_name}
          </span>
          <span className="rounded-md border border-slate-200 dark:border-white/[0.08] bg-white/50 dark:bg-white/[0.05] px-1.5 py-0.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 shrink-0">
            Page {citation.page_number}
          </span>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <div
            title="Vector cosine similarity (retrieval proximity, not guaranteed factual confidence)"
            className="flex items-center gap-1.5"
          >
            <div className="w-14 h-1.5 rounded-full bg-slate-200 dark:bg-white/[0.08] overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#22D3EE] to-[#34D399]"
                style={{ width: `${Math.max(8, simPct)}%` }}
              />
            </div>
            <span className="text-[11px] font-mono font-medium text-slate-700 dark:text-slate-300">
              {simPct}% match
            </span>
          </div>

          <button
            type="button"
            onClick={() => void copyExcerpt()}
            title="Copy citation"
            className="p-1 rounded-lg hover:bg-white/10 text-slate-500 dark:text-slate-400 hover:text-slate-200 transition"
          >
            <Copy className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[#8B5CF6] dark:text-[#22D3EE] font-medium hover:underline"
          >
            {expanded ? "Hide" : "Passage"}
            {expanded ? (
              <ChevronUp className="h-3.5 w-3.5" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {expanded && (
        <p className="mt-2.5 animate-fade-slide rounded-xl bg-white/80 dark:bg-[#080B16]/80 p-3 text-slate-700 dark:text-slate-300 border border-slate-200/80 dark:border-white/[0.08] leading-relaxed">
          {citation.excerpt}
        </p>
      )}
    </motion.div>
  );
}
