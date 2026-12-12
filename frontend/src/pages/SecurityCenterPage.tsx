import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  ShieldAlert,
  ShieldCheck,
  X,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { api, ApiError } from "../api/client";
import { ChartCard } from "../components/ui/ChartCard";
import { KpiCard } from "../components/ui/KpiCard";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { SecurityOverview, SecurityTestResultItem } from "../types/api";

const SEV_COLORS: Record<string, string> = {
  critical: "#F43F5E",
  high: "#F59E0B",
  medium: "#3B82F6",
  low: "#22D3EE",
};

const GLASS_TOOLTIP = {
  backgroundColor: "rgba(13, 19, 36, 0.94)",
  borderColor: "rgba(255, 255, 255, 0.14)",
  borderRadius: "12px",
  fontSize: "12px",
  color: "#F1F5F9",
};

export function SecurityCenterPage() {
  const { user } = useAuth();
  const { notify } = useToast();
  const [overview, setOverview] = useState<SecurityOverview | null>(null);
  const [loading, setLoading] = useState(true);
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [sevFilter, setSevFilter] = useState("all");
  const [catFilter, setCatFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedTest, setSelectedTest] =
    useState<SecurityTestResultItem | null>(null);

  const loadOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setOverview(await api.securityOverview());
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Failed to load Security Center.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleRunChecks = async () => {
    setRunning(true);
    setError(null);
    try {
      await api.runSecurityChecks();
      await loadOverview();
      notify("Live security verification suite completed", "success");
    } catch (err) {
      const msg =
        err instanceof ApiError ? err.message : "Security verification failed.";
      setError(msg);
      notify(msg, "error");
    } finally {
      setRunning(false);
    }
  };

  const canRunChecks =
    user?.role === "admin" || user?.role === "security_analyst";
  const latestRun = overview?.latest_run ?? null;
  const allResults = latestRun?.results ?? [];

  const filteredResults = allResults.filter((r) => {
    const sevOk = sevFilter === "all" || r.severity === sevFilter;
    const catOk = catFilter === "all" || r.category === catFilter;
    const stOk = statusFilter === "all" || r.status === statusFilter;
    const qOk =
      !searchQuery.trim() ||
      r.test_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      r.test_code.toLowerCase().includes(searchQuery.toLowerCase());
    return sevOk && catOk && stOk && qOk;
  });

  const criticalFailedOrReview = allResults.filter(
    (r) => r.severity === "critical" && r.status !== "passed",
  ).length;
  const highFailedOrReview = allResults.filter(
    (r) => r.severity === "high" && r.status !== "passed",
  ).length;

  return (
    <div className="space-y-6">
      <div className="glass-card relative overflow-hidden p-5 flex flex-wrap items-center justify-between gap-4">
        <div
          className="pointer-events-none absolute -top-16 right-0 h-44 w-44 rounded-full bg-cyan-500/20 blur-3xl"
          aria-hidden="true"
        />
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#22D3EE] mb-1">
            <ShieldCheck className="h-3.5 w-3.5" /> Zero-Trust Cyber Posture
          </div>
          <h1 className="text-xl font-bold tracking-tight">
            Security Intelligence Center
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Live verification probes across 8 security domains. Unexecuted or
            needs-review checks never award score points.
          </p>
        </div>
        <button
          type="button"
          disabled={running || !canRunChecks}
          onClick={() => void handleRunChecks()}
          title={
            canRunChecks
              ? "Execute live security probes"
              : "Requires admin or security_analyst role"
          }
          className="glass-button-primary relative z-10 px-4 py-2.5 text-xs"
        >
          <Play className="h-3.5 w-3.5" />
          {running ? "Running Probes..." : "Run Security Verification"}
        </button>
      </div>

      {error && (
        <div className="glass-panel border-rose-500/30 p-3.5 text-xs text-[#F43F5E]">
          {error}
        </div>
      )}

      {/* Overview KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <KpiCard
          label="Security Score"
          value={
            overview?.insufficient_evidence || latestRun?.security_score == null
              ? "Insufficient"
              : `${latestRun.security_score}%`
          }
          description="Passed / executed checks only"
          icon={ShieldCheck}
          accent="cyan"
        />
        <KpiCard
          label="Executed / Passed"
          value={
            latestRun
              ? `${latestRun.passed_tests} / ${latestRun.total_tests}`
              : "0 / 0"
          }
          description="Live verification probes"
          icon={CheckCircle2}
          accent="green"
        />
        <KpiCard
          label="Failed Checks"
          value={latestRun?.failed_tests ?? 0}
          description="Confirmed verification failures"
          icon={ShieldAlert}
          accent={(latestRun?.failed_tests ?? 0) > 0 ? "red" : "green"}
        />
        <KpiCard
          label="Needs Review"
          value={latestRun?.needs_review_count ?? 0}
          description="Environment / config posture"
          icon={AlertTriangle}
          accent={(latestRun?.needs_review_count ?? 0) > 0 ? "amber" : "green"}
        />
        <KpiCard
          label="Critical / High Alerts"
          value={`${criticalFailedOrReview}C / ${highFailedOrReview}H`}
          description="Non-passing high-severity items"
          icon={ShieldAlert}
          accent={
            criticalFailedOrReview > 0
              ? "red"
              : highFailedOrReview > 0
                ? "amber"
                : "green"
          }
        />
      </div>

      {latestRun && (
        <div className="glass-panel border-cyan-400/25 px-4 py-3 text-xs text-slate-300 flex flex-wrap items-center justify-between gap-2">
          <div>
            <strong className="text-[#22D3EE]">Scoring Methodology:</strong>{" "}
            {latestRun.methodology_note} (Last run by{" "}
            {latestRun.triggered_by_email} at{" "}
            {new Date(latestRun.created_at).toLocaleString()}).
          </div>
          {latestRun.security_score !== null && (
            <div className="w-36 h-2 rounded-full bg-white/[0.08] overflow-hidden">
              <motion.div
                initial={{ width: 0 }}
                animate={{ width: `${latestRun.security_score}%` }}
                transition={{ duration: 0.6 }}
                className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] via-[#22D3EE] to-[#22C55E]"
              />
            </div>
          )}
        </div>
      )}

      {/* 4 Interactive Security Visualizations */}
      <div className="grid lg:grid-cols-2 gap-5">
        <ChartCard
          title="Security Category Radar (8 Domains)"
          subtitle="Pass percentage across executed probes per domain"
          loading={loading}
          empty={!latestRun}
          emptyMessage="Run Security Verification to populate 8-domain radar analytics."
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={overview?.category_summary ?? []}>
                <PolarGrid stroke="rgba(255,255,255,0.1)" />
                <PolarAngleAxis
                  dataKey="category"
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                />
                <PolarRadiusAxis
                  angle={30}
                  domain={[0, 100]}
                  tick={{ fontSize: 9, fill: "#64748B" }}
                />
                <Radar
                  name="Pass %"
                  dataKey="score"
                  stroke="#22D3EE"
                  fill="#8B5CF6"
                  fillOpacity={0.32}
                />
                <Tooltip contentStyle={GLASS_TOOLTIP} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Severity Distribution"
          subtitle="Checks grouped by Critical, High, Medium, Low"
          loading={loading}
          empty={!latestRun}
          emptyMessage="Run Security Verification to inspect severity distribution."
        >
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={overview?.severity_summary ?? []}
                  dataKey="total"
                  nameKey="severity"
                  innerRadius={52}
                  outerRadius={84}
                  paddingAngle={4}
                  stroke="rgba(255,255,255,0.08)"
                >
                  {(overview?.severity_summary ?? []).map((entry) => (
                    <Cell
                      key={entry.severity}
                      fill={SEV_COLORS[entry.severity] ?? "#3B82F6"}
                    />
                  ))}
                </Pie>
                <Tooltip contentStyle={GLASS_TOOLTIP} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Domain Pass / Fail / Review Breakdown"
          subtitle="Category-level test outcome counts"
          loading={loading}
          empty={!latestRun}
        >
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={overview?.category_summary ?? []}>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                />
                <XAxis
                  dataKey="category"
                  tick={{ fontSize: 9, fill: "#94A3B8" }}
                />
                <YAxis
                  allowDecimals={false}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                />
                <Tooltip contentStyle={GLASS_TOOLTIP} />
                <Legend wrapperStyle={{ fontSize: "12px" }} />
                <Bar
                  dataKey="passed"
                  name="Passed"
                  fill="#22C55E"
                  stackId="a"
                />
                <Bar
                  dataKey="needs_review"
                  name="Needs Review"
                  fill="#F59E0B"
                  stackId="a"
                />
                <Bar
                  dataKey="failed"
                  name="Failed"
                  fill="#F43F5E"
                  stackId="a"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>

        <ChartCard
          title="Verification Run Trend"
          subtitle="Historical security assessment trajectory"
          loading={loading}
          empty={(overview?.historical_runs.length ?? 0) === 0}
        >
          <div className="h-60 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={overview?.historical_runs ?? []}>
                <defs>
                  <linearGradient id="secTrendGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#22D3EE" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid
                  strokeDasharray="3 3"
                  stroke="rgba(255,255,255,0.06)"
                />
                <XAxis
                  dataKey="created_at"
                  tick={{ fontSize: 9, fill: "#94A3B8" }}
                />
                <YAxis
                  domain={[0, 100]}
                  tick={{ fontSize: 10, fill: "#94A3B8" }}
                />
                <Tooltip contentStyle={GLASS_TOOLTIP} />
                <Area
                  type="monotone"
                  dataKey="score"
                  name="Score %"
                  stroke="#22D3EE"
                  strokeWidth={2.5}
                  fill="url(#secTrendGrad)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </ChartCard>
      </div>

      {/* Filters & Test Results Table */}
      <div className="glass-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-sm font-semibold">
            Security Verification Results ({filteredResults.length})
          </h2>
          <div className="flex flex-wrap gap-2 text-xs">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search test ID or name..."
              className="glass-input px-3 py-1.5"
            />
            <select
              aria-label="Filter severity"
              value={sevFilter}
              onChange={(e) => setSevFilter(e.target.value)}
              className="glass-input px-2.5 py-1.5"
            >
              <option value="all">All Severities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select
              aria-label="Filter category"
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="glass-input px-2.5 py-1.5"
            >
              <option value="all">All Categories</option>
              {(overview?.category_summary ?? []).map((c) => (
                <option key={c.category} value={c.category}>
                  {c.category}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="glass-input px-2.5 py-1.5"
            >
              <option value="all">All Statuses</option>
              <option value="passed">Passed</option>
              <option value="failed">Failed</option>
              <option value="needs_review">Needs Review</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-white/[0.08] text-slate-400">
              <tr>
                <th className="py-2.5 px-3">Test ID</th>
                <th className="py-2.5 px-3">Test Name</th>
                <th className="py-2.5 px-3">Category</th>
                <th className="py-2.5 px-3">Severity</th>
                <th className="py-2.5 px-3">Actual Result</th>
                <th className="py-2.5 px-3">Status</th>
                <th className="py-2.5 px-3">Time</th>
                <th className="py-2.5 px-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {filteredResults.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400">
                    {latestRun
                      ? "No tests match selected filters."
                      : 'Click "Run Security Verification" above to execute live probes.'}
                  </td>
                </tr>
              ) : (
                filteredResults.map((r) => (
                  <tr
                    key={r.id}
                    onClick={() => setSelectedTest(r)}
                    className="cursor-pointer hover:bg-white/[0.04] transition"
                  >
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#22D3EE]">
                      {r.test_code}
                    </td>
                    <td className="py-2.5 px-3 font-medium">{r.test_name}</td>
                    <td className="py-2.5 px-3 text-slate-400">{r.category}</td>
                    <td className="py-2.5 px-3 uppercase font-mono text-[11px]">
                      {r.severity}
                    </td>
                    <td className="py-2.5 px-3 max-w-[240px] truncate">
                      {r.actual_result}
                    </td>
                    <td className="py-2.5 px-3">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                          r.status === "passed"
                            ? "bg-emerald-500/15 border-emerald-400/30 text-[#22C55E]"
                            : r.status === "failed"
                              ? "bg-rose-500/15 border-rose-400/30 text-[#F43F5E]"
                              : "bg-amber-500/15 border-amber-400/30 text-[#F59E0B]"
                        }`}
                      >
                        {r.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 font-mono">
                      {r.execution_ms}ms
                    </td>
                    <td className="py-2.5 px-3 text-right text-[#8B5CF6] font-medium">
                      Inspect
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed Investigation Panel */}
      <AnimatePresence>
        {selectedTest && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            className="glass-elevated border-cyan-400/35 p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-xs text-[#22D3EE]">
                  {selectedTest.test_code}
                </div>
                <h3 className="text-base font-bold">
                  {selectedTest.test_name}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTest(null)}
                className="glass-button-secondary p-1.5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-2.5">
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Description
                  </span>
                  <p>{selectedTest.description}</p>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Methodology
                  </span>
                  <p>{selectedTest.methodology}</p>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Affected Component
                  </span>
                  <p className="font-mono text-[#22D3EE]">
                    {selectedTest.affected_component}
                  </p>
                </div>
              </div>
              <div className="space-y-2.5">
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Expected vs Actual
                  </span>
                  <p>
                    <strong>Expected:</strong> {selectedTest.expected_result}
                  </p>
                  <p>
                    <strong>Actual:</strong> {selectedTest.actual_result}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">Evidence</span>
                  <p className="font-mono bg-[#080B16]/80 border border-white/[0.08] p-2.5 rounded-xl">
                    {selectedTest.evidence}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 block mb-0.5">
                    Recommended Remediation
                  </span>
                  <p className="text-[#F59E0B]">{selectedTest.remediation}</p>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
