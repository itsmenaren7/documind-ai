import { useEffect, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import { Download, FileCheck2 } from "lucide-react";
import { api, ApiError } from "../api/client";
import { useProjects } from "../context/ProjectContext";
import { useToast } from "../context/ToastContext";
import type { DocumentItem, ReportItem } from "../types/api";

const REPORT_TYPES = [
  {
    value: "project_intelligence",
    label: "Project Intelligence Report",
    needsDocs: true,
  },
  {
    value: "document_processing",
    label: "Document Processing Report",
    needsDocs: false,
  },
  { value: "security_audit", label: "Security Audit Report", needsDocs: false },
  {
    value: "risk_assessment",
    label: "Risk Assessment Report",
    needsDocs: false,
  },
  { value: "ai_activity", label: "AI Activity Report", needsDocs: false },
  { value: "executive_summary", label: "Executive Summary", needsDocs: true },
  {
    value: "risk_inconsistency",
    label: "Risk & Inconsistency Brief",
    needsDocs: true,
  },
  {
    value: "detailed_research",
    label: "Detailed Research Summary",
    needsDocs: true,
  },
  { value: "key_findings", label: "Important Findings", needsDocs: true },
  {
    value: "key_extraction",
    label: "Key Information Extraction",
    needsDocs: true,
  },
  { value: "qa_report", label: "Question & Answer Report", needsDocs: true },
];

export function ReportsPage() {
  const { projects, selectedProjectId } = useProjects();
  const { notify } = useToast();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [reports, setReports] = useState<ReportItem[]>([]);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [reportType, setReportType] = useState("project_intelligence");
  const [projectScope, setProjectScope] = useState<string>(
    selectedProjectId ?? "",
  );
  const [title, setTitle] = useState("");
  const [customFocus, setCustomFocus] = useState("");
  const [activeReport, setActiveReport] = useState<ReportItem | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (selectedProjectId) setProjectScope(selectedProjectId);
  }, [selectedProjectId]);

  useEffect(() => {
    const load = async () => {
      try {
        const [docList, repList] = await Promise.all([
          api.listDocuments({
            project_id: projectScope || null,
            status: "completed",
          }),
          api.listReports(projectScope || null),
        ]);
        setDocs(docList);
        setReports(repList);
        if (repList.length > 0) setActiveReport(repList[0]);
      } catch {
        setError("Failed to load reports data.");
      }
    };
    void load();
  }, [projectScope]);

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const selectedMeta = REPORT_TYPES.find((r) => r.value === reportType);

  const handleGenerate = async (e: FormEvent) => {
    e.preventDefault();
    if (
      selectedMeta?.needsDocs &&
      selectedDocIds.length === 0 &&
      !projectScope
    ) {
      setError("Select at least one processed document or project.");
      return;
    }
    setGenerating(true);
    setError(null);
    try {
      const created = await api.generateReport({
        report_type: reportType,
        document_ids: selectedDocIds,
        project_id: projectScope || null,
        title: title.trim() || undefined,
        custom_focus: customFocus.trim() || undefined,
      });
      setReports((prev) => [created, ...prev]);
      setActiveReport(created);
      setTitle("");
      notify("Report generated successfully", "success");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Report generation failed.",
      );
    } finally {
      setGenerating(false);
    }
  };

  const handleDownload = async (
    report: ReportItem,
    format: "pdf" | "csv" | "markdown" | "json",
  ) => {
    try {
      const blob = await api.exportReportBlob(report.id, format);
      const ext =
        format === "markdown"
          ? "md"
          : format === "json"
            ? "json"
            : format === "csv"
              ? "csv"
              : "pdf";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `documind_report_${report.id}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      notify(`Exported ${ext.toUpperCase()} report`, "success");
    } catch {
      setError("Failed to export report.");
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel p-5">
        <h1 className="text-2xl font-bold tracking-tight">
          Reporting &amp; Export Center
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Generate data-backed project, document, security, risk, and AI
          activity reports. Export as PDF, CSV, Markdown, or JSON.
        </p>
      </div>

      <form onSubmit={handleGenerate} className="glass-panel p-5 space-y-4">
        <div className="grid md:grid-cols-3 gap-4">
          <div>
            <label
              className="block text-xs font-semibold mb-1.5"
              htmlFor="reportType"
            >
              Report Type
            </label>
            <select
              id="reportType"
              value={reportType}
              onChange={(e) => setReportType(e.target.value)}
              className="glass-input w-full px-3 py-2 text-xs"
            >
              {REPORT_TYPES.map((rt) => (
                <option key={rt.value} value={rt.value}>
                  {rt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="block text-xs font-semibold mb-1.5"
              htmlFor="reportProject"
            >
              Project Scope
            </label>
            <select
              id="reportProject"
              value={projectScope}
              onChange={(e) => setProjectScope(e.target.value)}
              className="glass-input w-full px-3 py-2 text-xs"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label
              className="block text-xs font-semibold mb-1.5"
              htmlFor="reportTitle"
            >
              Custom Title (optional)
            </label>
            <input
              id="reportTitle"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Executive Audit & Risk Brief"
              className="glass-input w-full px-3 py-2 text-xs"
            />
          </div>
        </div>

        <input
          type="text"
          value={customFocus}
          onChange={(e) => setCustomFocus(e.target.value)}
          placeholder="Optional focus prompt (e.g., key findings, exam revision topics, compliance gaps, schedule risks)..."
          className="glass-input w-full px-3.5 py-2 text-xs"
        />

        {docs.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold">
              Source Documents ({selectedDocIds.length} selected)
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {docs.map((d) => (
                <label
                  key={d.id}
                  className={`flex items-center gap-2.5 rounded-xl border p-2.5 text-xs cursor-pointer transition ${
                    selectedDocIds.includes(d.id)
                      ? "border-violet-400/50 bg-violet-500/15"
                      : "border-white/[0.08] bg-white/[0.03]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedDocIds.includes(d.id)}
                    onChange={() => toggleDoc(d.id)}
                    className="accent-[#8B5CF6]"
                  />
                  <span className="truncate">{d.original_filename}</span>
                </label>
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={generating}
          className="glass-button-primary px-5 py-2.5 text-xs"
        >
          <FileCheck2 className="h-4 w-4" />
          {generating ? "Generating Report..." : "Generate Report"}
        </button>
      </form>

      {error && (
        <div className="glass-panel border-rose-500/30 p-3 text-xs text-[#F43F5E]">
          {error}
        </div>
      )}

      <div className="grid lg:grid-cols-12 gap-6">
        <div className="lg:col-span-4 glass-panel p-4 space-y-2.5">
          <h2 className="text-sm font-semibold">
            Report Archive ({reports.length})
          </h2>
          {reports.length === 0 ? (
            <p className="text-xs text-slate-400">No reports generated yet.</p>
          ) : (
            <div className="space-y-1.5 max-h-96 overflow-y-auto pr-1">
              {reports.map((rep) => (
                <button
                  key={rep.id}
                  type="button"
                  onClick={() => setActiveReport(rep)}
                  className={`w-full text-left p-3 rounded-xl text-xs border transition ${
                    activeReport?.id === rep.id
                      ? "bg-violet-500/20 border-violet-400/40 text-white font-semibold"
                      : "border-transparent hover:bg-white/[0.05] text-slate-300"
                  }`}
                >
                  <div className="truncate">{rep.title}</div>
                  <div className="text-[11px] text-slate-400 font-mono mt-0.5">
                    {rep.report_type} ·{" "}
                    {new Date(rep.created_at).toLocaleDateString()}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-8 glass-panel p-6 space-y-4">
          {!activeReport ? (
            <p className="text-sm text-slate-400">
              Select or generate a report to preview and export.
            </p>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] pb-3.5">
                <div>
                  <h2 className="font-bold text-base">{activeReport.title}</h2>
                  <p className="text-xs text-[#22D3EE] font-mono">
                    DocuMind AI Branded Report · {activeReport.report_type}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {(
                    [
                      ["pdf", "PDF"],
                      ["csv", "CSV"],
                      ["markdown", "Markdown"],
                      ["json", "JSON"],
                    ] as const
                  ).map(([fmt, label]) => (
                    <button
                      key={fmt}
                      type="button"
                      onClick={() => void handleDownload(activeReport, fmt)}
                      className="glass-button-secondary px-3 py-1.5 text-xs"
                    >
                      <Download className="h-3.5 w-3.5 text-[#22D3EE]" />{" "}
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="prose-documind">
                <ReactMarkdown>{activeReport.content_markdown}</ReactMarkdown>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
