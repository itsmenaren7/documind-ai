import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ArrowUp, GitCompare, Plus, ShieldAlert, Sparkles, TrendingUp } from "lucide-react";
import { DarkStage, FramerCursor, RimGlassCard } from "../components/TourPrimitives";
import { COLORS, FONT_MONO, FONT_SANS, FRAMER_BLUE, FRAMER_GLOW } from "../tourTheme";

// Beat 4 (240f): Blurred UI background + crisp floating Glass Prompt Composer + Live Citations (Tile 5)
const CURSOR_MODAL = [
  { frame: 18, x: 740, y: 690 },
  { frame: 58, x: 745, y: 632, click: true }, // Switch domain Auto (Study -> Tech)
  { frame: 118, x: 1295, y: 632, click: true }, // Click ↑ Submit
  { frame: 175, x: 880, y: 745, click: true }, // Click [P1] citation
];

export const TourBeat4FloatingModal: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const modalPop = spring({ frame: frame - 8, fps, config: { damping: 15, stiffness: 120 } });
  const domainTech = frame >= 58;
  const submitted = frame >= 118;
  const citInspected = frame >= 175;

  const query = domainTech
    ? "Explain distributed cache failover rules & citation sources"
    : "Generate structured exam-ready study notes";
  const typedLen = Math.floor(
    interpolate(frame, [16, 95], [0, query.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }),
  );

  return (
    <AbsoluteFill>
      <DarkStage glowX={50} glowY={48} glowSize={1200} glowOpacity={0.3} />

      {/* Blurred Background UI Stage (matching Tile 5 depth-of-field) */}
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          filter: "blur(10px) brightness(0.45)",
          transform: "scale(1.04)",
          pointerEvents: "none",
        }}
      >
        <RimGlassCard style={{ width: 1500, height: 840, borderRadius: 30, padding: 48 }}>
          <div style={{ fontFamily: FONT_SANS, fontSize: 64, fontWeight: 700, color: "#F8FAFC" }}>
            AI Research Assistant Workspace
          </div>
        </RimGlassCard>
      </AbsoluteFill>

      {/* Foreground Sharp Floating Modal */}
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 24 }}>
        <div
          style={{
            opacity: modalPop,
            transform: `scale(${0.92 + modalPop * 0.08}) translateY(${submitted ? -28 : 0}px)`,
            width: 820,
          }}
        >
          <RimGlassCard
            glowColor={FRAMER_GLOW}
            style={{
              borderRadius: 28,
              padding: "28px 32px",
              display: "flex",
              flexDirection: "column",
              gap: 24,
            }}
          >
            <div style={{ fontFamily: FONT_SANS, fontSize: 28, fontWeight: 500, color: "#F8FAFC", minHeight: 42 }}>
              {query.slice(0, typedLen)}
              <span style={{ color: FRAMER_GLOW }}>|</span>
            </div>

            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 15,
                    color: FRAMER_GLOW,
                    padding: "8px 16px",
                    borderRadius: 12,
                    background: "rgba(34,211,238,0.12)",
                    border: "1px solid rgba(34,211,238,0.4)",
                  }}
                >
                  <Sparkles size={14} style={{ display: "inline", marginRight: 6 }} />
                  {domainTech ? "Auto (Engineering / Tech) ▾" : "Auto (Study / Academic) ▾"}
                </span>
                <span style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.textSecondary }}>
                  Analyst · Simplified · Summary
                </span>
              </div>

              <div style={{ display: "flex", gap: 10 }}>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    background: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.14)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Plus size={20} color="#E2E8F0" />
                </div>
                <div
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 14,
                    background: submitted ? FRAMER_BLUE : "rgba(59,130,246,0.28)",
                    border: `1.5px solid ${FRAMER_GLOW}`,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <ArrowUp size={20} color="#FFFFFF" />
                </div>
              </div>
            </div>
          </RimGlassCard>
        </div>

        {/* Streamed Grounded Answer + Source Inspection Pill Reveal */}
        {submitted && (
          <div style={{ width: 920 }}>
            <RimGlassCard
              glowColor={citInspected ? COLORS.mint : FRAMER_BLUE}
              style={{
                borderRadius: 24,
                padding: "24px 30px",
                display: "flex",
                flexDirection: "column",
                gap: 14,
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", fontFamily: FONT_MONO, fontSize: 13 }}>
                <span style={{ color: FRAMER_GLOW }}>GROUNDED RAG RESPONSE</span>
                <span style={{ color: COLORS.mint }}>STRICT CITATIONS ENABLED</span>
              </div>
              <div style={{ fontFamily: FONT_SANS, fontSize: 20, lineHeight: 1.5, color: "#E2E8F0" }}>
                Failover triggers cleanly at <strong>180 ms</strong> upon lease expiry with quorum ACK across replicas{" "}
                <strong style={{ color: FRAMER_GLOW }}>[P1, P2]</strong>.
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 14, paddingTop: 6 }}>
                <span
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 14,
                    padding: "7px 16px",
                    borderRadius: 999,
                    background: citInspected ? FRAMER_BLUE : "rgba(59,130,246,0.22)",
                    border: `1px solid ${FRAMER_GLOW}`,
                    color: "#FFFFFF",
                  }}
                >
                  [P1] Distributed_Cache_RFC.pdf · p.8 · 92% match
                </span>
                {citInspected && (
                  <span style={{ fontFamily: FONT_SANS, fontSize: 15, color: COLORS.mint }}>
                    ✓ Exact verbatim passage pinned in Source Inspector
                  </span>
                )}
              </div>
            </RimGlassCard>
          </div>
        )}
      </AbsoluteFill>

      <FramerCursor waypoints={CURSOR_MODAL} scale={1.55} />
    </AbsoluteFill>
  );
};

// Beat 5 (230f): Glowing Vertical/Diagonal Bento Cards Pan (Comparison, Analytics, Security — Tile 6)
const CHART_PTS = [12, 34, 28, 56, 48, 76, 92];

export const TourBeat5BentoPan: React.FC = () => {
  const frame = useCurrentFrame();
  const panY = interpolate(frame, [0, 220], [55, -55], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill>
      <DarkStage glowX={48} glowY={52} glowSize={1350} glowOpacity={0.28} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: "48px 110px" }}>
        <div
          style={{
            width: "100%",
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 28,
            transform: `translateY(${panY}px)`,
          }}
        >
          {/* Card 1: Side-by-Side Document Comparison */}
          <RimGlassCard style={{ borderRadius: 26, padding: 30, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <GitCompare size={24} color={FRAMER_GLOW} />
              <span style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: "#F8FAFC" }}>
                Side-by-Side Document Comparison
              </span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
              {[
                { k: "Similarities", v: "06", c: COLORS.success },
                { k: "Differences", v: "04", c: FRAMER_GLOW },
                { k: "Conflicts", v: "02", c: COLORS.critical },
                { k: "Missing", v: "01", c: COLORS.warning },
              ].map((b) => (
                <div
                  key={b.k}
                  style={{
                    padding: "14px 16px",
                    borderRadius: 16,
                    background: "rgba(2,4,10,0.7)",
                    border: `1px solid ${b.c}44`,
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span style={{ fontFamily: FONT_SANS, fontSize: 16, color: b.c }}>{b.k}</span>
                  <span style={{ fontFamily: FONT_MONO, fontSize: 26, fontWeight: 800, color: "#F8FAFC" }}>{b.v}</span>
                </div>
              ))}
            </div>
          </RimGlassCard>

          {/* Card 2: Interactive Live Line/Bar Chart */}
          <RimGlassCard style={{ borderRadius: 26, padding: 30, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: "#F8FAFC" }}>
                Project Intelligence Analytics
              </span>
              <TrendingUp size={24} color={FRAMER_GLOW} />
            </div>
            <div style={{ display: "flex", alignItems: "flex-end", gap: 18, height: 170 }}>
              {CHART_PTS.map((val, idx) => {
                const h = interpolate(frame, [16 + idx * 14, 70 + idx * 14], [0, val], {
                  extrapolateLeft: "clamp",
                  extrapolateRight: "clamp",
                });
                return (
                  <div
                    key={idx}
                    style={{
                      flex: 1,
                      height: `${h}%`,
                      borderRadius: "10px 10px 4px 4px",
                      background: `linear-gradient(180deg, ${FRAMER_GLOW}, ${FRAMER_BLUE})`,
                      boxShadow: `0 0 18px ${FRAMER_GLOW}35`,
                    }}
                  />
                );
              })}
            </div>
          </RimGlassCard>

          {/* Card 3: Reports & Exports */}
          <RimGlassCard style={{ borderRadius: 26, padding: 30, display: "flex", flexDirection: "column", gap: 16 }}>
            <div style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: "#F8FAFC" }}>
              Executive Briefs &amp; Multi-Format Exports
            </div>
            <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
              {[".PDF", ".CSV", ".Markdown", ".JSON"].map((ext, i) => {
                const lit = frame >= 60 + i * 24;
                return (
                  <span
                    key={ext}
                    style={{
                      fontFamily: FONT_MONO,
                      fontSize: 18,
                      fontWeight: 700,
                      padding: "12px 22px",
                      borderRadius: 14,
                      background: lit ? "rgba(59,130,246,0.28)" : "rgba(255,255,255,0.04)",
                      border: `1.5px solid ${lit ? FRAMER_GLOW : "rgba(255,255,255,0.12)"}`,
                      color: "#F8FAFC",
                    }}
                  >
                    {ext}
                  </span>
                );
              })}
            </div>
          </RimGlassCard>

          {/* Card 4: Security & Guardrails */}
          <RimGlassCard style={{ borderRadius: 26, padding: 30, display: "flex", flexDirection: "column", gap: 14 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <ShieldAlert size={24} color={COLORS.mint} />
              <span style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: "#F8FAFC" }}>
                Zero-Trust Document Isolation
              </span>
            </div>
            <div style={{ fontFamily: FONT_MONO, fontSize: 15, color: COLORS.mint }}>
              RBAC Roles · JWT Auth · &lt;source_passage&gt; Guardrails · 429 Rate Limit
            </div>
          </RimGlassCard>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
