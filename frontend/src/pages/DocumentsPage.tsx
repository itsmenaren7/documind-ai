import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowUpDown, Eye, FileText, Search, Trash2 } from "lucide-react";
import { api, ApiError } from "../api/client";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { useProjects } from "../context/ProjectContext";
import { useToast } from "../context/ToastContext";
import type { DocumentItem } from "../types/api";

const PAGE_SIZE = 10;

export function DocumentsPage() {
  const { projects, selectedProjectId } = useProjects();
  const { notify } = useToast();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [formatFilter, setFormatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortBy, setSortBy] = useState("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);

  const fetchDocs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await api.listDocuments({
        project_id: selectedProjectId,
        file_format: formatFilter,
        status: statusFilter,
        search: query,
        sort_by: sortBy,
        sort_dir: sortDir,
        limit: 200,
      });
      setDocs(list);
      setPage(1);
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load documents.",
      );
    } finally {
      setLoading(false);
    }
  }, [selectedProjectId, formatFilter, statusFilter, query, sortBy, sortDir]);

  useEffect(() => {
    void fetchDocs();
  }, [fetchDocs]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.deleteDocument(deleteTarget.id);
      setDocs((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      notify(`Deleted ${deleteTarget.original_filename}`, "info");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to delete document.",
      );
    } finally {
      setDeleteTarget(null);
    }
  };

  const toggleSort = (col: string) => {
    if (sortBy === col) {
      setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    } else {
      setSortBy(col);
      setSortDir("desc");
    }
  };

  const totalPages = Math.max(1, Math.ceil(docs.length / PAGE_SIZE));
  const pagedDocs = docs.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const projectMap = Object.fromEntries(projects.map((p) => [p.id, p.name]));

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete Document"
        message={`Permanently delete "${deleteTarget?.original_filename}" and all associated chunks and embeddings?`}
        confirmLabel="Delete Permanently"
        destructive
        onConfirm={() => void confirmDelete()}
        onCancel={() => setDeleteTarget(null)}
      />

      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Document Library
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Search, filter, sort, and inspect processed enterprise documents.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/compare" className="glass-button-secondary px-3.5 py-2 text-xs">
            Compare Docs
          </Link>
          <Link to="/upload" className="glass-button-primary px-4 py-2 text-xs">
            Ingest Documents
          </Link>
        </div>
      </div>

      {/* Filters Bar */}
      <div className="glass-panel p-4 flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-4 w-4 absolute left-3 top-2.5 text-[#22D3EE]" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by filename..."
            className="glass-input w-full pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select
          aria-label="Filter by format"
          value={formatFilter}
          onChange={(e) => setFormatFilter(e.target.value)}
          className="glass-input px-3 py-2 text-xs"
        >
          <option value="all">All Formats</option>
          <option value="pdf">PDF</option>
          <option value="docx">DOCX</option>
          <option value="xlsx">XLSX</option>
        </select>
        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="glass-input px-3 py-2 text-xs"
        >
          <option value="all">All Statuses</option>
          <option value="completed">Processed</option>
          <option value="processing">Processing</option>
          <option value="pending">Queued</option>
          <option value="failed">Failed</option>
        </select>
      </div>

      {error && (
        <div className="glass-panel border-rose-500/30 p-3 text-xs text-[#F43F5E]">
          {error}
        </div>
      )}

      <div className="glass-panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] bg-white/[0.03] text-slate-400">
              <tr>
                <th className="px-3.5 py-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort("name")}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Document <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 font-semibold">Format</th>
                <th className="hidden lg:table-cell px-3 py-3 font-semibold">
                  Project
                </th>
                <th className="px-3 py-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort("pages")}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Pages / Chunks <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="hidden xl:table-cell px-3 py-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort("size")}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Size <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3 py-3 font-semibold">Status</th>
                <th className="px-3 py-3 font-semibold">
                  <button
                    type="button"
                    onClick={() => toggleSort("created_at")}
                    className="inline-flex items-center gap-1 hover:text-white"
                  >
                    Uploaded <ArrowUpDown className="h-3 w-3" />
                  </button>
                </th>
                <th className="px-3.5 py-3 font-semibold text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {loading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-8 text-center text-slate-400"
                  >
                    Loading documents...
                  </td>
                </tr>
              ) : pagedDocs.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="px-4 py-10 text-center text-slate-400"
                  >
                    No documents match your active filters.
                  </td>
                </tr>
              ) : (
                pagedDocs.map((doc) => (
                  <tr
                    key={doc.id}
                    className="hover:bg-white/[0.04] transition"
                  >
                    <td className="px-3.5 py-3 font-medium">
                      <Link
                        to={`/documents/${doc.id}`}
                        className="inline-flex items-center gap-2 hover:text-[#22D3EE]"
                      >
                        <FileText className="h-4 w-4 text-[#8B5CF6] shrink-0" />
                        <span className="truncate max-w-[200px]">
                          {doc.original_filename}
                        </span>
                      </Link>
                    </td>
                    <td className="px-3 py-3 font-mono uppercase text-[11px] text-[#22D3EE]">
                      {doc.file_format}
                    </td>
                    <td className="hidden lg:table-cell px-3 py-3 text-slate-400 truncate max-w-[140px]">
                      {doc.project_id
                        ? (projectMap[doc.project_id] ?? "Project")
                        : "—"}
                    </td>
                    <td className="px-3 py-3 font-mono">
                      {doc.page_count}p / {doc.chunk_count}c
                    </td>
                    <td className="hidden xl:table-cell px-3 py-3 font-mono">
                      {(doc.file_size_bytes / 1024).toFixed(1)} KB
                    </td>
                    <td className="px-3 py-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium capitalize border ${
                          doc.status === "completed"
                            ? "bg-emerald-500/15 border-emerald-400/30 text-[#22C55E]"
                            : doc.status === "failed"
                              ? "bg-rose-500/15 border-rose-400/30 text-[#F43F5E]"
                              : "bg-amber-500/15 border-amber-400/30 text-[#F59E0B]"
                        }`}
                      >
                        {doc.status === "completed" ? "Processed" : doc.status}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-slate-400 font-mono">
                      {new Date(doc.created_at).toLocaleDateString()}
                    </td>
                    <td className="px-3.5 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          to={`/documents/${doc.id}`}
                          className="glass-button-secondary px-2.5 py-1 text-xs"
                        >
                          <Eye className="h-3.5 w-3.5 text-[#22D3EE]" /> Details
                        </Link>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(doc)}
                          aria-label={`Delete ${doc.original_filename}`}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#F43F5E] hover:bg-rose-500/10 transition"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-white/[0.07] flex items-center justify-between text-xs text-slate-400">
          <span>
            Showing {pagedDocs.length} of {docs.length} document(s)
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="glass-button-secondary px-3 py-1 disabled:opacity-40"
            >
              Prev
            </button>
            <span className="font-mono">
              {page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="glass-button-secondary px-3 py-1 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
