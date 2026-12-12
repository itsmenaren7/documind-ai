import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { GlassLogo } from "../components/GlassLogo";
import { COLORS, FONT_MONO } from "../theme";

export const Scene7Finale: React.FC = () => {
  const frame = useCurrentFrame(); // 0..90

  const fadeOut = interpolate(frame, [74, 90], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const glowExpand = interpolate(frame, [0, 45], [0.7, 1.15], {
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ backgroundColor: "#04060D" }}>
      <AbsoluteFill style={{ opacity: fadeOut }}>
        <Backdrop intensity={1.3} accentShift={7.1} />

        {/* Central Radiance Bloom */}
        <div
          style={{
            position: "absolute",
            left: "50%",
            top: "50%",
            width: 860,
            height: 860,
            transform: `translate(-50%, -50%) scale(${glowExpand})`,
            borderRadius: "9999px",
            background:
              "radial-gradient(circle, rgba(139,92,246,0.28) 0%, rgba(34,211,238,0.12) 40%, transparent 72%)",
            filter: "blur(30px)",
          }}
        />

        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            gap: 40,
          }}
        >
          <GlassLogo
            subtitle="INTELLIGENCE BEYOND DOCUMENTS."
            size="lg"
          />

          <div
            style={{
              display: "flex",
              gap: 28,
              fontFamily: FONT_MONO,
              fontSize: 17,
              letterSpacing: "0.2em",
              color: COLORS.cyan,
              opacity: interpolate(frame, [18, 36], [0, 0.9], {
                extrapolateLeft: "clamp",
                extrapolateRight: "clamp",
              }),
            }}
          >
            <span>RAG ENGINE</span>
            <span>·</span>
            <span>MULTI-FORMAT AI</span>
            <span>·</span>
            <span>SECURITY CENTER</span>
          </div>
        </AbsoluteFill>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
