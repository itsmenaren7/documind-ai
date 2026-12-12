import { useEffect, useState, type ReactNode } from "react";
import { Link, NavLink, useLocation, useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  Bell,
  ChevronLeft,
  ChevronRight,
  Command,
  FileCheck2,
  Files,
  FolderKanban,
  LayoutDashboard,
  LogOut,
  Menu,
  MessageSquareText,
  Moon,
  Search,
  Settings,
  ShieldAlert,
  Sparkles,
  Sun,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import { api } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { useProjects } from "../context/ProjectContext";
import { useTheme } from "../context/ThemeContext";
import type { BackgroundJobItem, UserRole } from "../types/api";
import { CommandPalette } from "./CommandPalette";

interface NavEntry {
  to: string;
  label: string;
  icon: typeof LayoutDashboard;
  roles?: UserRole[];
}

const NAV_ITEMS: NavEntry[] = [
  { to: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { to: "/upload", label: "Document Intelligence", icon: UploadCloud },
  { to: "/documents", label: "Document Library", icon: Files },
  { to: "/research", label: "AI Assistant", icon: MessageSquareText },
  { to: "/projects", label: "Project Analytics", icon: FolderKanban },
  { to: "/security", label: "Security Center", icon: ShieldAlert },
  {
    to: "/audit",
    label: "Audit History",
    icon: Activity,
    roles: ["admin", "security_analyst", "project_manager"],
  },
  { to: "/reports", label: "Reports", icon: FileCheck2 },
  { to: "/users", label: "User Management", icon: Users, roles: ["admin"] },
  { to: "/settings", label: "Settings", icon: Settings },
];

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const { projects, selectedProjectId, setSelectedProjectId } = useProjects();
  const navigate = useNavigate();
  const location = useLocation();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [healthStatus, setHealthStatus] = useState<
    "ready" | "degraded" | "checking"
  >("checking");
  const [recentJobs, setRecentJobs] = useState<BackgroundJobItem[]>([]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((prev) => !prev);
      }
      if (e.key === "Escape") {
        setPaletteOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    api
      .readiness()
      .then((res) =>
        setHealthStatus(res.status === "ready" ? "ready" : "degraded"),
      )
      .catch(() => setHealthStatus("degraded"));
    api
      .listJobs()
      .then((jobs) => setRecentJobs(jobs.slice(0, 5)))
      .catch(() => setRecentJobs([]));
  }, []);

  const visibleNav = NAV_ITEMS.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role)),
  );

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  return (
    <div className="min-h-screen flex glass-canvas relative text-slate-900 dark:text-slate-100 overflow-x-hidden">
      <div
        className="pointer-events-none fixed inset-0 glass-grid-overlay opacity-70 dark:opacity-100"
        aria-hidden="true"
      />

      <CommandPalette
        open={paletteOpen}
        onClose={() => setPaletteOpen(false)}
      />

      {/* Floating Glass Sidebar */}
      <aside
        className={`hidden md:flex md:flex-col sticky top-3 h-[calc(100vh-1.5rem)] m-3 mr-0 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0D1324]/70 backdrop-blur-2xl shadow-sm dark:shadow-glass transition-[width] duration-300 ease-out z-20 ${
          collapsed ? "w-[76px]" : "w-[258px]"
        }`}
      >
        <div className="h-16 flex items-center justify-between px-3.5 border-b border-slate-200/70 dark:border-white/[0.07]">
          <Link to="/dashboard" className="flex items-center gap-2.5 min-w-0">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] flex items-center justify-center text-white shrink-0 shadow-violet-glow">
              <Sparkles className="h-4 w-4" />
            </div>
            {!collapsed && (
              <div className="min-w-0">
                <div className="font-bold text-sm tracking-tight truncate bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-cyan-200 bg-clip-text text-transparent">
                  DOCUMIND AI
                </div>
                <div className="text-[10px] font-mono uppercase tracking-[0.14em] text-[#22D3EE]">
                  Neural Glass OS
                </div>
              </div>
            )}
          </Link>
          <button
            type="button"
            onClick={() => setCollapsed((c) => !c)}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="p-1.5 rounded-xl text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-200/60 dark:hover:bg-white/[0.08] transition"
          >
            {collapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 p-2.5 space-y-1 overflow-y-auto">
          {visibleNav.map(({ to, label, icon: Icon }) => {
            const isActive =
              location.pathname === to ||
              (to === "/documents" &&
                location.pathname.startsWith("/documents/"));
            return (
              <NavLink
                key={to}
                to={to}
                title={collapsed ? label : undefined}
                className={`relative flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium transition-colors ${
                  isActive
                    ? "text-slate-950 dark:text-white"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
                } ${collapsed ? "justify-center px-2" : ""}`}
              >
                {isActive && (
                  <motion.span
                    layoutId="sidebar-active-glass"
                    transition={{ type: "spring", stiffness: 360, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-gradient-to-r from-violet-500/20 via-blue-500/15 to-cyan-500/10 border border-violet-400/35 dark:border-white/[0.15] shadow-glass"
                  />
                )}
                {isActive && !collapsed && (
                  <span className="absolute left-0 top-2 bottom-2 w-1 rounded-r-full bg-gradient-to-b from-[#8B5CF6] to-[#22D3EE]" />
                )}
                <Icon
                  className={`relative z-10 h-4 w-4 shrink-0 transition-colors ${
                    isActive ? "text-[#22D3EE]" : ""
                  }`}
                />
                {!collapsed && (
                  <span className="relative z-10 truncate">{label}</span>
                )}
              </NavLink>
            );
          })}
        </nav>

        {user && (
          <div className="p-3 border-t border-slate-200/70 dark:border-white/[0.07]">
            <div
              className={`rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-white/50 dark:bg-white/[0.03] p-2.5 flex items-center gap-2.5 ${collapsed ? "justify-center" : ""}`}
            >
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-[#8B5CF6]/40 to-[#22D3EE]/40 border border-white/15 text-slate-900 dark:text-white font-semibold text-xs flex items-center justify-center shrink-0">
                {user.full_name.slice(0, 2).toUpperCase()}
              </div>
              {!collapsed && (
                <div className="min-w-0 flex-1">
                  <div className="text-xs font-semibold truncate">
                    {user.full_name}
                  </div>
                  <div className="text-[10px] font-mono uppercase text-[#22D3EE] truncate">
                    {user.role.replace("_", " ")}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </aside>

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0 relative z-10">
        {/* Top Floating Glass Bar */}
        <header className="sticky top-3 z-30 mx-3 sm:mx-5 lg:mx-6 mt-3 px-4 h-16 flex items-center justify-between gap-3 rounded-2xl border border-slate-200/80 dark:border-white/[0.08] bg-white/80 dark:bg-[#0D1324]/70 backdrop-blur-2xl shadow-sm dark:shadow-glass">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              aria-label="Toggle navigation menu"
              className="md:hidden glass-button-secondary p-2"
            >
              {mobileOpen ? (
                <X className="h-4 w-4" />
              ) : (
                <Menu className="h-4 w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={() => setPaletteOpen(true)}
              className="glass-input flex items-center justify-between gap-2.5 min-w-0 w-full max-w-[180px] xl:max-w-xs px-3 py-2 text-xs text-slate-500 dark:text-slate-400 hover:border-violet-400/50"
            >
              <span className="flex items-center gap-2 truncate">
                <Search className="h-3.5 w-3.5 shrink-0 text-[#22D3EE]" />
                <span className="truncate">
                  Global search &amp; commands...
                </span>
              </span>
              <kbd className="hidden sm:inline-flex items-center gap-0.5 rounded-md bg-white/70 dark:bg-white/[0.06] border border-slate-200 dark:border-white/[0.1] px-1.5 py-0.5 text-[10px] font-mono shrink-0">
                <Command className="h-2.5 w-2.5" />K
              </kbd>
            </button>

            <select
              aria-label="Active project selector"
              value={selectedProjectId ?? ""}
              onChange={(e) => setSelectedProjectId(e.target.value || null)}
              className="hidden sm:block glass-input min-w-0 w-full max-w-[165px] lg:max-w-[210px] xl:max-w-[240px] px-3 py-2 text-xs font-medium truncate whitespace-nowrap"
            >
              <option value="">All Projects</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.code} — {p.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <Link
              to="/settings"
              title="System Readiness Status"
              className="hidden sm:inline-flex items-center gap-2 rounded-full border border-slate-200/80 dark:border-white/[0.1] bg-white/60 dark:bg-white/[0.04] px-3 py-1.5 text-[11px] font-medium backdrop-blur-md hover:border-cyan-400/40 transition"
            >
              <span className="relative flex h-2 w-2">
                {healthStatus === "ready" && (
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#22C55E] opacity-75" />
                )}
                <span
                  className={`relative inline-flex rounded-full h-2 w-2 ${
                    healthStatus === "ready"
                      ? "bg-[#22C55E]"
                      : healthStatus === "degraded"
                        ? "bg-[#F59E0B]"
                        : "bg-slate-400"
                  }`}
                />
              </span>
              {healthStatus === "ready"
                ? "Operational"
                : healthStatus === "degraded"
                  ? "Degraded"
                  : "Checking"}
            </Link>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((p) => !p);
                  setProfileOpen(false);
                }}
                aria-label="Notifications"
                className="glass-button-secondary p-2 relative"
              >
                <Bell className="h-4 w-4 text-slate-500 dark:text-slate-300" />
                {recentJobs.some((j) => j.status === "failed") && (
                  <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#F43F5E]" />
                )}
              </button>

              <AnimatePresence>
                {notifOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 8, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    className="glass-elevated absolute right-0 mt-2.5 w-80 p-3.5 z-40 space-y-2.5"
                  >
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span>Recent Job Activity</span>
                      <span className="font-mono text-[10px] text-[#22D3EE]">
                        {recentJobs.length} recent
                      </span>
                    </div>
                    {recentJobs.length === 0 ? (
                      <div className="text-xs text-slate-500 py-2">
                        No recent background jobs.
                      </div>
                    ) : (
                      <ul className="space-y-1.5 text-xs">
                        {recentJobs.map((j) => (
                          <li
                            key={j.id}
                            className="rounded-xl border border-slate-200/70 dark:border-white/[0.06] bg-white/60 dark:bg-white/[0.04] p-2.5 flex items-center justify-between gap-2"
                          >
                            <span className="truncate">
                              {j.result_summary || j.job_type}
                            </span>
                            <span
                              className={`font-mono text-[10px] uppercase shrink-0 ${
                                j.status === "completed"
                                  ? "text-[#22C55E]"
                                  : j.status === "failed"
                                    ? "text-[#F43F5E]"
                                    : "text-[#F59E0B]"
                              }`}
                            >
                              {j.status}
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="glass-button-secondary p-2"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4 text-cyan-300" />
              ) : (
                <Moon className="h-4 w-4 text-slate-600" />
              )}
            </button>

            <Link
              to="/settings"
              aria-label="Settings shortcut"
              className="hidden sm:flex glass-button-secondary p-2"
            >
              <Settings className="h-4 w-4 text-slate-500 dark:text-slate-300" />
            </Link>

            {/* User Profile Menu */}
            {user && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => {
                    setProfileOpen((p) => !p);
                    setNotifOpen(false);
                  }}
                  className="glass-button-secondary px-2.5 py-1.5 text-xs"
                >
                  <span className="h-6 w-6 rounded-lg bg-gradient-to-br from-[#8B5CF6] to-[#22D3EE] text-white text-[10px] font-bold flex items-center justify-center">
                    {user.full_name.slice(0, 1).toUpperCase()}
                  </span>
                  <span className="hidden lg:inline truncate max-w-[110px]">
                    {user.full_name}
                  </span>
                </button>

                <AnimatePresence>
                  {profileOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.97 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 6, scale: 0.97 }}
                      transition={{ duration: 0.16 }}
                      className="glass-elevated absolute right-0 mt-2.5 w-60 p-3.5 z-40 space-y-2 text-xs"
                    >
                      <div className="pb-2.5 border-b border-slate-200/70 dark:border-white/[0.08]">
                        <div className="font-semibold truncate">
                          {user.full_name}
                        </div>
                        <div className="text-slate-400 truncate">
                          {user.email}
                        </div>
                        <div className="font-mono text-[10px] uppercase text-[#22D3EE] mt-1">
                          Role: {user.role}
                        </div>
                      </div>
                      <Link
                        to="/settings"
                        onClick={() => setProfileOpen(false)}
                        className="block px-2.5 py-1.5 rounded-lg hover:bg-white/10 transition"
                      >
                        Settings &amp; Diagnostics
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="w-full flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-[#F43F5E] hover:bg-rose-500/10 transition"
                      >
                        <LogOut className="h-3.5 w-3.5" /> Sign Out
                      </button>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>
        </header>

        {/* Mobile Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="md:hidden mx-3 mt-2 glass-elevated p-3 space-y-2 z-30"
            >
              <select
                aria-label="Mobile active project selector"
                value={selectedProjectId ?? ""}
                onChange={(e) => setSelectedProjectId(e.target.value || null)}
                className="sm:hidden glass-input w-full px-3 py-2 text-xs font-medium"
              >
                <option value="">All Projects</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.code} — {p.name}
                  </option>
                ))}
              </select>
              <div className="space-y-1">
                {visibleNav.map(({ to, label, icon: Icon }) => (
                  <NavLink
                    key={to}
                    to={to}
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white/10"
                  >
                    <Icon className="h-4 w-4 text-[#22D3EE]" />
                    {label}
                  </NavLink>
                ))}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        <motion.main
          key={location.pathname}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.24, ease: "easeOut" }}
          className="flex-1 p-3 sm:p-5 lg:p-6 max-w-[1440px] w-full mx-auto"
        >
          {children}
        </motion.main>
      </div>
    </div>
  );
}
