import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Copy,
  FileText,
  Sparkles,
} from "lucide-react";
import { api, ApiError } from "../api/client";
import { useToast } from "../context/ToastContext";
import type { DocumentChunkItem, DocumentItem } from "../types/api";

export function DocumentDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { notify } = useToast();
  const [doc, setDoc] = useState<DocumentItem | null>(null);
  const [chunks, setChunks] = useState<DocumentChunkItem[]>([]);
  const [related, setRelated] = useState<DocumentItem[]>([]);
  const [pageFilter, setPageFilter] = useState<number | "all">("all");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    Promise.all([
      api.getDocument(id),
      api.getDocumentChunks(id),
      api.listDocuments(),
    ])
      .then(([d, ch, all]) => {
        setDoc(d);
        setChunks(ch);
        setRelated(all.filter((other) => other.id !== d.id).slice(0, 4));
      })
      .catch((err) =>
        setError(err instanceof ApiError ? err.message : "Document not found."),
      )
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="glass-panel p-6 text-sm text-slate-400">
        Loading document inspection view...
      </div>
    );
  }

  if (error || !doc) {
    return (
      <div className="glass-panel border-rose-500/30 p-5 text-sm text-[#F43F5E]">
        {error ?? "Document unavailable."}
      </div>
    );
  }

  const pages = Array.from(new Set(chunks.map((c) => c.page_number))).sort(
    (a, b) => a - b,
  );
  const filteredChunks = chunks.filter((c) => {
    const pOk = pageFilter === "all" || c.page_number === pageFilter;
    const tOk =
      !search.trim() || c.content.toLowerCase().includes(search.toLowerCase());
    return pOk && tOk;
  });

  const copyChecksum = async () => {
    try {
      await navigator.clipboard.writeText(doc.sha256_hash);
      notify("SHA-256 checksum copied", "success");
    } catch {
      notify("Clipboard unavailable", "info");
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Link to="/documents" className="glass-button-secondary p-2">
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {doc.original_filename}
            </h1>
            <p className="text-xs text-slate-400">
              Format:{" "}
              <span className="font-mono text-[#22D3EE]">
                {doc.file_format.toUpperCase()}
              </span>{" "}
              · {doc.page_count} page(s) · {doc.chunk_count} chunk(s)
            </p>
          </div>
        </div>

        <Link
          to={`/research?q=${encodeURIComponent(`Summarize key findings in ${doc.original_filename}`)}`}
          className="glass-button-primary px-4 py-2 text-xs"
        >
          <Sparkles className="h-3.5 w-3.5" /> Query in AI Assistant
        </Link>
      </div>

      {/* Metadata & Embedding Status */}
      <div className="grid md:grid-cols-4 gap-4 text-xs">
        <div className="glass-card p-4 space-y-1.5">
          <div className="text-slate-400">Processing &amp; Embedding</div>
          <div className="font-semibold flex items-center gap-1.5 text-[#22C55E]">
            <CheckCircle2 className="h-4 w-4" /> {doc.status.toUpperCase()}
          </div>
          <div className="text-[11px] text-slate-400 font-mono">
            {String(doc.metadata_json.embedding_model ?? "vector-indexed")}
          </div>
        </div>

        <div className="glass-card p-4 space-y-1.5">
          <div className="text-slate-400">OCR &amp; Scan Status</div>
          <div className="font-semibold">
            {doc.is_scanned
              ? doc.ocr_applied
                ? "Scanned + OCR Applied"
                : "Scanned"
              : "Digital Text"}
          </div>
          <div className="text-[11px] text-slate-400">
            Risks flagged:{" "}
            <strong className="text-[#F59E0B]">
              {String(doc.metadata_json.risks_detected ?? 0)}
            </strong>
          </div>
        </div>

        <div className="glass-card p-4 space-y-1.5">
          <div className="text-slate-400">Integrity Checksum</div>
          <button
            type="button"
            onClick={() => void copyChecksum()}
            className="inline-flex items-center gap-1 font-mono text-[11px] text-[#22D3EE] hover:underline"
          >
            <Copy className="h-3 w-3" /> {doc.sha256_hash.slice(0, 18)}...
          </button>
          <div className="text-[11px] text-slate-400">
            {(doc.file_size_bytes / 1024).toFixed(1)} KB
          </div>
        </div>

        <div className="glass-card p-4 space-y-1.5">
          <div className="text-slate-400">Timestamps</div>
          <div className="font-mono text-[11px]">
            Created: {new Date(doc.created_at).toLocaleString()}
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Updated: {new Date(doc.updated_at).toLocaleString()}
          </div>
        </div>
      </div>

      {/* Extracted Chunks + Related Documents */}
      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 glass-panel p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-semibold">
              Extracted Text &amp; Chunks ({filteredChunks.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search extracted text..."
                className="glass-input px-3 py-1.5 text-xs"
              />
              <select
                aria-label="Filter by page"
                value={pageFilter}
                onChange={(e) =>
                  setPageFilter(
                    e.target.value === "all" ? "all" : Number(e.target.value),
                  )
                }
                className="glass-input px-2.5 py-1.5 text-xs"
              >
                <option value="all">All Pages</option>
                {pages.map((p) => (
                  <option key={p} value={p}>
                    Page {p}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-3 max-h-[540px] overflow-y-auto pr-1">
            {filteredChunks.map((c) => (
              <div
                key={c.id}
                className="rounded-xl border border-white/[0.08] bg-[#080B16]/70 p-4 text-xs space-y-2"
              >
                <div className="flex justify-between font-mono text-[11px] text-[#22D3EE]">
                  <span>
                    Chunk #{c.chunk_index} · Page {c.page_number}
                  </span>
                  <span className="text-slate-400">
                    chars {c.char_start}–{c.char_end} (~{c.token_estimate}{" "}
                    tokens)
                  </span>
                </div>
                <p className="text-slate-200 whitespace-pre-wrap leading-relaxed">
                  {c.content}
                </p>
              </div>
            ))}
          </div>
        </div>

        <aside className="lg:col-span-4 glass-panel p-5 space-y-3 h-fit">
          <h2 className="text-sm font-semibold">Related Documents</h2>
          {related.length === 0 ? (
            <p className="text-xs text-slate-400">
              No other documents uploaded yet.
            </p>
          ) : (
            <ul className="space-y-2">
              {related.map((r) => (
                <li key={r.id}>
                  <Link
                    to={`/documents/${r.id}`}
                    className="flex items-center gap-2.5 rounded-xl border border-white/[0.08] bg-white/[0.03] p-3 text-xs hover:border-violet-400/50 transition"
                  >
                    <FileText className="h-4 w-4 text-[#8B5CF6] shrink-0" />
                    <div className="min-w-0">
                      <div className="font-medium truncate">
                        {r.original_filename}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400">
                        {r.file_format.toUpperCase()} · {r.page_count}p
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </aside>
      </div>
    </div>
  );
}
