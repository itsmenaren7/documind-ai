import { useCallback, useEffect, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import { AnimatePresence, motion } from "framer-motion";
import { CheckCircle2, FolderPlus, Sparkles } from "lucide-react";
import { api, ApiError } from "../api/client";
import { useProjects } from "../context/ProjectContext";
import { useToast } from "../context/ToastContext";
import type { ProjectAnalyticsResponse } from "../types/api";

export function ProjectAnalyticsPage() {
  const { projects, selectedProjectId, setSelectedProjectId, refreshProjects } =
    useProjects();
  const { notify } = useToast();
  const [analytics, setAnalytics] = useState<ProjectAnalyticsResponse | null>(
    null,
  );
  const [loading, setLoading] = useState(false);
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [sector, setSector] = useState("construction");
  const [location, setLocation] = useState("Dubai, UAE");
  const [description, setDescription] = useState("");
  const [signalTab, setSignalTab] = useState<
    | "progress_and_delays"
    | "quality_inspections"
    | "safety_observations"
    | "contractor_records"
  >("progress_and_delays");
  const [error, setError] = useState<string | null>(null);

  const activeId = selectedProjectId || projects[0]?.id || null;

  const loadAnalytics = useCallback(
    async (withAi = false) => {
      if (!activeId) {
        setAnalytics(null);
        return;
      }
      setLoading(true);
      setError(null);
      try {
        setAnalytics(await api.projectAnalytics(activeId, withAi));
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to load project analytics.",
        );
      } finally {
        setLoading(false);
      }
    },
    [activeId],
  );

  useEffect(() => {
    void refreshProjects();
  }, [refreshProjects]);

  useEffect(() => {
    void loadAnalytics(false);
  }, [loadAnalytics]);

  const handleCreateProject = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const created = await api.createProject({
        name,
        code,
        sector,
        location,
        description,
      });
      await refreshProjects();
      setSelectedProjectId(created.id);
      setShowCreate(false);
      setName("");
      setCode("");
      setDescription("");
      notify(`Created project ${created.code}`, "success");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to create project.",
      );
    }
  };

  const handleToggleRisk = async (
    riskId: string,
    currentStatus: "open" | "resolved",
  ) => {
    const next = currentStatus === "open" ? "resolved" : "open";
    try {
      await api.updateRiskStatus(riskId, next);
      await Promise.all([loadAnalytics(false), refreshProjects()]);
      notify(`Marked risk as ${next}`, "success");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to update risk status.",
      );
    }
  };

  return (
    <div className="space-y-6">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Project Analytics
          </h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Track project documents, verified domain observations, risks, and
            AI-grounded briefs.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate((s) => !s)}
          className="glass-button-primary px-4 py-2 text-xs"
        >
          <FolderPlus className="h-4 w-4" /> New Project
        </button>
      </div>

      <AnimatePresence>
        {showCreate && (
          <motion.form
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            onSubmit={handleCreateProject}
            className="glass-elevated p-5 space-y-4"
          >
            <h2 className="text-sm font-semibold text-[#22D3EE]">
              Create Enterprise Project
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Project Name (e.g. Dubai Marina Tower A)"
                className="glass-input px-3 py-2"
              />
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value)}
                placeholder="Code (e.g. DXB-MTR-01)"
                className="glass-input px-3 py-2"
              />
              <select
                value={sector}
                onChange={(e) => setSector(e.target.value)}
                className="glass-input px-3 py-2"
              >
                <option value="construction">Construction</option>
                <option value="infrastructure">Infrastructure</option>
                <option value="academic">Academic / Study</option>
                <option value="engineering">Engineering / Tech</option>
                <option value="legal">Legal / Compliance</option>
                <option value="finance">Finance / Business</option>
                <option value="enterprise">General Enterprise</option>
              </select>
              <input
                type="text"
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                placeholder="Location"
                className="glass-input px-3 py-2"
              />
            </div>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief scope description..."
              className="glass-input w-full px-3 py-2 text-xs"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="glass-button-secondary px-3.5 py-1.5 text-xs"
              >
                Cancel
              </button>
              <button type="submit" className="glass-button-primary px-4 py-1.5 text-xs">
                Create Project
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      {error && (
        <div className="glass-panel border-rose-500/30 p-3 text-xs text-[#F43F5E]">
          {error}
        </div>
      )}

      {projects.length === 0 ? (
        <div className="glass-panel border-dashed p-10 text-center text-xs text-slate-400">
          No projects created yet. Click <strong>New Project</strong> above to
          organize documents by site or initiative.
        </div>
      ) : (
        <>
          <div className="flex flex-wrap gap-2">
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setSelectedProjectId(p.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium border backdrop-blur-md transition ${
                  activeId === p.id
                    ? "border-violet-400/50 bg-violet-500/20 text-white shadow-violet-glow"
                    : "border-white/[0.08] bg-white/[0.03] text-slate-400 hover:text-white"
                }`}
              >
                {p.code} · {p.name} ({p.document_count})
              </button>
            ))}
          </div>

          {loading ? (
            <div className="glass-panel p-6 text-xs text-slate-400">
              Loading project analytics...
            </div>
          ) : (
            analytics && (
              <div className="space-y-6">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
                  <div className="glass-card p-4">
                    <div className="text-slate-400">
                      Project Location &amp; Sector
                    </div>
                    <div className="font-semibold text-sm mt-1">
                      {analytics.project.location} · {analytics.project.sector}
                    </div>
                  </div>
                  <div className="glass-card p-4">
                    <div className="text-slate-400">Documents / Chunks</div>
                    <div className="font-semibold font-mono text-xl mt-1 text-[#22D3EE]">
                      {analytics.document_count} / {analytics.total_chunks}
                    </div>
                  </div>
                  <div className="glass-card p-4">
                    <div className="text-slate-400">Open vs Resolved Risks</div>
                    <div className="font-semibold font-mono text-xl mt-1">
                      <span className="text-[#F59E0B]">
                        {analytics.open_risks}
                      </span>{" "}
                      /{" "}
                      <span className="text-[#22C55E]">
                        {analytics.resolved_risks}
                      </span>
                    </div>
                  </div>
                  <div className="glass-card p-4 flex items-center justify-between gap-2">
                    <div>
                      <div className="text-slate-400">AI Executive Brief</div>
                      <div className="text-[11px] text-slate-400">
                        Grounded in project docs
                      </div>
                    </div>
                    <button
                      type="button"
                      disabled={analytics.processed_count === 0}
                      onClick={() => void loadAnalytics(true)}
                      className="glass-button-primary px-3 py-1.5 text-xs"
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Synthesize
                    </button>
                  </div>
                </div>

                {analytics.ai_summary && (
                  <div className="glass-panel border-cyan-400/30 p-5 space-y-2.5">
                    <div className="text-[11px] font-mono uppercase text-[#22D3EE]">
                      AI-Generated Analysis (Distinct from Raw Verified Records)
                    </div>
                    <div className="prose-documind">
                      <ReactMarkdown>{analytics.ai_summary}</ReactMarkdown>
                    </div>
                  </div>
                )}

                {/* Domain Signals Extracted Directly From Documents */}
                <div className="glass-panel p-5 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <h2 className="text-sm font-semibold">
                      Verified Document Observations (Grounded Excerpts)
                    </h2>
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      {(
                        [
                          ["progress_and_delays", "Progress & Delays"],
                          ["quality_inspections", "Quality Inspections"],
                          ["safety_observations", "Safety"],
                          ["contractor_records", "Contractors & Cost"],
                        ] as const
                      ).map(([k, lbl]) => (
                        <button
                          key={k}
                          type="button"
                          onClick={() => setSignalTab(k)}
                          className={`px-3 py-1.5 rounded-xl transition ${
                            signalTab === k
                              ? "glass-button-primary font-semibold"
                              : "glass-button-secondary"
                          }`}
                        >
                          {lbl} ({analytics.construction_signals[k].length})
                        </button>
                      ))}
                    </div>
                  </div>

                  {analytics.construction_signals[signalTab].length === 0 ? (
                    <p className="text-xs text-slate-400 py-4">
                      No matching observations found in this project&apos;s
                      uploaded documents.
                    </p>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      {analytics.construction_signals[signalTab].map(
                        (sig, i) => (
                          <div
                            key={i}
                            className="rounded-xl border border-white/[0.08] bg-[#080B16]/70 p-3.5"
                          >
                            <div className="font-mono text-[11px] text-[#22D3EE] mb-1">
                              {sig.document} · Page {sig.page}
                            </div>
                            <p className="text-slate-200">{sig.excerpt}</p>
                          </div>
                        ),
                      )}
                    </div>
                  )}
                </div>

                {/* Risk Register */}
                <div className="glass-panel p-5 space-y-3">
                  <h2 className="text-sm font-semibold">
                    Project Risk Register ({analytics.risks.length})
                  </h2>
                  {analytics.risks.length === 0 ? (
                    <p className="text-xs text-slate-400">
                      No risk items flagged for this project.
                    </p>
                  ) : (
                    <div className="space-y-2.5 text-xs">
                      {analytics.risks.map((r) => (
                        <div
                          key={r.id}
                          className="rounded-xl border border-white/[0.08] bg-[#080B16]/65 p-3.5 flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-2">
                              <span
                                className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase border ${
                                  r.severity === "critical"
                                    ? "bg-rose-500/15 border-rose-400/30 text-[#F43F5E]"
                                    : r.severity === "high"
                                      ? "bg-amber-500/15 border-amber-400/30 text-[#F59E0B]"
                                      : "bg-blue-500/15 border-blue-400/30 text-[#3B82F6]"
                                }`}
                              >
                                {r.severity} · {r.category}
                              </span>
                              <span className="text-slate-400">
                                {r.document_name} (p. {r.source_page ?? "?"})
                              </span>
                            </div>
                            <div className="font-medium mt-1.5 text-slate-100">
                              {r.title}
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() =>
                              void handleToggleRisk(r.id, r.status)
                            }
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-medium border transition ${
                              r.status === "resolved"
                                ? "bg-emerald-500/15 border-emerald-400/30 text-[#22C55E]"
                                : "border-white/[0.12] hover:border-emerald-400/50 text-slate-300"
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            {r.status === "resolved"
                              ? "Resolved"
                              : "Mark Resolved"}
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )
          )}
        </>
      )}
    </div>
  );
}
