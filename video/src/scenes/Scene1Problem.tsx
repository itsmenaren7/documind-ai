import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { COLORS, FONT_MONO, FONT_SANS, GLASS_SURFACE } from "../theme";

interface DocShard {
  x: number;
  y: number;
  z0: number;
  rotY: number;
  rotZ: number;
  tag: string;
  title: string;
  accent: string;
}

const SHARDS: DocShard[] = [
  { x: -640, y: -320, z0: -350, rotY: 16, rotZ: -6, tag: "PDF", title: "Q4 Inspection Report", accent: COLORS.violet },
  { x: 610, y: -290, z0: -200, rotY: -18, rotZ: 5, tag: "DOCX", title: "Contract Addendum #14", accent: COLORS.cyan },
  { x: -580, y: 260, z0: -120, rotY: 14, rotZ: 4, tag: "XLSX", title: "Cost Variance Ledger", accent: COLORS.mint },
  { x: 560, y: 280, z0: -400, rotY: -12, rotZ: -5, tag: "PDF", title: "HSE Audit Log", accent: COLORS.pink },
  { x: -250, y: -380, z0: -520, rotY: 8, rotZ: 2, tag: "SPEC", title: "MEP Structural Specs", accent: COLORS.blue },
  { x: 260, y: 360, z0: -480, rotY: -9, rotZ: -3, tag: "CLAUSE", title: "SLA Penalty Clauses", accent: COLORS.violet },
  { x: -780, y: 20, z0: -600, rotY: 22, rotZ: -8, tag: "PDF", title: "Vendor Compliance Brief", accent: COLORS.cyan },
  { x: 760, y: 10, z0: -550, rotY: -22, rotZ: 7, tag: "CSV", title: "Quarterly Risk Matrix", accent: COLORS.mint },
  { x: 0, y: -420, z0: -700, rotY: 4, rotZ: 0, tag: "REPORT", title: "Site Delay Analysis", accent: COLORS.blue },
  { x: -320, y: 390, z0: -680, rotY: 10, rotZ: 4, tag: "PDF", title: "Foundation Curing Test", accent: COLORS.pink },
];

export const Scene1Problem: React.FC = () => {
  const frame = useCurrentFrame(); // 0..120

  // Camera flies forward through the 3D field of floating documents
  const camPush = interpolate(frame, [0, 120], [0, 520]);

  // First phrase (0..58), second phrase (60..120)
  const phrase1Opacity =
    interpolate(frame, [6, 18, 48, 58], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const phrase1Scale = interpolate(frame, [6, 58], [0.95, 1.03], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const phrase2Opacity =
    interpolate(frame, [60, 74, 108, 120], [0, 1, 1, 0], {
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    });
  const phrase2Scale = interpolate(frame, [60, 118], [0.93, 1.02], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <Backdrop intensity={0.9} />

      {/* 3D Floating Document Field */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          perspective: "1100px",
          transformStyle: "preserve-3d",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {SHARDS.map((s, idx) => {
          const z = s.z0 + camPush * (0.85 + (idx % 3) * 0.14);
          const floatY = Math.sin(frame * 0.06 + idx) * 14;
          const cardOpacity = interpolate(z, [-750, -300, 180, 460], [0.15, 0.72, 0.68, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          });

          return (
            <div
              key={idx}
              style={{
                position: "absolute",
                width: 290,
                height: 190,
                borderRadius: 20,
                padding: 20,
                ...GLASS_SURFACE,
                opacity: cardOpacity,
                transform: `translate3d(${s.x}px, ${s.y + floatY}px, ${z}px) rotateY(${s.rotY}deg) rotateZ(${s.rotZ}deg)`,
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 13,
                    fontWeight: 700,
                    color: s.accent,
                    padding: "4px 10px",
                    borderRadius: 8,
                    background: "rgba(255,255,255,0.06)",
                    border: `1px solid ${s.accent}55`,
                  }}
                >
                  {s.tag}
                </span>
                <span style={{ fontFamily: FONT_MONO, fontSize: 12, color: "#64748B" }}>
                  #{104 + idx * 17}
                </span>
              </div>
              <div style={{ fontFamily: FONT_SANS, fontSize: 19, fontWeight: 600, color: "#E2E8F0" }}>
                {s.title}
              </div>
              <div style={{ display: "flex", flexDirection: "column", gap: 7 }}>
                <div style={{ height: 6, width: "90%", borderRadius: 4, background: "rgba(148,163,184,0.22)" }} />
                <div style={{ height: 6, width: "68%", borderRadius: 4, background: "rgba(148,163,184,0.14)" }} />
              </div>
            </div>
          );
        })}
      </div>

      {/* Central Typography Staging */}
      <AbsoluteFill
        style={{
          alignItems: "center",
          justifyContent: "center",
          background:
            "radial-gradient(circle at 50% 50%, rgba(8,11,22,0.72) 0%, transparent 62%)",
        }}
      >
        {frame < 60 && (
          <h2
            style={{
              margin: 0,
              fontFamily: FONT_SANS,
              fontSize: 78,
              fontWeight: 700,
              letterSpacing: "-0.03em",
              color: "#F8FAFC",
              opacity: phrase1Opacity,
              transform: `scale(${phrase1Scale})`,
              textShadow: "0 12px 48px rgba(0,0,0,0.8)",
            }}
          >
            Information is everywhere.
          </h2>
        )}

        {frame >= 58 && (
          <h2
            style={{
              margin: 0,
              fontFamily: FONT_SANS,
              fontSize: 82,
              fontWeight: 800,
              letterSpacing: "-0.03em",
              background:
                "linear-gradient(90deg, #FFFFFF 10%, #A78BFA 55%, #22D3EE 95%)",
              WebkitBackgroundClip: "text",
              WebkitTextFillColor: "transparent",
              opacity: phrase2Opacity,
              transform: `scale(${phrase2Scale})`,
              filter: "drop-shadow(0 12px 40px rgba(34,211,238,0.25))",
            }}
          >
            Intelligence is what matters.
          </h2>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
