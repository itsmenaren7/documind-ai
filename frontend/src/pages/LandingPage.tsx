import { useState } from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Cpu,
  FileSearch,
  GitCompare,
  Layers,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { NeuralMeshVisual } from "../components/NeuralMeshVisual";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const PIPELINE_STAGES = [
  {
    id: "extract",
    step: "01",
    title: "Validate & Extract",
    icon: FileSearch,
    headline: "Magic-byte guard + PyMuPDF + OCR detection",
    detail:
      "Every upload is checked for PDF/DOCX/XLSX extension, file size limits, and binary signatures. PyMuPDF, python-docx, and openpyxl extract page-numbered text while flagging image-only scans for Tesseract OCR.",
    sample:
      "Page 1 -> 452 chars extracted · OCR: not required · SHA-256 verified",
  },
  {
    id: "chunk",
    step: "02",
    title: "Clean & Chunk",
    icon: Layers,
    headline: "NFKC normalization + boundary-aware overlap",
    detail:
      "Hyphenated line wraps and invisible characters are stripped. Documents split at paragraph and sentence boundaries (1,000 chars / 200 overlap) without losing page attribution.",
    sample: "Chunk #0 [Page 1, ~110 tokens] -> Preserves complete clauses",
  },
  {
    id: "vector",
    step: "03",
    title: "Embed & Retrieve",
    icon: Cpu,
    headline: "384-d embeddings + pgvector HNSW cosine search",
    detail:
      "Dense vectors are stored per tenant in PostgreSQL pgvector (with HNSW cosine indexing). Queries filter strictly by owner_id and your selected document scope before scoring.",
    sample:
      "Cosine similarity: 0.84 (Vector proximity, never presented as truth)",
  },
  {
    id: "cite",
    step: "04",
    title: "Ground & Cite",
    icon: ShieldCheck,
    headline: "Prompt-injection isolation + [P#] verification",
    detail:
      "Retrieved chunks are wrapped in escaped <source_passage> tags as untrusted data. Answers cite exact [P1] passage IDs, or explicitly state when evidence is unavailable.",
    sample:
      '"MEP ducting lags by 9 days [P1]" -> dubai_site_b_qa_audit.pdf, p. 1',
  },
];

const FEATURES = [
  {
    icon: FileSearch,
    title: "Multi-Format Extraction & OCR",
    desc: "Extracts text and metadata from PDF, DOCX, and XLSX safely while routing scanned PDFs through OCR.",
  },
  {
    icon: Layers,
    title: "pgvector Semantic RAG",
    desc: "Boundary-aware chunking, dense vector embeddings, and cosine similarity retrieval with strict page citations.",
  },
  {
    icon: GitCompare,
    title: "Cross-Document Comparison",
    desc: "Compare 2 or more documents to surface similarities, differences, conflicting metrics, and coverage gaps.",
  },
  {
    icon: Sparkles,
    title: "Structured Intelligence Reports",
    desc: "Generate executive summaries, risk briefs, and key extractions exportable as PDF, CSV, Markdown, or JSON.",
  },
  {
    icon: ShieldCheck,
    title: "Security-First Isolation",
    desc: "Tenant-scoped RBAC, magic-byte validation, runtime security probes, and prompt-injection isolation.",
  },
];

export function LandingPage() {
  const { user } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeStage, setActiveStage] = useState(PIPELINE_STAGES[0].id);

  const selectedStage =
    PIPELINE_STAGES.find((s) => s.id === activeStage) ?? PIPELINE_STAGES[0];

  return (
    <div className="min-h-screen glass-canvas relative text-slate-900 dark:text-slate-100 overflow-x-hidden">
      <div
        className="pointer-events-none fixed inset-0 glass-grid-overlay"
        aria-hidden="true"
      />

      <header className="sticky top-3 z-30 max-w-6xl mx-auto px-4 sm:px-6 pt-3">
        <div className="glass-panel px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-2.5 font-bold text-base">
            <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-[#8B5CF6] via-[#3B82F6] to-[#22D3EE] flex items-center justify-center text-white shadow-violet-glow">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="tracking-tight bg-gradient-to-r from-slate-900 to-slate-600 dark:from-white dark:to-cyan-200 bg-clip-text text-transparent">
              DOCUMIND AI
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={toggleTheme}
              className="glass-button-secondary px-3 py-1.5 text-xs"
            >
              {theme === "dark" ? "Light Mode" : "Dark Mode"}
            </button>
            {user ? (
              <Link
                to="/dashboard"
                className="glass-button-primary px-4 py-2 text-xs sm:text-sm"
              >
                Open Dashboard
              </Link>
            ) : (
              <Link
                to="/auth"
                className="glass-button-primary px-4 py-2 text-xs sm:text-sm"
              >
                Sign In / Register
              </Link>
            )}
          </div>
        </div>
      </header>

      <main className="relative z-10 max-w-6xl mx-auto px-4 sm:px-6 py-12 space-y-14">
        <motion.section
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="glass-card relative overflow-hidden p-8 sm:p-12"
        >
          <div
            className="pointer-events-none absolute -top-24 -left-16 h-72 w-72 rounded-full bg-violet-600/25 blur-3xl"
            aria-hidden="true"
          />
          <div
            className="pointer-events-none absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-cyan-500/20 blur-3xl"
            aria-hidden="true"
          />

          <div className="relative z-10 grid lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-5">
              <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-cyan-400/30 bg-cyan-500/10 text-[#22D3EE] text-xs font-mono">
                <Sparkles className="h-3.5 w-3.5" />
                AI Document Intelligence &amp; Grounded RAG Platform
              </span>
              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight leading-tight bg-gradient-to-r from-slate-900 via-indigo-700 to-cyan-600 dark:from-white dark:via-violet-200 dark:to-[#22D3EE] bg-clip-text text-transparent">
                Turn Complex Documents into Citation-Backed Knowledge
              </h1>
              <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
                Upload multi-page PDFs, Word docs, and spreadsheets, run vector
                similarity retrieval, ask analyst-grade questions with
                verifiable page citations, and audit runtime security in real
                time.
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <Link
                  to={user ? "/dashboard" : "/auth"}
                  className="glass-button-primary px-6 py-3 text-sm"
                >
                  {user ? "Go to Workspace" : "Launch Research Workspace"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <a
                  href="#interactive-pipeline"
                  className="glass-button-secondary px-6 py-3 text-sm"
                >
                  Explore Architecture
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center">
              <div className="rounded-2xl border border-white/[0.08] bg-[#080B16]/60 backdrop-blur-xl p-5 shadow-glass">
                <NeuralMeshVisual />
              </div>
            </div>
          </div>
        </motion.section>

        {/* Interactive RAG Pipeline Explorer */}
        <section
          id="interactive-pipeline"
          className="glass-panel p-6 sm:p-8 space-y-6"
        >
          <div>
            <h2 className="text-lg font-bold">
              Interactive RAG Pipeline Explorer
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Click any stage below to inspect how DocuMind AI transforms raw
              documents into cited answers.
            </p>
          </div>

          <div className="grid sm:grid-cols-4 gap-3">
            {PIPELINE_STAGES.map((stage) => {
              const Icon = stage.icon;
              const active = stage.id === selectedStage.id;
              return (
                <button
                  key={stage.id}
                  type="button"
                  onClick={() => setActiveStage(stage.id)}
                  className={`text-left rounded-2xl border p-4 backdrop-blur-md transition-all ${
                    active
                      ? "border-violet-400/50 bg-violet-500/15 shadow-violet-glow"
                      : "border-slate-200/80 dark:border-white/[0.08] bg-white/50 dark:bg-white/[0.03] hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-xs font-bold text-[#22D3EE]">
                      {stage.step}
                    </span>
                    <Icon className="h-4 w-4 text-[#8B5CF6]" />
                  </div>
                  <div className="font-semibold text-sm">{stage.title}</div>
                </button>
              );
            })}
          </div>

          <motion.div
            key={selectedStage.id}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-white/[0.08] bg-[#080B16]/70 p-5 space-y-3"
          >
            <div className="flex items-center gap-2 font-semibold text-sm text-white">
              <CheckCircle2 className="h-4 w-4 text-[#34D399]" />
              {selectedStage.headline}
            </div>
            <p className="text-sm text-slate-300 leading-relaxed">
              {selectedStage.detail}
            </p>
            <div className="rounded-xl border border-white/[0.08] bg-black/40 text-[#22D3EE] font-mono text-xs px-3.5 py-2.5">
              {selectedStage.sample}
            </div>
          </motion.div>
        </section>

        <section
          id="capabilities"
          className="grid sm:grid-cols-2 lg:grid-cols-3 gap-5"
        >
          {FEATURES.map(({ icon: Icon, title, desc }) => (
            <motion.div
              key={title}
              whileHover={{ y: -4 }}
              className="glass-card p-6 space-y-3"
            >
              <div className="h-10 w-10 rounded-xl border border-violet-400/30 bg-violet-500/15 text-[#22D3EE] flex items-center justify-center">
                <Icon className="h-5 w-5" />
              </div>
              <h2 className="font-semibold text-base">{title}</h2>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                {desc}
              </p>
            </motion.div>
          ))}
        </section>
      </main>
    </div>
  );
}
