import { useCallback, useEffect, useState } from "react";
import { RefreshCw, Search } from "lucide-react";
import { api, ApiError } from "../api/client";
import type { AuditLogItem } from "../types/api";

export function AuditHistoryPage() {
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [actionFilter, setActionFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setLogs(
        await api.listAuditLogs({
          action: actionFilter.trim() || undefined,
          status: statusFilter || undefined,
        }),
      );
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to fetch audit history.",
      );
    } finally {
      setLoading(false);
    }
  }, [actionFilter, statusFilter]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <div className="space-y-6">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Audit History</h1>
          <p className="text-xs sm:text-sm text-slate-400">
            Immutable security, authentication, upload, RBAC, and report-export
            event trail.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          className="glass-button-secondary px-3.5 py-2 text-xs"
        >
          <RefreshCw className="h-3.5 w-3.5 text-[#22D3EE]" /> Refresh
        </button>
      </div>

      <div className="glass-panel p-4 flex flex-wrap gap-3 text-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="h-3.5 w-3.5 absolute left-3 top-2.5 text-[#22D3EE]" />
          <input
            type="text"
            value={actionFilter}
            onChange={(e) => setActionFilter(e.target.value)}
            placeholder="Filter by action (e.g. auth.login, document.upload, security)..."
            className="glass-input w-full pl-8 pr-3 py-2"
          />
        </div>
        <select
          aria-label="Filter audit status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="glass-input px-3 py-2"
        >
          <option value="">All Outcomes</option>
          <option value="success">Success</option>
          <option value="denied">Denied</option>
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
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Actor</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Resource</th>
                <th className="py-3 px-4">Outcome</th>
                <th className="py-3 px-4">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {loading ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    Loading audit trail...
                  </td>
                </tr>
              ) : logs.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-400">
                    No audit records found.
                  </td>
                </tr>
              ) : (
                logs.map((entry) => (
                  <tr
                    key={entry.id}
                    className="hover:bg-white/[0.04] transition"
                  >
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-400">
                      {new Date(entry.created_at).toLocaleString()}
                    </td>
                    <td className="py-2.5 px-4 font-medium">
                      {entry.actor_email}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] uppercase text-[#22D3EE]">
                      {entry.actor_role}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[#A78BFA]">
                      {entry.action}
                    </td>
                    <td className="py-2.5 px-4 text-slate-400">
                      {entry.resource_type}
                    </td>
                    <td className="py-2.5 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                          entry.status === "success"
                            ? "bg-emerald-500/15 border-emerald-400/30 text-[#22C55E]"
                            : "bg-rose-500/15 border-rose-400/30 text-[#F43F5E]"
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[11px] text-slate-400 max-w-[260px] truncate">
                      {JSON.stringify(entry.details_json)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
