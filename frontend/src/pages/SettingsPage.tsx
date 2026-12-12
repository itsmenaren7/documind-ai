import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useTheme } from "../context/ThemeContext";
import type { ReadinessResponse, RuntimeSettings } from "../types/api";

export function SettingsPage() {
  const { theme, toggleTheme } = useTheme();
  const [runtime, setRuntime] = useState<RuntimeSettings | null>(null);
  const [readiness, setReadiness] = useState<ReadinessResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.runtimeSettings(), api.readiness()])
      .then(([rt, rd]) => {
        setRuntime(rt);
        setReadiness(rd);
      })
      .catch(() => setError("Unable to load runtime diagnostics."));
  }, []);

  return (
    <div className="space-y-6">
      <div className="glass-panel p-5">
        <h1 className="text-2xl font-bold tracking-tight">
          Application Settings &amp; Health
        </h1>
        <p className="text-xs sm:text-sm text-slate-400">
          Inspect active AI providers, RAG chunking configuration, theme
          preferences, and backend dependency health.
        </p>
      </div>

      <div className="glass-panel p-5 flex items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-sm">Appearance Theme</h2>
          <p className="text-xs text-slate-400">Current theme: {theme}</p>
        </div>
        <button
          type="button"
          onClick={toggleTheme}
          className="glass-button-primary px-4 py-2 text-xs"
        >
          Switch to {theme === "dark" ? "Light" : "Dark"} Mode
        </button>
      </div>

      {error && (
        <div className="glass-panel border-rose-500/30 p-3 text-xs text-[#F43F5E]">
          {error}
        </div>
      )}

      {runtime && (
        <div className="glass-panel p-5 space-y-4">
          <h2 className="font-semibold text-sm text-[#22D3EE]">
            Runtime Configuration (Non-Secret)
          </h2>
          <dl className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
              <dt className="text-slate-400">Environment</dt>
              <dd className="font-semibold font-mono mt-1">{runtime.app_env}</dd>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
              <dt className="text-slate-400">LLM Provider / Model</dt>
              <dd className="font-semibold font-mono mt-1 text-[#A78BFA]">
                {runtime.llm_provider} ({runtime.llm_model})
              </dd>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
              <dt className="text-slate-400">Embedding Provider / Model</dt>
              <dd className="font-semibold font-mono mt-1 text-[#22D3EE]">
                {runtime.embedding_provider} ({runtime.embedding_model})
              </dd>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
              <dt className="text-slate-400">Chunking Strategy</dt>
              <dd className="font-semibold font-mono mt-1">
                {runtime.chunk_size_chars} chars / {runtime.chunk_overlap_chars}{" "}
                overlap
              </dd>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
              <dt className="text-slate-400">Database &amp; Queue</dt>
              <dd className="font-semibold font-mono mt-1">
                {runtime.database_dialect} · {runtime.task_backend}
              </dd>
            </div>
            <div className="rounded-xl border border-white/[0.06] bg-white/[0.03] p-3.5">
              <dt className="text-slate-400">OCR Engine (Tesseract)</dt>
              <dd className="font-semibold font-mono mt-1">
                {runtime.ocr_available ? "Available" : "Unavailable on host"}
              </dd>
            </div>
          </dl>
        </div>
      )}

      {readiness && (
        <div className="glass-panel p-5 space-y-4">
          <h2 className="font-semibold text-sm">
            Dependency Readiness ({readiness.status})
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
              <div className="text-slate-400">Database</div>
              <div className="font-semibold uppercase font-mono mt-1 text-[#22C55E]">
                {readiness.checks.database}
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
              <div className="text-slate-400">Redis</div>
              <div className="font-semibold uppercase font-mono mt-1">
                {readiness.checks.redis.status}
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
              <div className="text-slate-400">Worker</div>
              <div className="font-semibold uppercase font-mono mt-1">
                {readiness.checks.worker.status}
              </div>
            </div>
            <div className="rounded-xl border border-white/[0.07] bg-white/[0.03] p-3.5">
              <div className="text-slate-400">Failed Jobs</div>
              <div className="font-semibold font-mono mt-1">
                {readiness.metrics.failed_background_jobs}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
