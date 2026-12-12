import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { COLORS, FONT_MONO, FONT_SANS, GLASS_SURFACE } from "../theme";

const NODES = [
  { id: "q", x: 180, y: 260, label: "QUERY", color: COLORS.cyan },
  { id: "n1", x: 460, y: 140, label: "SEMANTIC", color: COLORS.violet },
  { id: "n2", x: 460, y: 380, label: "COSINE", color: COLORS.blue },
  { id: "core", x: 760, y: 260, label: "DOCUMIND", color: COLORS.cyan },
  { id: "p1", x: 1050, y: 150, label: "[P1]", color: COLORS.mint },
  { id: "p2", x: 1050, y: 370, label: "[P2]", color: COLORS.pink },
];

const CONNECTIONS: Array<[number, number]> = [
  [0, 1],
  [0, 2],
  [1, 3],
  [2, 3],
  [3, 4],
  [3, 5],
  [1, 4],
  [2, 5],
];

const QUERY_STRING = "What schedule delays and cost risks were flagged?";

export const Scene4NeuralAI: React.FC = () => {
  const frame = useCurrentFrame(); // 0..150
  const { fps } = useVideoConfig();

  const panelIn = spring({ frame, fps, config: { damping: 16 } });
  const typedChars = Math.min(
    QUERY_STRING.length,
    Math.floor(interpolate(frame, [10, 62], [0, QUERY_STRING.length], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })),
  );
  const answerOpacity = interpolate(frame, [66, 86], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const fadeOut = interpolate(frame, [136, 150], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Backdrop intensity={1.15} accentShift={3.6} />

      <AbsoluteFill
        style={{
          padding: "70px 100px",
          justifyContent: "space-between",
        }}
      >
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1.15fr 0.85fr",
            gap: 44,
            alignItems: "center",
            flex: 1,
          }}
        >
          {/* Left: Interactive Neural Network SVG */}
          <div
            style={{
              ...GLASS_SURFACE,
              borderRadius: 28,
              padding: 28,
              height: 540,
              position: "relative",
              transform: `scale(${interpolate(panelIn, [0, 1], [0.95, 1])})`,
            }}
          >
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 15,
                letterSpacing: "0.2em",
                color: COLORS.cyan,
                marginBottom: 8,
              }}
            >
              NEURAL RETRIEVAL TOPOLOGY
            </div>
            <svg viewBox="0 0 1230 500" style={{ width: "100%", height: "90%" }}>
              {CONNECTIONS.map(([aIdx, bIdx], idx) => {
                const a = NODES[aIdx];
                const b = NODES[bIdx];
                const t = ((frame * 0.025 + idx * 0.17) % 1);
                const px = a.x + (b.x - a.x) * t;
                const py = a.y + (b.y - a.y) * t;
                return (
                  <g key={idx}>
                    <line
                      x1={a.x}
                      y1={a.y}
                      x2={b.x}
                      y2={b.y}
                      stroke="rgba(139,92,246,0.35)"
                      strokeWidth={2.5}
                    />
                    <circle
                      cx={px}
                      cy={py}
                      r={6}
                      fill={COLORS.cyan}
                      style={{ filter: `drop-shadow(0 0 10px ${COLORS.cyan})` }}
                    />
                  </g>
                );
              })}

              {NODES.map((n, idx) => {
                const r = n.id === "core" ? 56 : 42;
                const pulse = 1 + Math.sin(frame * 0.1 + idx) * 0.04;
                return (
                  <g key={n.id} transform={`translate(${n.x}, ${n.y}) scale(${pulse})`}>
                    <circle r={r + 14} fill={n.color} fillOpacity={0.12} />
                    <circle
                      r={r}
                      fill="rgba(8, 11, 22, 0.92)"
                      stroke={n.color}
                      strokeWidth={2.5}
                    />
                    <text
                      y={5}
                      textAnchor="middle"
                      fill="#F8FAFC"
                      fontSize={n.id === "core" ? 16 : 14}
                      fontWeight={700}
                      fontFamily={FONT_MONO}
                    >
                      {n.label}
                    </text>
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Right: Live Prompt -> Grounded Retrieval Card */}
          <div style={{ display: "flex", flexDirection: "column", gap: 22 }}>
            <div
              style={{
                ...GLASS_SURFACE,
                borderRadius: 22,
                padding: 26,
                borderColor: "rgba(139, 92, 246, 0.45)",
              }}
            >
              <div style={{ fontFamily: FONT_MONO, fontSize: 14, color: COLORS.violet, marginBottom: 10 }}>
                USER PROMPT
              </div>
              <div style={{ fontFamily: FONT_SANS, fontSize: 26, fontWeight: 600, color: "#FFFFFF", minHeight: 72 }}>
                {QUERY_STRING.slice(0, typedChars)}
                <span style={{ color: COLORS.cyan }}>|</span>
              </div>
            </div>

            <div
              style={{
                ...GLASS_SURFACE,
                borderRadius: 22,
                padding: 28,
                opacity: answerOpacity,
                transform: `translateY(${interpolate(answerOpacity, [0, 1], [16, 0])}px)`,
                borderColor: "rgba(34, 211, 238, 0.4)",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 14 }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 14, color: COLORS.cyan }}>
                  RETRIEVED EVIDENCE
                </span>
                <span style={{ fontFamily: FONT_MONO, fontSize: 14, color: COLORS.mint }}>
                  CITATION VERIFIED
                </span>
              </div>
              <p style={{ margin: "0 0 18px", fontFamily: FONT_SANS, fontSize: 22, lineHeight: 1.5, color: "#E2E8F0" }}>
                Concrete core lags 11 days behind baseline due to wind stand-downs and delayed MEP risers <strong style={{ color: COLORS.cyan }}>[P1]</strong>. Switchgear variance: AED 420,000 <strong style={{ color: COLORS.mint }}>[P2]</strong>.
              </p>
              <div style={{ display: "flex", gap: 12 }}>
                <span style={{ fontFamily: FONT_MONO, fontSize: 14, padding: "6px 12px", borderRadius: 10, background: "rgba(34,211,238,0.14)", color: COLORS.cyan }}>
                  [P1] Page 1 · 79% vector match
                </span>
                <span style={{ fontFamily: FONT_MONO, fontSize: 14, padding: "6px 12px", borderRadius: 10, background: "rgba(52,211,153,0.14)", color: COLORS.mint }}>
                  [P2] Page 2 · 67% vector match
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Hero Tagline */}
        <div style={{ textAlign: "center", paddingTop: 24 }}>
          <h2
            style={{
              margin: 0,
              fontFamily: FONT_SANS,
              fontSize: 54,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              background: "linear-gradient(90deg, #FFFFFF 15%, #22D3EE 90%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
            }}
          >
            From documents to actionable intelligence.
          </h2>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
