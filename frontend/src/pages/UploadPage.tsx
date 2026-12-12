import { useEffect, useState, type ChangeEvent, type DragEvent } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  FilePlus2,
  FileUp,
  Loader2,
  Sparkles,
  Trash2,
  XCircle,
} from "lucide-react";
import { api, ApiError } from "../api/client";
import { useProjects } from "../context/ProjectContext";
import { useToast } from "../context/ToastContext";
import type { BackgroundJobItem, DocumentItem } from "../types/api";

interface TrackedUpload {
  document: DocumentItem;
  job: BackgroundJobItem | null;
}

function buildValidSamplePdfFile(): File {
  const text =
    "DocuMind Sample Site Inspection Brief: Tower B facade glazing is lagging by 6 days. Concrete curing passed 42 MPa. Rebar bulk order saved 85000 AED.";
  const stream = `BT /F1 11 Tf 50 720 Td (${text}) Tj ET`;
  const objects = [
    "1 0 obj << /Type /Catalog /Pages 2 0 R >> endobj",
    "2 0 obj << /Type /Pages /Kids [3 0 R] /Count 1 >> endobj",
    "3 0 obj << /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >> endobj",
    `4 0 obj << /Length ${stream.length} >> stream\n${stream}\nendstream endobj`,
    "5 0 obj << /Type /Font /Subtype /Type1 /BaseFont /Helvetica >> endobj",
  ];
  let body = "%PDF-1.4\n";
  const offsets: number[] = [0];
  for (const obj of objects) {
    offsets.push(body.length);
    body += `${obj}\n`;
  }
  const xrefPos = body.length;
  body += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`;
  for (let i = 1; i < offsets.length; i++) {
    body += `${String(offsets[i]).padStart(10, "0")} 00000 n \n`;
  }
  body += `trailer << /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`;
  return new File([body], "sample_site_inspection.pdf", {
    type: "application/pdf",
  });
}

const STAGE_LABELS = ["Uploaded", "Queued", "Processing", "Processed"];

function getStageIndex(
  doc: DocumentItem,
  job: BackgroundJobItem | null,
): number {
  if (doc.status === "completed") return 3;
  const pct = job?.progress_pct ?? 0;
  if (pct >= 45 || doc.status === "processing") return 2;
  if (job?.status === "queued" || doc.status === "pending") return 1;
  return 0;
}

export function UploadPage() {
  const { projects, selectedProjectId } = useProjects();
  const [targetProjectId, setTargetProjectId] = useState<string>(
    selectedProjectId ?? "",
  );
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tracked, setTracked] = useState<TrackedUpload[]>([]);
  const { notify } = useToast();

  useEffect(() => {
    if (selectedProjectId) setTargetProjectId(selectedProjectId);
  }, [selectedProjectId]);

  const addFiles = (incoming: FileList | null) => {
    if (!incoming) return;
    setError(null);
    const list = Array.from(incoming);
    setSelectedFiles((prev) => [...prev, ...list].slice(0, 10));
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragActive(false);
    addFiles(e.dataTransfer.files);
  };

  const handleFileInput = (e: ChangeEvent<HTMLInputElement>) => {
    addFiles(e.target.files);
    e.target.value = "";
  };

  const handleLoadSample = () => {
    const sample = buildValidSamplePdfFile();
    setSelectedFiles((prev) => [...prev, sample].slice(0, 10));
    notify("Added sample_site_inspection.pdf to upload queue", "info");
  };

  const handleUpload = async () => {
    if (selectedFiles.length === 0) return;
    setUploading(true);
    setError(null);
    try {
      const res = await api.uploadDocuments(
        selectedFiles,
        targetProjectId || null,
      );
      const initial: TrackedUpload[] = res.uploaded.map((item) => ({
        document: item.document,
        job: {
          id: item.job_id,
          document_id: item.document.id,
          job_type: `${item.document.file_format}_ingestion`,
          status: "queued",
          progress_pct: 0,
          result_summary: null,
          error_message: null,
          started_at: null,
          completed_at: null,
          created_at: new Date().toISOString(),
        },
      }));
      setTracked((prev) => [...initial, ...prev]);
      setSelectedFiles([]);
      notify(
        `Queued ${res.count} document(s) for background ingestion`,
        "success",
      );
    } catch (err) {
      const msg = err instanceof ApiError ? err.message : "Upload failed.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setUploading(false);
    }
  };

  useEffect(() => {
    const active = tracked.filter(
      (t) =>
        t.document.status === "pending" || t.document.status === "processing",
    );
    if (active.length === 0) return;

    const timer = window.setInterval(async () => {
      const updated = await Promise.all(
        tracked.map(async (item) => {
          if (
            item.document.status === "completed" ||
            item.document.status === "failed"
          ) {
            return item;
          }
          try {
            const [doc, job] = await Promise.all([
              api.getDocument(item.document.id),
              item.job ? api.getJob(item.job.id) : Promise.resolve(null),
            ]);
            if (doc.status === "completed") {
              notify(
                `${doc.original_filename} processed and indexed`,
                "success",
              );
            }
            return { document: doc, job };
          } catch {
            return item;
          }
        }),
      );
      setTracked(updated);
    }, 2000);

    return () => window.clearInterval(timer);
  }, [tracked, notify]);

  return (
    <div className="space-y-6">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-[#22D3EE] mb-1">
            <Sparkles className="h-3.5 w-3.5" /> Multi-Format Ingestion Engine
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            Document Intelligence Center
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
            Ingest PDF, DOCX, and XLSX documents with magic-byte validation, OCR
            detection, vector indexing, and automated risk extraction.
          </p>
        </div>
        <button
          type="button"
          onClick={handleLoadSample}
          className="glass-button-secondary px-4 py-2 text-xs"
        >
          <FilePlus2 className="h-4 w-4 text-[#22D3EE]" />
          Load Sample Site PDF
        </button>
      </div>

      {/* Format & Project Scope Bar */}
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="text-slate-400 font-medium">Supported Formats:</span>
          <span className="rounded-lg border border-violet-400/25 bg-violet-500/15 text-[#A78BFA] px-2.5 py-0.5 font-mono">
            PDF (+OCR)
          </span>
          <span className="rounded-lg border border-cyan-400/25 bg-cyan-500/15 text-[#22D3EE] px-2.5 py-0.5 font-mono">
            DOCX
          </span>
          <span className="rounded-lg border border-emerald-400/25 bg-emerald-500/15 text-[#34D399] px-2.5 py-0.5 font-mono">
            XLSX
          </span>
          <span className="text-slate-400">· Max 10 files / 50 MB each</span>
        </div>

        <div className="flex items-center gap-2 text-xs">
          <label htmlFor="targetProject" className="text-slate-400 font-medium">
            Assign to Project:
          </label>
          <select
            id="targetProject"
            value={targetProjectId}
            onChange={(e) => setTargetProjectId(e.target.value)}
            className="glass-input px-3 py-1.5 text-xs font-medium"
          >
            <option value="">Unassigned (Personal Workspace)</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.code} — {p.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Frosted Glass Dropzone */}
      <motion.div
        whileHover={{ scale: 1.004 }}
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={handleDrop}
        className={`glass-card relative overflow-hidden border-2 border-dashed p-10 text-center space-y-4 transition-all ${
          dragActive
            ? "border-[#22D3EE] bg-cyan-500/10 shadow-cyan-glow"
            : "border-white/[0.15] hover:border-violet-400/50"
        }`}
      >
        <div
          className="pointer-events-none absolute inset-0 bg-gradient-to-br from-violet-500/10 via-transparent to-cyan-500/10"
          aria-hidden="true"
        />
        <div className="relative z-10 space-y-4">
          <div className="h-14 w-14 rounded-2xl bg-gradient-to-br from-violet-500/25 to-cyan-500/25 border border-white/15 text-[#22D3EE] mx-auto flex items-center justify-center shadow-glass">
            <FileUp className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold">
              {dragActive
                ? "Drop files to stage for ingestion"
                : "Drag and drop PDF, DOCX, or XLSX files"}
            </p>
            <p className="text-xs text-slate-400">
              Binary headers validated · Scanned PDFs routed to OCR when
              available
            </p>
          </div>
          <label className="glass-button-primary inline-flex cursor-pointer px-5 py-2.5 text-xs">
            Select Documents
            <input
              type="file"
              accept=".pdf,.docx,.xlsx,application/pdf"
              multiple
              onChange={handleFileInput}
              className="hidden"
            />
          </label>
        </div>
      </motion.div>

      {error && (
        <div
          role="alert"
          className="glass-panel border-rose-500/30 p-3.5 text-xs text-[#F43F5E]"
        >
          {error}
        </div>
      )}

      {selectedFiles.length > 0 && (
        <div className="glass-panel p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">
              Staged Queue ({selectedFiles.length})
            </h2>
            <button
              type="button"
              onClick={() => void handleUpload()}
              disabled={uploading}
              className="glass-button-primary px-4 py-2 text-xs"
            >
              {uploading ? "Uploading..." : "Start Ingestion"}
            </button>
          </div>
          <ul className="divide-y divide-white/[0.06] text-xs">
            {selectedFiles.map((file, idx) => (
              <li
                key={`${file.name}-${idx}`}
                className="py-2.5 flex items-center justify-between"
              >
                <span>
                  {file.name}{" "}
                  <span className="text-slate-400 font-mono">
                    ({(file.size / 1024).toFixed(1)} KB)
                  </span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setSelectedFiles((prev) =>
                      prev.filter((_, itemIdx) => itemIdx !== idx),
                    )
                  }
                  className="text-slate-400 hover:text-[#F43F5E] transition"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tracked.length > 0 && (
        <div className="glass-panel p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Processing Queue</h2>
            <Link
              to="/documents"
              className="inline-flex items-center gap-1 text-xs font-medium text-[#22D3EE] hover:underline"
            >
              Open Document Library <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-3">
            {tracked.map(({ document, job }) => {
              const activeStage = getStageIndex(document, job);
              const pct =
                document.status === "completed"
                  ? 100
                  : (job?.progress_pct ?? 10);

              return (
                <div
                  key={document.id}
                  className="rounded-2xl border border-white/[0.08] bg-[#080B16]/65 p-4 space-y-3 text-xs"
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <Link
                        to={`/documents/${document.id}`}
                        className="block font-semibold text-sm truncate hover:text-[#22D3EE]"
                      >
                        {document.original_filename}
                      </Link>
                      <div className="text-slate-400 mt-0.5">
                        {job?.result_summary ||
                          document.error_message ||
                          `Status: ${document.status} (${pct}%)`}
                      </div>
                    </div>
                    <div className="shrink-0 flex items-center gap-2">
                      {document.status === "completed" ? (
                        <>
                          <span className="inline-flex items-center gap-1 text-[#22C55E] font-semibold">
                            <CheckCircle2 className="h-4 w-4" /> Processed
                          </span>
                          <Link
                            to={`/documents/${document.id}`}
                            className="glass-button-secondary px-2.5 py-1 text-xs"
                          >
                            Inspect
                          </Link>
                        </>
                      ) : document.status === "failed" ? (
                        <span className="inline-flex items-center gap-1 text-[#F43F5E] font-semibold">
                          <XCircle className="h-4 w-4" /> Failed
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[#F59E0B] font-semibold">
                          <Loader2 className="h-4 w-4 animate-spin" />{" "}
                          Processing
                        </span>
                      )}
                    </div>
                  </div>

                  {document.status !== "failed" && (
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-full rounded-full bg-white/[0.08] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#22D3EE] transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="grid grid-cols-4 gap-1 text-[11px]">
                        {STAGE_LABELS.map((label, idx) => (
                          <span
                            key={label}
                            className={
                              idx <= activeStage
                                ? "font-medium text-[#22D3EE]"
                                : "text-slate-500"
                            }
                          >
                            {idx <= activeStage ? "● " : "○ "}
                            {label}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
