import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  FileText,
  FolderKanban,
  MessageSquare,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UploadCloud,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, ApiError } from "../api/client";
import { NeuralMeshVisual } from "../components/NeuralMeshVisual";
import { ChartCard } from "../components/ui/ChartCard";
import { KpiCard } from "../components/ui/KpiCard";
import { CardSkeleton } from "../components/ui/Skeleton";
import { useProjects } from "../context/ProjectContext";
import { useToast } from "../context/ToastContext";
import type { ExecutiveAnalytics } from "../types/api";

const PIE_COLORS = ["#8B5CF6", "#22D3EE", "#34D399", "#EC4899"];

const GLASS_TOOLTIP = {
  backgroundColor: "rgba(13, 19, 36, 0.94)",
  borderColor: "rgba(255, 255, 255, 0.14)",
  borderRadius: "12px",
  backdropFilter: "blur(12px)",
  fontSize: "12px",
  color: "#F1F5F9",
};

export function DashboardPage() {
  const { projects, selectedProjectId } = useProjects();
  const { notify } = useToast();
  const [days, setDays] = useState<number>(14);
  const [analytics, setAnalytics] = useState<ExecutiveAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const activeProject =
    projects.find((p) => p.id === selectedProjectId) ?? null;

  const load = useCallback(
    async (showToast = false) => {
      setLoading(true);
      setError(null);
      try {
        const data = await api.executiveAnalytics(days, selectedProjectId);
        setAnalytics(data);
        if (showToast) notify("Executive metrics synchronized", "success");
      } catch (err) {
        setError(
          err instanceof ApiError ? err.message : "Failed to load analytics.",
        );
      } finally {
        setLoading(false);
      }
    },
    [days, selectedProjectId, notify],
  );

  useEffect(() => {
    void load();
  }, [load]);

  const todayLabel = new Date().toLocaleDateString(undefined, {
    weekday: "short",
    year: "numeric",
    month: "short",
    day: "numeric",
  });

  if (loading && !analytics) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <CardSkeleton key={i} />
          ))}
        </div>
      </div>
    );
  }

  if (error || !analytics) {
    return (
      <div className="glass-panel border-rose-500/30 p-5 text-sm text-[#F43F5E]">
        {error ?? "Executive analytics unavailable."}
      </div>
    );
  }

  const uploadTrend = analytics.daily_processing.map((d) => ({
    date: d.date,
    val: d.uploads,
  }));
  const procTrend = analytics.daily_processing.map((d) => ({
    date: d.date,
    val: d.processed,
  }));
  const queryTrend = analytics.daily_processing.map((d) => ({
    date: d.date,
    val: d.queries,
  }));

  return (
    <div className="space-y-6">
      {/* Header Control Bar */}
      <div className="glass-panel px-5 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2.5">
            <h1 className="text-lg font-bold tracking-tight">
              Welcome to DocuMind AI
            </h1>
            <span className="rounded-full border border-violet-400/30 bg-violet-500/15 text-[#A78BFA] px-2.5 py-0.5 text-[11px] font-medium">
              {activeProject
                ? `${activeProject.code}: ${activeProject.name}`
                : "All Projects"}
            </span>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2.5">
            <span>Intelligent Document Intelligence &amp; Project Analytics</span>
            <span>·</span>
            <span>{todayLabel}</span>
            <span>·</span>
            <span className="font-mono text-[#22D3EE]">
              Sync:{" "}
              {new Date(analytics.last_synchronized_at).toLocaleTimeString()}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Date range filter"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
            className="glass-input px-3 py-2 text-xs font-medium"
          >
            <option value={7}>Last 7 Days</option>
            <option value={14}>Last 14 Days</option>
            <option value={30}>Last 30 Days</option>
          </select>
          <button
            type="button"
            onClick={() => void load(true)}
            className="glass-button-secondary px-3 py-2 text-xs"
          >
            <RefreshCw className="h-3.5 w-3.5 text-[#22D3EE]" /> Sync
          </button>
          <Link
            to="/upload"
            className="glass-button-primary px-4 py-2 text-xs"
          >
            <UploadCloud className="h-3.5 w-3.5" /> Ingest Docs
          </Link>
          <Link
            to="/security"
            className="glass-button-secondary px-3.5 py-2 text-xs border-cyan-400/30 text-[#22D3EE]"
          >
            <ShieldAlert className="h-3.5 w-3.5" /> Security Center
          </Link>
        </div>
      </div>

      {/* Atmospheric Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32 }}
        className="glass-card relative overflow-hidden p-6 sm:p-8"
      >
        <div
          className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-violet-600/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="pointer-events-none absolute -bottom-24 right-10 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl"
          aria-hidden="true"
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div className="space-y-4 max-w-xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/25 bg-cyan-500/10 px-3 py-1 text-[11px] font-mono uppercase tracking-wider text-[#22D3EE]">
              <Sparkles className="h-3.5 w-3.5" />
              Enterprise RAG &amp; Grounded Intelligence
            </div>
            <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold tracking-tight bg-gradient-to-r from-slate-900 via-indigo-700 to-cyan-600 dark:from-white dark:via-violet-200 dark:to-[#22D3EE] bg-clip-text text-transparent">
              Your Intelligence, Connected.
            </h2>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Unify multi-format documents, vector semantic retrieval,
              verified risk registers, and runtime cybersecurity probes inside
              one translucent research workspace.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/research"
                className="glass-button-primary px-4 py-2 text-xs"
              >
                Open AI Assistant <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
              <Link
                to="/projects"
                className="glass-button-secondary px-4 py-2 text-xs"
              >
                Explore Projects
              </Link>
              <div className="flex items-center gap-3 pl-2 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                <span>
                  <strong className="text-slate-900 dark:text-white">
                    {analytics.processed_documents}
                  </strong>{" "}
                  indexed
                </span>
                <span>·</span>
                <span>
                  <strong className="text-[#22D3EE]">
                    {analytics.ai_queries}
                  </strong>{" "}
                  queries
                </span>
                <span>·</span>
                <span>
                  <strong className="text-[#34D399]">
                    {analytics.total_projects}
                  </strong>{" "}
                  projects
                </span>
              </div>
            </div>
          </div>

          <div className="flex justify-center lg:justify-end shrink-0">
            <div className="rounded-2xl border border-white/[0.08] bg-[#080B16]/55 backdrop-blur-xl px-5 py-3 shadow-glass">
              <NeuralMeshVisual />
            </div>
          </div>
        </div>
      </motion.section>

      {/* 6 Floating Glass Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <KpiCard
          label="Total Documents"
          value={analytics.total_documents}
          description="Uploaded across active scope"
          icon={FileText}
          accent="violet"
          hasHistoricalData={analytics.has_historical_data}
          trendData={uploadTrend}
        />
        <KpiCard
          label="Processed Documents"
          value={analytics.processed_documents}
          description="Indexed into vector chunks"
          icon={CheckCircle2}
          accent="green"
          hasHistoricalData={analytics.has_historical_data}
          trendData={procTrend}
        />
        <KpiCard
          label="AI Queries"
          value={analytics.ai_queries}
          description="Grounded research prompts executed"
          icon={MessageSquare}
          accent="cyan"
          hasHistoricalData={analytics.has_historical_data}
          trendData={queryTrend}
        />
        <KpiCard
          label="Active Projects"
          value={analytics.total_projects}
          description="Configured enterprise workspaces"
          icon={FolderKanban}
          accent="blue"
        />
        <KpiCard
          label="Processing Success Rate"
          value={
            analytics.processing_success_rate !== null
              ? `${analytics.processing_success_rate}%`
              : "No completed jobs"
          }
          description="Completed vs failed ingestion jobs"
          icon={TrendingUp}
          accent="green"
        />
        <KpiCard
          label="Outstanding Risks"
          value={analytics.outstanding_risks}
          description={`${analytics.resolved_risks} resolved risk item(s)`}
          icon={AlertTriangle}
          accent={analytics.outstanding_risks > 0 ? "amber" : "green"}
        />
      </div>

      {/* Charts Row 1: Document Activity Area + Processing Analytics Line + Distribution Doughnut */}
      <div className="grid lg:grid-cols-12 gap-5">
        <div className="lg:col-span-4">
          <ChartCard
            title="Document Activity"
            subtitle={`Daily upload momentum (${days}d window)`}
            loading={loading}
            empty={analytics.total_documents === 0}
            emptyMessage="Ingest documents to view upload activity."
          >
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.daily_processing}>
                  <defs>
                    <linearGradient
                      id="docActGrad"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#8B5CF6"
                        stopOpacity={0.45}
                      />
                      <stop
                        offset="95%"
                        stopColor="#8B5CF6"
                        stopOpacity={0.0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#94A3B8" }}
                  />
                  <Tooltip contentStyle={GLASS_TOOLTIP} />
                  <Area
                    type="monotone"
                    dataKey="uploads"
                    name="Uploads"
                    stroke="#8B5CF6"
                    strokeWidth={2.5}
                    fill="url(#docActGrad)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-5">
          <ChartCard
            title="Document Processing Analytics"
            subtitle="Successful vs failed ingestion pipeline jobs"
            loading={loading}
            empty={analytics.total_documents === 0}
            emptyMessage="Upload documents in Document Intelligence to view pipeline metrics."
          >
            <div className="h-60 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={analytics.daily_processing}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="rgba(255,255,255,0.06)"
                  />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: "#94A3B8" }}
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: "#94A3B8" }}
                  />
                  <Tooltip contentStyle={GLASS_TOOLTIP} />
                  <Legend wrapperStyle={{ fontSize: "11px" }} />
                  <Line
                    type="monotone"
                    dataKey="processed"
                    name="Processed"
                    stroke="#34D399"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#34D399" }}
                  />
                  <Line
                    type="monotone"
                    dataKey="failed"
                    name="Failed"
                    stroke="#F43F5E"
                    strokeWidth={2.5}
                    dot={{ r: 3, fill: "#F43F5E" }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </ChartCard>
        </div>

        <div className="lg:col-span-3">
          <ChartCard
            title="Document Distribution"
            subtitle="PDF, DOCX, XLSX share"
            loading={loading}
            empty={analytics.format_distribution.length === 0}
            emptyMessage="No documents ingested yet."
          >
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={analytics.format_distribution}
                    dataKey="count"
                    nameKey="format"
                    innerRadius={42}
                    outerRadius={68}
                    paddingAngle={4}
                    stroke="rgba(255,255,255,0.08)"
                  >
                    {analytics.format_distribution.map((entry, idx) => (
                      <Cell
                        key={entry.format}
                        fill={PIE_COLORS[idx % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={GLASS_TOOLTIP} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-1.5 pt-2 border-t border-white/[0.06] text-xs">
              {analytics.format_distribution.map((f, idx) => (
                <div
                  key={f.format}
                  className="flex items-center justify-between"
                >
                  <span className="flex items-center gap-2">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: PIE_COLORS[idx % PIE_COLORS.length],
                      }}
                    />
                    {f.format}
                  </span>
                  <span className="font-mono text-slate-300">
                    {f.count} ({f.percentage}%)
                  </span>
                </div>
              ))}
            </div>
          </ChartCard>
        </div>
      </div>

      {/* Charts Row 2: Project Intelligence + Risk Intelligence + AI Activity */}
      <div className="grid lg:grid-cols-3 gap-5">
        <ChartCard
          title="Project Intelligence"
          subtitle="Document volume & open risks per project"
          loading={loading}
          empty={analytics.project_performance.length === 0}
          emptyMessage="Create a project in Project Analytics to track per-project volume."
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.project_performance}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                />
                <XAxis
                  dataKey="project_name"
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                />
                <Tooltip contentStyle={GLASS_TOOLTIP} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar
                  dataKey="documents"
                  name="Docs"
                  fill="#3B82F6"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="open_risks"
                  name="Open Risks"
                  fill="#EC4899"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Risk Intelligence"
          subtitle="Open vs resolved findings by severity"
          loading={loading}
          empty={
            analytics.outstanding_risks === 0 && analytics.resolved_risks === 0
          }
          emptyMessage="No risk items flagged from ingested documents yet."
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics.risk_breakdown}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                />
                <XAxis
                  dataKey="severity"
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                />
                <Tooltip contentStyle={GLASS_TOOLTIP} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Bar
                  dataKey="open_count"
                  name="Open"
                  fill="#F43F5E"
                  radius={[6, 6, 0, 0]}
                />
                <Bar
                  dataKey="resolved_count"
                  name="Resolved"
                  fill="#22C55E"
                  radius={[6, 6, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="AI Activity"
          subtitle="User queries & grounded AI responses"
          loading={loading}
          empty={analytics.ai_queries === 0}
          emptyMessage="Ask a question in AI Assistant to record query activity."
        >
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={analytics.daily_processing}>
                <defs>
                  <linearGradient id="aiQGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#22D3EE" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="aiRGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#34D399" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#34D399" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                />
                <XAxis
                  dataKey="date"
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 11, fill: "#94A3B8" }}
                />
                <Tooltip contentStyle={GLASS_TOOLTIP} />
                <Legend wrapperStyle={{ fontSize: "11px" }} />
                <Area
                  type="monotone"
                  dataKey="queries"
                  name="User Queries"
                  stroke="#22D3EE"
                  strokeWidth={2}
                  fill="url(#aiQGrad)"
                />
                <Area
                  type="monotone"
                  dataKey="responses"
                  name="AI Responses"
                  stroke="#34D399"
                  strokeWidth={2}
                  fill="url(#aiRGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>
    </div>
  );
}
