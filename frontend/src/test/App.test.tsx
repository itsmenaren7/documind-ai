import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { CitationCard } from "../components/CitationCard";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastProvider } from "../context/ToastContext";
import { LandingPage } from "../pages/LandingPage";
import { detectPromptDomain } from "../utils/domainPrompts";
import type { DocumentItem } from "../types/api";

describe("DocuMind AI Frontend Components", () => {
  it("renders LandingPage headline and interactive pipeline stage explorer", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <MemoryRouter>
              <LandingPage />
            </MemoryRouter>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>,
    );
    expect(
      screen.getByText(
        /Turn Complex Documents into Citation-Backed Knowledge/i,
      ),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("link", { name: /Launch Research Workspace/i }),
    ).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Ground & Cite/i }));
    expect(
      screen.getByText(/Prompt-injection isolation \+ \[P#\] verification/i),
    ).toBeInTheDocument();
  });

  it("expands CitationCard passage excerpt when clicked", async () => {
    const user = userEvent.setup();
    render(
      <ToastProvider>
        <CitationCard
          citation={{
            passage_id: "P1",
            document_id: "doc-1",
            document_name: "architecture.pdf",
            page_number: 3,
            chunk_index: 2,
            excerpt:
              "pgvector HNSW indexing reduced p95 retrieval latency to 28ms.",
            retrieval_similarity: 0.84,
          }}
        />
      </ToastProvider>,
    );

    expect(screen.getByText("architecture.pdf")).toBeInTheDocument();
    expect(screen.getByText("Page 3")).toBeInTheDocument();
    expect(screen.getByText("84% match")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Passage/i }));
    expect(
      screen.getByText(/pgvector HNSW indexing reduced p95 retrieval latency/i),
    ).toBeInTheDocument();
  });

  it("detects domain-appropriate prompt fields for study material vs construction vs general docs", () => {
    const makeDoc = (original_filename: string): DocumentItem => ({
      id: "doc-1",
      project_id: null,
      filename: original_filename,
      original_filename,
      sha256_hash: "0".repeat(64),
      file_size_bytes: 1024,
      mime_type: "application/pdf",
      file_format: "pdf",
      page_count: 1,
      is_scanned: false,
      ocr_applied: false,
      status: "completed",
      error_message: null,
      metadata_json: {},
      chunk_count: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });

    expect(
      detectPromptDomain([makeDoc("Exam_Important_Questions.docx")], "construction"),
    ).toBe("academic");
    expect(
      detectPromptDomain([makeDoc("Site_Structural_Shop_Drawing_Rev2.pdf")], null),
    ).toBe("construction");
    expect(detectPromptDomain([makeDoc("annual_overview.pdf")], null)).toBe(
      "general",
    );
  });
});
