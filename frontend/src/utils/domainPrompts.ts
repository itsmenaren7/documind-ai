import type { DocumentItem } from "../types/api";

export type PromptDomain =
  | "general"
  | "academic"
  | "construction"
  | "technical"
  | "legal"
  | "finance";

export type PromptDomainChoice = "auto" | PromptDomain;

export const PROMPT_DOMAIN_LABELS: Record<PromptDomain, string> = {
  general: "General",
  academic: "Study / Academic",
  construction: "Construction / Site",
  technical: "Engineering / Tech",
  legal: "Legal / Compliance",
  finance: "Finance / Business",
};

export const DOMAIN_PROMPTS: Record<PromptDomain, string[]> = {
  academic: [
    "Generate structured exam-ready answers for key questions",
    "Explain core concepts, principles, and formulas step by step",
    "Group important topics by unit, priority, or difficulty",
    "Create practice quiz questions based on this study material",
  ],
  construction: [
    "Where are we lagging behind and what caused delays?",
    "Which areas show quality defects, snags, or safety risks?",
    "Summarize technical submittal comments and approval conditions",
    "Explain key engineering tolerances and site requirements clearly",
  ],
  technical: [
    "Summarize the system architecture and key design decisions",
    "Identify performance bottlenecks, edge cases, or technical risks",
    "Extract configuration parameters, specs, and operational limits",
    "Explain complicated technical mechanisms in plain language",
  ],
  legal: [
    "Summarize key obligations, milestones, and deliverables",
    "Identify compliance gaps, liabilities, or risky clauses",
    "Extract governing terms, deadlines, and exception conditions",
    "Translate complex legal clauses into plain language",
  ],
  finance: [
    "Summarize key financial metrics, totals, and cost drivers",
    "Highlight budget variances, overruns, or billing anomalies",
    "Compare financial figures and trends across sections",
    "Create an executive briefing of key fiscal takeaways",
  ],
  general: [
    "Summarize the main objectives and key findings",
    "Extract the most important facts, figures, and takeaways",
    "Identify open risks, gaps, or unresolved questions",
    "Explain complex sections in simple, plain language",
  ],
};

const DOMAIN_KEYWORDS: Array<{ domain: PromptDomain; pattern: RegExp }> = [
  {
    domain: "academic",
    pattern:
      /\b(question|questions|important_questions|exam|syllabus|study|lecture|notes|unit|chapter|assignment|homework|quiz|tutorial|lab|thesis|course|semester|curriculum|physics|chemistry|calculus|mathematics|textbook)\b/i,
  },
  {
    domain: "construction",
    pattern:
      /\b(grc|mep|rfi|boq|submittal|shop_?drawing|facade|balcony|concrete|rebar|plaster|sealant|contractor|subcontractor|tower|building|marina|snag|inspection|waterproofing|site)\b/i,
  },
  {
    domain: "legal",
    pattern:
      /\b(contract|agreement|nda|policy|clause|compliance|regulation|gdpr|hipaa|iso|sla|liability|indemnity|arbitration|terms)\b/i,
  },
  {
    domain: "finance",
    pattern:
      /\b(invoice|budget|financial|revenue|expense|forecast|balance_?sheet|p&l|profit|audit_?report|aed|usd|tax|valuation|ledger)\b/i,
  },
  {
    domain: "technical",
    pattern:
      /\b(architecture|api|system|database|pgvector|latency|benchmark|deployment|docker|kubernetes|protocol|spec|rfc|manual|datasheet)\b/i,
  },
];

function extractDocSignalText(doc: DocumentItem): string {
  const metaParts: string[] = [];
  if (doc.metadata_json && typeof doc.metadata_json === "object") {
    for (const [key, val] of Object.entries(doc.metadata_json)) {
      if (
        (key === "title" ||
          key === "subject" ||
          key === "keywords" ||
          key === "category") &&
        typeof val === "string"
      ) {
        metaParts.push(val);
      }
    }
  }
  return `${doc.original_filename} ${metaParts.join(" ")}`.replace(/[_-]+/g, " ");
}

/** Infer the best-matching prompt domain from selected documents first, then project sector. */
export function detectPromptDomain(
  selectedDocs: DocumentItem[],
  projectSector?: string | null,
): PromptDomain {
  if (selectedDocs.length > 0) {
    const corpus = selectedDocs.map(extractDocSignalText).join(" ");
    for (const rule of DOMAIN_KEYWORDS) {
      if (rule.pattern.test(corpus)) {
        return rule.domain;
      }
    }
  }

  const sector = (projectSector ?? "").toLowerCase();
  if (sector.includes("academic") || sector.includes("education") || sector.includes("study")) {
    return "academic";
  }
  if (sector.includes("construction") || sector.includes("infrastructure")) {
    return "construction";
  }
  if (sector.includes("legal") || sector.includes("compliance")) {
    return "legal";
  }
  if (sector.includes("finance") || sector.includes("business")) {
    return "finance";
  }
  if (sector.includes("engineering") || sector.includes("tech") || sector.includes("software")) {
    return "technical";
  }
  return "general";
}
