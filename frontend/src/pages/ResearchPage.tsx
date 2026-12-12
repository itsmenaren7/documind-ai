import { useEffect, useState, type FormEvent } from "react";
import ReactMarkdown from "react-markdown";
import { Link, useSearchParams } from "react-router-dom";
import { motion } from "framer-motion";
import {
  Copy,
  Eraser,
  Plus,
  RefreshCw,
  Search,
  Send,
  Sparkles,
} from "lucide-react";
import { api, ApiError } from "../api/client";
import { CitationCard } from "../components/CitationCard";
import { NeuralMeshVisual } from "../components/NeuralMeshVisual";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { useProjects } from "../context/ProjectContext";
import { useToast } from "../context/ToastContext";
import type { CitationItem, DocumentItem, ResearchSession } from "../types/api";
import {
  DOMAIN_PROMPTS,
  PROMPT_DOMAIN_LABELS,
  detectPromptDomain,
  type PromptDomain,
  type PromptDomainChoice,
} from "../utils/domainPrompts";

export function ResearchPage() {
  const { projects, selectedProjectId } = useProjects();
  const [searchParams, setSearchParams] = useSearchParams();
  const [docs, setDocs] = useState<DocumentItem[]>([]);
  const [sessions, setSessions] = useState<ResearchSession[]>([]);
  const [activeSession, setActiveSession] = useState<ResearchSession | null>(
    null,
  );
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [question, setQuestion] = useState(() => searchParams.get("q") ?? "");
  const [convSearch, setConvSearch] = useState("");
  const [mode, setMode] = useState<
    "analyst" | "simplified" | "summary" | "fact_extract"
  >("analyst");
  const [asking, setAsking] = useState(false);
  const [streamingText, setStreamingText] = useState<string | null>(null);
  const [clearOpen, setClearOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inspectedCit, setInspectedCit] = useState<CitationItem | null>(null);
  const [promptDomainChoice, setPromptDomainChoice] =
    useState<PromptDomainChoice>("auto");
  const { notify } = useToast();

  const selectedDocs = docs.filter((d) => selectedDocIds.includes(d.id));
  const activeProjectSector =
    projects.find(
      (p) => p.id === (selectedProjectId ?? selectedDocs[0]?.project_id ?? ""),
    )?.sector ?? null;
  const detectedDomain = detectPromptDomain(selectedDocs, activeProjectSector);
  const activePromptDomain =
    promptDomainChoice === "auto" ? detectedDomain : promptDomainChoice;
  const promptSuggestions = DOMAIN_PROMPTS[activePromptDomain];

  useEffect(() => {
    const prefill = searchParams.get("q");
    if (prefill) {
      setQuestion(prefill);
      setSearchParams({}, { replace: true });
    }
  }, [searchParams, setSearchParams]);

  useEffect(() => {
    const init = async () => {
      try {
        const [docList, sessionList] = await Promise.all([
          api.listDocuments({
            project_id: selectedProjectId,
            status: "completed",
          }),
          api.listSessions(),
        ]);
        setDocs(docList);
        setSessions(sessionList);
        if (sessionList.length > 0) {
          const full = await api.getSession(sessionList[0].id);
          setActiveSession(full);
          setSelectedDocIds(
            full.selected_document_ids.length > 0
              ? full.selected_document_ids
              : docList.map((d) => d.id),
          );
        } else {
          setSelectedDocIds(docList.map((d) => d.id));
        }
      } catch (err) {
        setError(
          err instanceof ApiError
            ? err.message
            : "Failed to initialize AI assistant.",
        );
      }
    };
    void init();
  }, [selectedProjectId]);

  const handleNewSession = async () => {
    setError(null);
    try {
      const created = await api.createSession({
        title: "New Research Session",
        selected_document_ids: selectedDocIds,
        project_id: selectedProjectId,
      });
      setSessions((prev) => [created, ...prev]);
      setActiveSession(created);
      setInspectedCit(null);
      notify("Created new research conversation", "info");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to create session.",
      );
    }
  };

  const handleSelectSession = async (id: string) => {
    try {
      const full = await api.getSession(id);
      setActiveSession(full);
      setInspectedCit(null);
      if (full.selected_document_ids.length > 0) {
        setSelectedDocIds(full.selected_document_ids);
      }
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to load session.",
      );
    }
  };

  const handleClearSession = async () => {
    if (!activeSession) return;
    try {
      const updated = await api.clearSession(activeSession.id);
      setActiveSession(updated);
      setInspectedCit(null);
      notify("Conversation cleared", "info");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to clear conversation.",
      );
    } finally {
      setClearOpen(false);
    }
  };

  const handleRegenerate = async () => {
    if (!activeSession) return;
    setAsking(true);
    setError(null);
    try {
      await api.regenerateAnswer(activeSession.id, mode);
      const updated = await api.getSession(activeSession.id);
      setActiveSession(updated);
      notify("Regenerated grounded response", "success");
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : "Unable to regenerate response.",
      );
    } finally {
      setAsking(false);
    }
  };

  const toggleDoc = (id: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const submitQuestion = async (rawQuestion: string) => {
    const trimmed = rawQuestion.trim();
    if (!trimmed) return;
    setAsking(true);
    setError(null);
    setStreamingText("");
    try {
      let session = activeSession;
      if (!session) {
        session = await api.createSession({
          title: trimmed.slice(0, 70),
          selected_document_ids: selectedDocIds,
          project_id: selectedProjectId,
        });
        setSessions((prev) => [session!, ...prev]);
      }

      const finalMsg = await api.streamQuestion(
        session.id,
        {
          question: trimmed,
          document_ids: selectedDocIds.length > 0 ? selectedDocIds : undefined,
          mode,
          top_k: 6,
        },
        (delta) => setStreamingText((prev) => (prev ?? "") + delta),
      );
      if (finalMsg.citations_json.length > 0) {
        setInspectedCit(finalMsg.citations_json[0]);
      }
      const updated = await api.getSession(session.id);
      setActiveSession(updated);
      setSessions((prev) =>
        prev.map((s) => (s.id === updated.id ? updated : s)),
      );
      setQuestion("");
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Failed to get AI response.",
      );
    } finally {
      setStreamingText(null);
      setAsking(false);
    }
  };

  const handleAsk = async (e: FormEvent) => {
    e.preventDefault();
    await submitQuestion(question);
  };

  const copyAnswer = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      notify("Response copied to clipboard", "success");
    } catch {
      notify("Clipboard unavailable", "info");
    }
  };

  const visibleMessages = (activeSession?.messages ?? []).filter(
    (m) =>
      !convSearch.trim() ||
      m.content.toLowerCase().includes(convSearch.toLowerCase()),
  );

  return (
    <div className="grid lg:grid-cols-12 gap-5">
      <ConfirmDialog
        open={clearOpen}
        title="Clear Conversation"
        message="Remove all messages in this conversation while preserving your documents?"
        confirmLabel="Clear Messages"
        destructive
        onConfirm={() => void handleClearSession()}
        onCancel={() => setClearOpen(false)}
      />

      {/* Left Glass Column: Sessions, Document Scope, Source Inspection Panel */}
      <aside className="lg:col-span-4 space-y-4">
        <div className="glass-panel p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Conversations
            </h2>
            <button
              type="button"
              onClick={() => void handleNewSession()}
              className="glass-button-primary px-3 py-1.5 text-xs"
            >
              <Plus className="h-3.5 w-3.5" /> New
            </button>
          </div>
          {sessions.length === 0 ? (
            <p className="text-xs text-slate-500">
              Ask a question to start a conversation.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {sessions.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => void handleSelectSession(s.id)}
                  className={`w-full text-left px-3 py-2 rounded-xl text-xs truncate transition border ${
                    activeSession?.id === s.id
                      ? "bg-violet-500/20 border-violet-400/40 text-white font-semibold"
                      : "border-transparent hover:bg-white/[0.06] text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {s.title}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="glass-panel p-4 space-y-2.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
              Document Scope ({selectedDocIds.length})
            </h2>
            {docs.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  setSelectedDocIds(
                    selectedDocIds.length === docs.length
                      ? []
                      : docs.map((d) => d.id),
                  )
                }
                className="text-[11px] text-[#22D3EE] hover:underline"
              >
                {selectedDocIds.length === docs.length ? "Clear" : "All"}
              </button>
            )}
          </div>
          {docs.length === 0 ? (
            <p className="text-xs text-slate-500">
              No processed documents in current scope.
            </p>
          ) : (
            <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1">
              {docs.map((d) => (
                <label
                  key={d.id}
                  className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg hover:bg-white/[0.04] text-xs cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedDocIds.includes(d.id)}
                    onChange={() => toggleDoc(d.id)}
                    className="accent-[#8B5CF6]"
                  />
                  <span className="truncate">{d.original_filename}</span>
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Dedicated Source Inspection Panel */}
        <div className="glass-panel p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[11px] font-mono uppercase tracking-wider text-[#22D3EE]">
              Source Inspection Panel
            </h2>
            {inspectedCit && (
              <span className="font-mono text-[10px] rounded-md bg-violet-500/20 border border-violet-400/30 px-2 py-0.5 text-violet-300">
                [{inspectedCit.passage_id}]
              </span>
            )}
          </div>
          {!inspectedCit ? (
            <p className="text-xs text-slate-500 leading-relaxed">
              Click any citation badge in an AI response to inspect its exact
              extracted passage and vector proximity score here.
            </p>
          ) : (
            <motion.div
              key={`${inspectedCit.document_id}-${inspectedCit.passage_id}`}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              className="space-y-2.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <Link
                  to={`/documents/${inspectedCit.document_id}`}
                  className="font-semibold text-[#22D3EE] hover:underline truncate"
                >
                  {inspectedCit.document_name}
                </Link>
                <span className="font-mono text-slate-300 shrink-0">
                  Page {inspectedCit.page_number}
                </span>
              </div>
              <div className="text-[11px] text-slate-400">
                Vector relevance:{" "}
                <strong className="text-[#34D399]">
                  {Math.round(inspectedCit.retrieval_similarity * 100)}%
                </strong>{" "}
                (proximity, not factual certainty)
              </div>
              <div className="rounded-xl bg-[#080B16]/80 border border-white/[0.08] p-3.5 leading-relaxed text-slate-200">
                {inspectedCit.excerpt}
              </div>
            </motion.div>
          )}
        </div>
      </aside>

      {/* Main Conversational Glass Workspace */}
      <section className="lg:col-span-8 flex flex-col glass-panel overflow-hidden min-h-[640px]">
        <div className="p-4 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-3 bg-white/[0.02]">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-bold text-base">AI Research Assistant</h1>
              {asking && (
                <span className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/30 bg-cyan-500/10 px-2.5 py-0.5 text-[10px] font-mono text-[#22D3EE]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#22D3EE] animate-ping" />
                  SYNTHESIZING
                </span>
              )}
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Grounded streaming synthesis with verifiable document citations.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                placeholder="Search chat..."
                className="glass-input w-36 pl-7 pr-2.5 py-1.5 text-xs"
              />
            </div>
            <select
              aria-label="Response mode"
              value={mode}
              onChange={(e) =>
                setMode(
                  e.target.value as
                    | "analyst"
                    | "simplified"
                    | "summary"
                    | "fact_extract",
                )
              }
              className="glass-input px-2.5 py-1.5 text-xs font-medium"
            >
              <option value="analyst">Analyst</option>
              <option value="simplified">Simplified</option>
              <option value="summary">Summary</option>
              <option value="fact_extract">Key Facts</option>
            </select>
            {activeSession && activeSession.messages.length > 0 && (
              <>
                <button
                  type="button"
                  disabled={asking}
                  onClick={() => void handleRegenerate()}
                  title="Regenerate last response"
                  className="glass-button-secondary px-2.5 py-1.5 text-xs"
                >
                  <RefreshCw className="h-3 w-3" /> Regenerate
                </button>
                <button
                  type="button"
                  onClick={() => setClearOpen(true)}
                  title="Clear conversation"
                  className="glass-button-secondary px-2.5 py-1.5 text-xs text-[#F43F5E]"
                >
                  <Eraser className="h-3 w-3" /> Clear
                </button>
              </>
            )}
          </div>
        </div>

        {/* Prompt Chips */}
        <div className="px-4 py-2.5 border-b border-white/[0.06] bg-white/[0.015] flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-400">
            <Sparkles className="h-3 w-3 text-[#8B5CF6]" /> Prompts:
          </span>
          <select
            aria-label="Prompt field"
            value={promptDomainChoice}
            onChange={(e) =>
              setPromptDomainChoice(e.target.value as PromptDomainChoice)
            }
            className="glass-input px-2 py-1 text-[11px] font-medium text-[#22D3EE]"
          >
            <option value="auto">
              Auto ({PROMPT_DOMAIN_LABELS[detectedDomain]})
            </option>
            {(Object.keys(PROMPT_DOMAIN_LABELS) as PromptDomain[]).map(
              (domain) => (
                <option key={domain} value={domain}>
                  {PROMPT_DOMAIN_LABELS[domain]}
                </option>
              ),
            )}
          </select>
          {promptSuggestions.map((s) => (
            <button
              key={s}
              type="button"
              disabled={asking}
              onClick={() => void submitQuestion(s)}
              className="rounded-full border border-white/[0.1] bg-white/[0.04] hover:border-violet-400/50 hover:bg-violet-500/15 px-3 py-1 text-[11px] transition"
            >
              {s}
            </button>
          ))}
        </div>

        {error && (
          <div className="m-4 rounded-xl bg-rose-500/10 border border-rose-500/30 p-3 text-xs text-[#F43F5E]">
            {error}
          </div>
        )}

        <div className="flex-1 p-4 space-y-4 overflow-y-auto max-h-[470px]">
          {visibleMessages.length === 0 && streamingText === null ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-10 space-y-3">
              <NeuralMeshVisual compact />
              <div className="text-sm font-semibold text-slate-200">
                Neural Workspace Ready
              </div>
              <p className="text-xs text-slate-400 max-w-sm">
                Select documents on the left and ask a question below to
                synthesize grounded answers with page-level evidence.
              </p>
            </div>
          ) : (
            visibleMessages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                className={`rounded-2xl p-4 space-y-3 backdrop-blur-xl ${
                  msg.role === "user"
                    ? "bg-gradient-to-br from-violet-500/20 to-blue-500/15 border border-violet-400/30 ml-8 sm:ml-14"
                    : "bg-[#080B16]/65 border border-white/[0.09] mr-4 sm:mr-10 shadow-glass"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span
                    className={`text-[10px] font-mono uppercase tracking-wider ${
                      msg.role === "user"
                        ? "text-violet-300"
                        : "text-[#22D3EE]"
                    }`}
                  >
                    {msg.role === "user" ? "User Query" : "DocuMind Analyst"}
                  </span>
                  {msg.role === "assistant" && (
                    <button
                      type="button"
                      onClick={() => void copyAnswer(msg.content)}
                      className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-[#22D3EE] transition"
                    >
                      <Copy className="h-3 w-3" /> Copy
                    </button>
                  )}
                </div>

                <div className="prose-documind">
                  <ReactMarkdown>{msg.content}</ReactMarkdown>
                </div>

                {msg.role === "assistant" &&
                  msg.retrieval_metadata_json?.grounded === false && (
                    <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-[#F59E0B]">
                      Insufficient document evidence found to support a grounded
                      answer.
                    </div>
                  )}

                {msg.citations_json && msg.citations_json.length > 0 && (
                  <div className="space-y-2.5 pt-2.5 border-t border-white/[0.07]">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-slate-400">
                        Verified Source Citations
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {msg.citations_json.map((cit) => (
                          <button
                            key={`${msg.id}-${cit.passage_id}`}
                            type="button"
                            onClick={() => setInspectedCit(cit)}
                            className={`rounded-lg px-2 py-0.5 font-mono text-[11px] border transition ${
                              inspectedCit?.passage_id === cit.passage_id &&
                              inspectedCit?.document_id === cit.document_id
                                ? "bg-gradient-to-r from-violet-500 to-cyan-500 text-white border-transparent shadow-sm"
                                : "border-white/[0.1] bg-white/[0.04] text-slate-300 hover:border-cyan-400/40"
                            }`}
                          >
                            [{cit.passage_id}] {cit.document_name} p.
                            {cit.page_number}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div className="space-y-2">
                      {msg.citations_json.map((cit) => (
                        <CitationCard
                          key={`${msg.id}-card-${cit.passage_id}`}
                          citation={cit}
                          highlighted={
                            inspectedCit?.passage_id === cit.passage_id &&
                            inspectedCit?.document_id === cit.document_id
                          }
                        />
                      ))}
                    </div>
                  </div>
                )}
              </motion.div>
            ))
          )}

          {streamingText !== null && (
            <div className="rounded-2xl p-4 bg-[#080B16]/75 border border-cyan-400/35 mr-4 shadow-cyan-glow space-y-2">
              <div className="flex items-center gap-2 text-[11px] font-mono uppercase text-[#22D3EE]">
                <span className="h-2 w-2 rounded-full bg-[#22D3EE] animate-pulse" />
                Streaming Grounded Response...
              </div>
              <div className="prose-documind">
                <ReactMarkdown>
                  {streamingText || "Retrieving relevant passages..."}
                </ReactMarkdown>
              </div>
            </div>
          )}
        </div>

        <form
          onSubmit={handleAsk}
          className="p-4 border-t border-white/[0.08] bg-white/[0.02] flex gap-2.5"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask a question, follow-up, or request a summary across selected documents..."
            className="glass-input flex-1 px-4 py-2.5 text-sm"
          />
          <button
            type="submit"
            disabled={asking || !question.trim()}
            className="glass-button-primary px-5 py-2.5 text-sm"
          >
            <Send className="h-4 w-4" />
            {asking ? "Analyzing..." : "Ask"}
          </button>
        </form>
      </section>
    </div>
  );
}
