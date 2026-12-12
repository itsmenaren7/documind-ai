import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { motion } from "framer-motion";
import { Lock, ShieldCheck, Sparkles } from "lucide-react";
import { ApiError } from "../api/client";
import { useAuth } from "../context/AuthContext";

export function AuthPage() {
  const { login, register } = useAuth();
  const navigate = useNavigate();
  const [mode, setMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, fullName, password);
      }
      navigate("/dashboard");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Authentication failed.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 glass-canvas relative overflow-hidden">
      <div
        className="pointer-events-none fixed inset-0 glass-grid-overlay"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -top-32 left-1/4 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none absolute -bottom-32 right-1/4 h-96 w-96 rounded-full bg-cyan-500/15 blur-3xl"
        aria-hidden="true"
      />

      <motion.div
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="glass-elevated relative z-10 w-full max-w-md p-8 space-y-6"
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-11 w-11 rounded-2xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] flex items-center justify-center text-white shadow-violet-glow">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight">DocuMind AI</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {mode === "login"
                  ? "Sign in to your intelligence workspace"
                  : "Create an enterprise workspace account"}
              </p>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-mono text-[#34D399]">
            <ShieldCheck className="h-3 w-3" /> JWT
          </span>
        </div>

        <div className="grid grid-cols-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-100/70 dark:bg-white/[0.04] p-1 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`py-2 rounded-lg transition ${
              mode === "login"
                ? "bg-white dark:bg-[#0D1324] shadow-sm font-semibold text-slate-900 dark:text-white border border-white/10"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`py-2 rounded-lg transition ${
              mode === "register"
                ? "bg-white dark:bg-[#0D1324] shadow-sm font-semibold text-slate-900 dark:text-white border border-white/10"
                : "text-slate-500 dark:text-slate-400"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl bg-rose-500/10 border border-rose-500/30 px-3.5 py-2.5 text-xs text-[#F43F5E]"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === "register" && (
            <div>
              <label
                className="block text-xs font-medium mb-1.5"
                htmlFor="fullName"
              >
                Full Name
              </label>
              <input
                id="fullName"
                type="text"
                required
                minLength={2}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Tariq Al-Mansoor"
                className="glass-input w-full px-3.5 py-2.5 text-sm"
              />
            </div>
          )}

          <div>
            <label
              className="block text-xs font-medium mb-1.5"
              htmlFor="email"
            >
              Email Address
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="researcher@documind.ai"
              className="glass-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <div>
            <label
              className="block text-xs font-medium mb-1.5"
              htmlFor="password"
            >
              Password
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={mode === "register" ? 8 : 1}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="At least 8 characters"
              className="glass-input w-full px-3.5 py-2.5 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="glass-button-primary w-full py-2.5 text-sm"
          >
            <Lock className="h-4 w-4" />
            {submitting
              ? "Please wait..."
              : mode === "login"
                ? "Sign In"
                : "Create Researcher Account"}
          </button>
        </form>
      </motion.div>
    </div>
  );
}
