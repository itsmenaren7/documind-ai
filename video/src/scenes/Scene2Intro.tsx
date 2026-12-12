import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { GlassLogo } from "../components/GlassLogo";
import { COLORS } from "../theme";

export const Scene2Intro: React.FC = () => {
  const frame = useCurrentFrame(); // 0..120

  const streakLeft = interpolate(frame, [0, 32], [-900, 1920], {
    extrapolateRight: "clamp",
  });
  const streakRight = interpolate(frame, [8, 42], [1920, -900], {
    extrapolateRight: "clamp",
  });
  const flareScale = interpolate(frame, [0, 26, 90], [0.2, 1.35, 1.0], {
    extrapolateRight: "clamp",
  });
  const sceneFadeOut = interpolate(frame, [104, 120], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity: sceneFadeOut }}>
      <Backdrop intensity={1.25} accentShift={1.2} />

      {/* Atmospheric Orbital Halo */}
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 780,
          height: 780,
          transform: `translate(-50%, -50%) scale(${flareScale}) rotate(${frame * 0.4}deg)`,
          borderRadius: "9999px",
          border: "1px solid rgba(139, 92, 246, 0.28)",
          boxShadow: "0 0 120px rgba(139, 92, 246, 0.25)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "50%",
          width: 560,
          height: 560,
          transform: `translate(-50%, -50%) scale(${flareScale}) rotate(${-frame * 0.65}deg)`,
          borderRadius: "9999px",
          border: "1px dashed rgba(34, 211, 238, 0.35)",
        }}
      />

      {/* Cinematic Horizontal Light Streaks */}
      <div
        style={{
          position: "absolute",
          top: "44%",
          left: streakLeft,
          width: 680,
          height: 3,
          background: `linear-gradient(90deg, transparent, ${COLORS.cyan}, #FFFFFF, transparent)`,
          boxShadow: `0 0 24px ${COLORS.cyan}`,
        }}
      />
      <div
        style={{
          position: "absolute",
          top: "56%",
          left: streakRight,
          width: 620,
          height: 3,
          background: `linear-gradient(90deg, transparent, ${COLORS.violet}, #FFFFFF, transparent)`,
          boxShadow: `0 0 24px ${COLORS.violet}`,
        }}
      />

      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <GlassLogo
          eyebrow="INTRODUCING DOCUMIND AI"
          subtitle="Enterprise Document Intelligence Platform"
          size="lg"
        />
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
