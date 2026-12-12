import { useEffect, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import { GitCompare } from "lucide-react";
import { api, ApiError } from "../api/client";
import { CitationCard } from "../components/CitationCard";
import { useToast } from "../context/ToastContext";
import type {
  CompareResponse,
  ComparisonFinding,
  DocumentItem,
} from "../types/api";

function FindingSection({
  title,
  items,
}: {
  title: string;
  items: ComparisonFinding[];
}) {
  return (
    <div className="glass-panel p-5 space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-sm">{title}</h3>
        <span className="rounded-full border border-white/[0.1] bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-mono text-[#22D3EE]">
          {items.length}
        </span>
      </div>
      {items.length === 0 ? (
        <p className="text-xs text-slate-400">
          None identified in retrieved passages.
        </p>
      ) : (
        <div className="space-y-3">
          {items.map((f, idx) => (
            <div key={`${f.title}-${idx}`} className="space-y-2 text-xs">
              <div className="font-semibold text-slate-900 dark:text-white">
                {f.title}
              </div>
              <p className="text-slate-600 dark:text-slate-300">
                {f.description}
              </p>
              {f.supporting_citations.map((c, cIdx) => (
                <CitationCard
                  key={`${f.title}-${c.passage_id}-${cIdx}`}
                  citation={c}
                />
              ))}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

type CategoryTab =
  | "all"
  | "similarities"
  | "differences"
  | "conflicts"
  | "missing";

export function ComparePage() {
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [focusTopic, setFocusTopic] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<CompareResponse | null>(null);
  const [activeTab, setActiveTab] = useState<CategoryTab>("all");
  const { notify } = useToast();

  useEffect(() => {
    api
      .listDocuments()
      .then((list) => setDocs(list.filter((d) => d.status === "completed")))
      .catch(() => setError("Failed to load processed documents."));
  }, []);

  const toggleDoc = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const handleCompare = async (e: FormEvent) => {
    e.preventDefault();
    if (selectedIds.length < 2) {
      setError("Select at least 2 processed documents to compare.");
      return;
    }
    setRunning(true);
    setError(null);
    try {
      const res = await api.compareDocuments({
        document_ids: selectedIds,
        focus_topic: focusTopic.trim() || undefined,
        save_as_report: true,
      });
      setResult(res);
      setActiveTab("all");
      notify("Document comparison completed and saved", "success");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Document comparison failed.",
      );
    } finally {
      setRunning(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel p-5">
        <h1 className="text-2xl font-bold tracking-tight">
          Document Comparison
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Select two or more processed documents to identify similarities,
          differences, conflicts, and missing information.
        </p>
      </div>

      <form onSubmit={handleCompare} className="glass-panel p-5 space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-semibold">
            Select Documents (minimum 2)
          </div>
          {docs.length === 0 ? (
            <p className="text-xs text-slate-400">
              Upload and process at least 2 documents first.
            </p>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {docs.map((d) => (
                <label
                  key={d.id}
                  className={`flex items-center gap-2.5 rounded-xl border p-3 text-xs cursor-pointer transition ${
                    selectedIds.includes(d.id)
                      ? "border-violet-400/50 bg-violet-500/15"
                      : "border-white/[0.08] bg-white/[0.03] hover:border-white/20"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedIds.includes(d.id)}
                    onChange={() => toggleDoc(d.id)}
                    className="accent-[#8B5CF6]"
                  />
                  <span className="truncate font-medium">
                    {d.original_filename}
                  </span>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-wrap gap-3">
          <input
            type="text"
            value={focusTopic}
            onChange={(e) => setFocusTopic(e.target.value)}
            placeholder="Optional focus topic (e.g., exam syllabus, SLA latency, contract clauses, site risks)..."
            className="glass-input flex-1 min-w-[240px] px-3.5 py-2 text-sm"
          />
          <button
            type="submit"
            disabled={running || selectedIds.length < 2}
            className="glass-button-primary px-5 py-2 text-sm"
          >
            <GitCompare className="h-4 w-4" />
            {running ? "Comparing..." : "Compare Documents"}
          </button>
        </div>
      </form>

      {error && (
        <div className="glass-panel border-rose-500/30 p-3 text-xs text-[#F43F5E]">
          {error}
        </div>
      )}

      {result && (
        <div className="space-y-5 animate-fade-slide">
          <div className="flex flex-wrap gap-2">
            {(
              [
                [
                  "all",
                  `All (${result.similarities.length + result.differences.length + result.conflicts.length + result.missing_information.length})`,
                ],
                [
                  "similarities",
                  `Similarities (${result.similarities.length})`,
                ],
                ["differences", `Differences (${result.differences.length})`],
                ["conflicts", `Conflicts (${result.conflicts.length})`],
                ["missing", `Missing (${result.missing_information.length})`],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setActiveTab(key)}
                className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                  activeTab === key
                    ? "glass-button-primary"
                    : "glass-button-secondary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {(activeTab === "all" || activeTab === "similarities") && (
              <FindingSection
                title="Similarities"
                items={result.similarities}
              />
            )}
            {(activeTab === "all" || activeTab === "differences") && (
              <FindingSection title="Differences" items={result.differences} />
            )}
            {(activeTab === "all" || activeTab === "conflicts") && (
              <FindingSection
                title="Potential Conflicts"
                items={result.conflicts}
              />
            )}
            {(activeTab === "all" || activeTab === "missing") && (
              <FindingSection
                title="Missing Information"
                items={result.missing_information}
              />
            )}
          </div>

          <div className="glass-panel p-6 space-y-2">
            <div className="text-xs font-mono uppercase text-[#22D3EE]">
              Synthesized Comparison Report
            </div>
            <div className="prose-documind">
              <ReactMarkdown>{result.markdown_report}</ReactMarkdown>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
