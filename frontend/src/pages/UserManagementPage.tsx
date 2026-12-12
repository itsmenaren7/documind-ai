import { useCallback, useEffect, useState } from "react";
import { Shield, UserCheck, UserX } from "lucide-react";
import { api, ApiError } from "../api/client";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import type { User, UserRole } from "../types/api";

const ROLES: UserRole[] = [
  "admin",
  "project_manager",
  "security_analyst",
  "researcher",
];

export function UserManagementPage() {
  const { user: currentUser } = useAuth();
  const { notify } = useToast();
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toggleTarget, setToggleTarget] = useState<User | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setUsers(await api.listUsers());
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Unable to load users.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleRoleChange = async (target: User, role: UserRole) => {
    try {
      const updated = await api.updateUserAccess(target.id, { role });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      notify(`Updated ${updated.email} role to ${role}`, "success");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Role update failed.");
    }
  };

  const confirmToggleActive = async () => {
    if (!toggleTarget) return;
    try {
      const updated = await api.updateUserAccess(toggleTarget.id, {
        is_active: !toggleTarget.is_active,
      });
      setUsers((prev) => prev.map((u) => (u.id === updated.id ? updated : u)));
      notify(
        `${updated.email} is now ${updated.is_active ? "active" : "disabled"}`,
        "info",
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Status update failed.");
    } finally {
      setToggleTarget(null);
    }
  };

  return (
    <div className="space-y-6">
      <ConfirmDialog
        open={Boolean(toggleTarget)}
        title={
          toggleTarget?.is_active
            ? "Disable User Account"
            : "Reactivate User Account"
        }
        message={`Are you sure you want to ${toggleTarget?.is_active ? "disable" : "reactivate"} access for ${toggleTarget?.email}?`}
        confirmLabel={
          toggleTarget?.is_active ? "Disable Account" : "Reactivate"
        }
        destructive={Boolean(toggleTarget?.is_active)}
        onConfirm={() => void confirmToggleActive()}
        onCancel={() => setToggleTarget(null)}
      />

      <div className="glass-panel p-5">
        <h1 className="text-2xl font-bold tracking-tight">
          User Management &amp; RBAC
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Assign enterprise roles (Admin, Project Manager, Security Analyst,
          Researcher) and control account access.
        </p>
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
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">RBAC Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Joined</th>
                <th className="py-3 px-4 text-right">Access Control</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/[0.05]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    Loading user directory...
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-white/[0.04] transition">
                    <td className="py-3 px-4 font-semibold flex items-center gap-2">
                      <Shield className="h-3.5 w-3.5 text-[#8B5CF6]" />
                      {u.full_name}
                      {u.id === currentUser?.id && (
                        <span className="rounded-md bg-cyan-500/15 border border-cyan-400/25 text-[#22D3EE] px-1.5 py-0.5 text-[10px]">
                          You
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4 font-mono">{u.email}</td>
                    <td className="py-3 px-4">
                      <select
                        aria-label={`Role for ${u.email}`}
                        value={u.role}
                        onChange={(e) =>
                          void handleRoleChange(u, e.target.value as UserRole)
                        }
                        className="glass-input px-2.5 py-1 text-xs"
                      >
                        {ROLES.map((r) => (
                          <option key={r} value={r}>
                            {r}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-3 px-4">
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${
                          u.is_active
                            ? "bg-emerald-500/15 border-emerald-400/30 text-[#22C55E]"
                            : "bg-rose-500/15 border-rose-400/30 text-[#F43F5E]"
                        }`}
                      >
                        {u.is_active ? "Active" : "Disabled"}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-400">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        type="button"
                        disabled={u.id === currentUser?.id}
                        onClick={() => setToggleTarget(u)}
                        className="glass-button-secondary px-2.5 py-1 disabled:opacity-40"
                      >
                        {u.is_active ? (
                          <>
                            <UserX className="h-3.5 w-3.5 text-[#F43F5E]" />{" "}
                            Disable
                          </>
                        ) : (
                          <>
                            <UserCheck className="h-3.5 w-3.5 text-[#22C55E]" />{" "}
                            Activate
                          </>
                        )}
                      </button>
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
