import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { ArrowUp, FileText, Plus, Sparkles } from "lucide-react";
import { DarkStage, FramerCursor, RimGlassCard } from "../components/TourPrimitives";
import { COLORS, FONT_MONO, FONT_SANS, FRAMER_BLUE, FRAMER_GLOW } from "../tourTheme";

// Beat 1 (85f): Minimal pitch-black kinetic hook matching Framer Tile 1
export const TourBeat1Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s1 = spring({ frame: frame - 4, fps, config: { damping: 16, stiffness: 130 } });
  const flipWord = frame >= 44;

  return (
    <AbsoluteFill>
      <DarkStage glowOpacity={0.1} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            opacity: s1,
            transform: `scale(${0.94 + s1 * 0.06})`,
            fontFamily: FONT_SANS,
            fontSize: 52,
            fontWeight: 500,
            letterSpacing: "-0.02em",
            color: "#E2E8F0",
            textAlign: "center",
          }}
        >
          {!flipWord ? (
            <>Reading hundreds of pages shouldn&apos;t take weeks</>
          ) : (
            <>
              Turn every document into{" "}
              <span style={{ color: FRAMER_GLOW, fontWeight: 700 }}>verified answers</span>
            </>
          )}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Beat 2 (120f): Oversized glowing "+ New Workspace" pill + blue cursor click (Tile 2)
export const TourBeat2Button: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame: frame - 4, fps, config: { damping: 14, stiffness: 120 } });
  const clicked = frame >= 66;
  const pressScale = clicked ? interpolate(frame, [66, 72, 82], [1, 0.94, 1.03], { extrapolateRight: "clamp" }) : 1;

  return (
    <AbsoluteFill>
      <DarkStage glowX={50} glowY={54} glowSize={1100} glowOpacity={clicked ? 0.34 : 0.22} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div
          style={{
            opacity: pop,
            transform: `scale(${(0.85 + pop * 0.15) * pressScale})`,
            display: "flex",
            alignItems: "center",
            gap: 28,
            padding: "38px 72px",
            borderRadius: 42,
            border: `3.5px solid ${clicked ? FRAMER_GLOW : FRAMER_BLUE}`,
            background: clicked
              ? "linear-gradient(135deg, rgba(59,130,246,0.24), rgba(34,211,238,0.14))"
              : "rgba(5, 10, 24, 0.9)",
            boxShadow: `0 0 70px ${clicked ? FRAMER_GLOW : FRAMER_BLUE}55, inset 0 0 28px ${FRAMER_BLUE}28`,
          }}
        >
          <div
            style={{
              width: 72,
              height: 72,
              borderRadius: "9999px",
              border: `3.5px solid ${clicked ? FRAMER_GLOW : FRAMER_BLUE}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Plus size={40} color={clicked ? FRAMER_GLOW : FRAMER_BLUE} strokeWidth={2.5} />
          </div>
          <span
            style={{
              fontFamily: FONT_SANS,
              fontSize: 64,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: "#F8FAFC",
            }}
          >
            New Workspace
          </span>
        </div>

        <FramerCursor
          scale={1.85}
          waypoints={[
            { frame: 10, x: 1380, y: 840 },
            { frame: 66, x: 1180, y: 600, click: true },
            { frame: 105, x: 1190, y: 605 },
          ]}
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Beat 3 (175f): Macro corner bezel (+ / ↑) zoom-out into gleaming full Bento UI (Tiles 3 & 4)
export const TourBeat3MacroReveal: React.FC = () => {
  const frame = useCurrentFrame();

  // Frames 0..55 hold macro corner bezel, then smoothly pull back 55..125 into full UI
  const zoom = interpolate(frame, [0, 48, 120], [2.45, 2.35, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panX = interpolate(frame, [0, 48, 120], [-480, -440, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panY = interpolate(frame, [0, 48, 120], [-230, -210, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rotY = interpolate(frame, [55, 130], [-6, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ perspective: 1800 }}>
      <DarkStage glowX={52} glowY={34} glowSize={1300} glowOpacity={0.28} />
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          transform: `scale(${zoom}) translate(${panX}px, ${panY}px) rotateY(${rotY}deg)`,
          transformOrigin: "center center",
        }}
      >
        <RimGlassCard
          glowColor={FRAMER_GLOW}
          style={{
            width: 1480,
            height: 860,
            borderRadius: 32,
            padding: 38,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
          }}
        >
          {/* Top Search/URL Bar */}
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <Sparkles size={24} color={FRAMER_GLOW} />
              <span style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: "#F8FAFC" }}>
                DocuMind AI
              </span>
            </div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                color: "#94A3B8",
                padding: "8px 24px",
                borderRadius: 999,
                border: "1px solid rgba(59,130,246,0.45)",
                background: "rgba(59,130,246,0.1)",
              }}
            >
              PDF · DOCX · XLSX · OCR · VECTOR INDEXED
            </div>
          </div>

          {/* Center Hero Inside Frame */}
          <div style={{ textAlign: "center", padding: "12px 0" }}>
            <div
              style={{
                fontFamily: FONT_SANS,
                fontSize: 60,
                fontWeight: 700,
                lineHeight: 1.08,
                letterSpacing: "-0.03em",
                color: "#F8FAFC",
              }}
            >
              Every Document.{" "}
              <span style={{ color: "#60A5FA" }}>Grounded Intelligence.</span>
            </div>
            <div style={{ fontFamily: FONT_SANS, fontSize: 20, color: COLORS.textSecondary, marginTop: 10 }}>
              Upload multi-format files across Academic, Tech, Legal, Finance &amp; Engineering workflows.
            </div>
          </div>

          {/* Bottom Bento Preview + Corner + / ↑ Bezel */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 180px", gap: 18, alignItems: "stretch" }}>
            {[
              { label: "Ingestion Engine", val: "99.4%", sub: "Semantic Chunks + OCR" },
              { label: "Vector Recall", val: "384-dim", sub: "Page-Level Provenance" },
              { label: "Active Domains", val: "6 Fields", sub: "Auto-Adaptive Prompts" },
            ].map((stat) => (
              <RimGlassCard key={stat.label} style={{ borderRadius: 20, padding: "22px 24px" }}>
                <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.cyan }}>{stat.label}</div>
                <div style={{ fontFamily: FONT_MONO, fontSize: 38, fontWeight: 800, color: "#F8FAFC", marginTop: 6 }}>
                  {stat.val}
                </div>
                <div style={{ fontFamily: FONT_SANS, fontSize: 14, color: COLORS.textSecondary, marginTop: 4 }}>
                  {stat.sub}
                </div>
              </RimGlassCard>
            ))}

            {/* Macro Corner Action Cluster (+ and ↑ matching Tile 3) */}
            <RimGlassCard
              glowColor={FRAMER_GLOW}
              style={{
                borderRadius: 22,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                gap: 16,
                padding: 18,
              }}
            >
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 16,
                  background: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.16)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <Plus size={28} color="#E2E8F0" />
              </div>
              <div
                style={{
                  width: 58,
                  height: 58,
                  borderRadius: 16,
                  background: "rgba(59,130,246,0.22)",
                  border: `1.5px solid ${FRAMER_GLOW}`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                }}
              >
                <ArrowUp size={28} color={FRAMER_GLOW} />
              </div>
            </RimGlassCard>
          </div>
        </RimGlassCard>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
