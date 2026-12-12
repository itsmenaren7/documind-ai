import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  BarChart3,
  FileCheck2,
  Files,
  FolderKanban,
  LayoutDashboard,
  MessageSquareText,
  Search,
  Settings,
  ShieldAlert,
  UploadCloud,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

const COMMANDS = [
  {
    label: "Overview — Executive Dashboard",
    to: "/dashboard",
    icon: LayoutDashboard,
    hint: "KPIs & charts",
  },
  {
    label: "Document Intelligence Center",
    to: "/upload",
    icon: UploadCloud,
    hint: "Upload PDF/DOCX/XLSX",
  },
  {
    label: "Document Library",
    to: "/documents",
    icon: Files,
    hint: "Filter, sort & inspect",
  },
  {
    label: "AI Assistant Workspace",
    to: "/research",
    icon: MessageSquareText,
    hint: "Grounded RAG chat",
  },
  {
    label: "Project Analytics",
    to: "/projects",
    icon: FolderKanban,
    hint: "Projects & risks",
  },
  {
    label: "Security Intelligence Center",
    to: "/security",
    icon: ShieldAlert,
    hint: "Live probes & score",
  },
  {
    label: "Audit History",
    to: "/audit",
    icon: Activity,
    hint: "Security & access trail",
    roles: ["admin", "security_analyst", "project_manager"],
  },
  {
    label: "Reports & Export Center",
    to: "/reports",
    icon: FileCheck2,
    hint: "PDF, CSV, MD, JSON",
  },
  {
    label: "Cross-Document Comparison",
    to: "/compare",
    icon: BarChart3,
    hint: "Conflicts & gaps",
  },
  {
    label: "User Management",
    to: "/users",
    icon: Users,
    hint: "RBAC & access control",
    roles: ["admin"],
  },
  {
    label: "Settings & Diagnostics",
    to: "/settings",
    icon: Settings,
    hint: "Providers & /ready",
  },
];

export function CommandPalette({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const [query, setQuery] = useState("");
  const navigate = useNavigate();
  const { user } = useAuth();

  useEffect(() => {
    if (!open) setQuery("");
  }, [open]);

  const filtered = COMMANDS.filter((c) => {
    if (c.roles && (!user || !c.roles.includes(user.role))) return false;
    return (
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      c.hint.toLowerCase().includes(query.toLowerCase())
    );
  });

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          className="fixed inset-0 z-50 flex items-start justify-center pt-20 px-4 bg-[#04060E]/75 backdrop-blur-md"
          onClick={onClose}
        >
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.97 }}
            transition={{ duration: 0.2 }}
            className="glass-elevated w-full max-w-lg overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-200/70 dark:border-white/[0.08]">
              <Search className="h-4 w-4 text-[#22D3EE]" />
              <input
                type="text"
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search pages, security center, projects, reports..."
                className="flex-1 bg-transparent text-sm outline-none placeholder:text-slate-400"
              />
              <button
                type="button"
                onClick={onClose}
                className="p-1 rounded-lg hover:bg-white/10 transition"
                aria-label="Close command palette"
              >
                <X className="h-4 w-4 text-slate-400" />
              </button>
            </div>
            <div className="max-h-80 overflow-y-auto p-2 space-y-1">
              {filtered.length === 0 ? (
                <div className="p-6 text-center text-xs text-slate-500">
                  No matching commands.
                </div>
              ) : (
                filtered.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.to}
                      type="button"
                      onClick={() => {
                        navigate(item.to);
                        onClose();
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl text-left text-xs hover:bg-violet-500/15 dark:hover:bg-white/[0.07] border border-transparent hover:border-violet-400/25 transition"
                    >
                      <span className="flex items-center gap-2.5 font-medium text-slate-800 dark:text-slate-100">
                        <Icon className="h-4 w-4 text-[#8B5CF6]" />
                        {item.label}
                      </span>
                      <span className="text-[11px] font-mono text-slate-400">
                        {item.hint}
                      </span>
                    </button>
                  );
                })
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
