import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { COLORS, FONT_MONO, FONT_SANS, GLASS_SURFACE } from "../theme";

const STAGES = [
  { step: "01", title: "Document Ingestion", detail: "PDF · DOCX · XLSX + SHA-256", color: COLORS.blue },
  { step: "02", title: "Text Extraction", detail: "PyMuPDF + OCR Normalization", color: COLORS.cyan },
  { step: "03", title: "Intelligent Chunking", detail: "Boundary-Aware 1000c Overlap", color: COLORS.violet },
  { step: "04", title: "Embedding Generation", detail: "384-d Normalized Vectors", color: COLORS.pink },
  { step: "05", title: "Vector Search", detail: "pgvector HNSW Cosine Match", color: COLORS.mint },
];

export const Scene3Pipeline: React.FC = () => {
  const frame = useCurrentFrame(); // 0..150 (30 frames = 1s per stage)
  const { fps } = useVideoConfig();

  const headerIn = spring({ frame, fps, config: { damping: 16 } });
  const activeStage = Math.min(4, Math.floor(frame / 30));
  const beamX = interpolate(frame, [0, 150], [8, 92], {
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Backdrop intensity={1.05} accentShift={2.4} />

      <AbsoluteFill
        style={{
          padding: "76px 110px",
          justifyContent: "space-between",
        }}
      >
        {/* Top Title */}
        <div
          style={{
            opacity: headerIn,
            transform: `translateY(${interpolate(headerIn, [0, 1], [18, 0])}px)`,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "flex-end",
          }}
        >
          <div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 18,
                letterSpacing: "0.26em",
                color: COLORS.cyan,
                marginBottom: 10,
              }}
            >
              INTELLIGENT RAG PIPELINE
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 56,
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: COLORS.textPrimary,
              }}
            >
              From Raw Files to Semantic Vectors
            </h2>
          </div>

          <div
            style={{
              ...GLASS_SURFACE,
              borderRadius: 14,
              padding: "12px 22px",
              fontFamily: FONT_MONO,
              fontSize: 18,
              color: COLORS.mint,
            }}
          >
            STAGE 0{activeStage + 1} / 05
          </div>
        </div>

        {/* Center Glass Pipeline Track */}
        <div style={{ position: "relative", marginTop: 10 }}>
          {/* Progress Light Rail */}
          <div
            style={{
              position: "relative",
              height: 6,
              borderRadius: 999,
              background: "rgba(255,255,255,0.08)",
              marginBottom: 38,
              overflow: "hidden",
            }}
          >
            <div
              style={{
                width: `${beamX}%`,
                height: "100%",
                borderRadius: 999,
                background: `linear-gradient(90deg, ${COLORS.blue}, ${COLORS.violet}, ${COLORS.cyan}, ${COLORS.mint})`,
                boxShadow: `0 0 24px ${COLORS.cyan}`,
              }}
            />
          </div>

          {/* 5 Glass Stage Nodes */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(5, 1fr)",
              gap: 22,
            }}
          >
            {STAGES.map((st, idx) => {
              const isPast = idx < activeStage;
              const isCurrent = idx === activeStage;
              const localProgress = isCurrent
                ? interpolate(frame - idx * 30, [0, 12], [0, 1], { extrapolateRight: "clamp" })
                : isPast
                  ? 1
                  : 0.38;

              return (
                <div
                  key={st.step}
                  style={{
                    ...GLASS_SURFACE,
                    borderRadius: 24,
                    padding: 28,
                    border: isCurrent
                      ? `1px solid ${st.color}`
                      : isPast
                        ? "1px solid rgba(52, 211, 153, 0.38)"
                        : "1px solid rgba(255,255,255,0.08)",
                    boxShadow: isCurrent
                      ? `0 0 42px ${st.color}44, inset 0 1px 0 rgba(255,255,255,0.22)`
                      : GLASS_SURFACE.boxShadow,
                    transform: `translateY(${isCurrent ? -14 : 0}px) scale(${isCurrent ? 1.03 : 1})`,
                    opacity: isPast || isCurrent ? 1 : 0.45,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    minHeight: 330,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                    <span
                      style={{
                        fontFamily: FONT_MONO,
                        fontSize: 22,
                        fontWeight: 700,
                        color: st.color,
                      }}
                    >
                      {st.step}
                    </span>
                    <span
                      style={{
                        width: 12,
                        height: 12,
                        borderRadius: "9999px",
                        background: isPast ? COLORS.mint : isCurrent ? st.color : "#475569",
                        boxShadow: isCurrent ? `0 0 16px ${st.color}` : "none",
                      }}
                    />
                  </div>

                  <div>
                    <h3
                      style={{
                        margin: "0 0 10px",
                        fontFamily: FONT_SANS,
                        fontSize: 26,
                        fontWeight: 700,
                        color: "#FFFFFF",
                        lineHeight: 1.2,
                      }}
                    >
                      {st.title}
                    </h3>
                    <p
                      style={{
                        margin: 0,
                        fontFamily: FONT_MONO,
                        fontSize: 15,
                        color: "#94A3B8",
                        lineHeight: 1.45,
                      }}
                    >
                      {st.detail}
                    </p>
                  </div>

                  {/* Animated Vector / Token Bars inside card */}
                  <div style={{ display: "flex", gap: 6, alignItems: "flex-end", height: 48 }}>
                    {[0.4, 0.75, 1.0, 0.65, 0.9, 0.55].map((h, bi) => (
                      <div
                        key={bi}
                        style={{
                          flex: 1,
                          height: `${Math.round(h * localProgress * 44)}px`,
                          borderRadius: 6,
                          background: `linear-gradient(180deg, ${st.color}, rgba(255,255,255,0.1))`,
                        }}
                      />
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bottom Caption */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontFamily: FONT_MONO,
            fontSize: 17,
            color: "#94A3B8",
          }}
        >
          <span>INPUT: DUBAI_MARINA_TOWER_Q4.PDF (2 PAGES)</span>
          <span style={{ color: COLORS.cyan }}>
            OUTPUT: GROUNDED HNSW VECTOR CHUNKS READY
          </span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
