import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { COLORS, FONT_MONO, FONT_SANS } from "../theme";

export const GlassLogo: React.FC<{
  subtitle?: string;
  eyebrow?: string;
  size?: "md" | "lg";
}> = ({
  subtitle = "Enterprise Document Intelligence",
  eyebrow,
  size = "lg",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const pop = spring({
    frame,
    fps,
    config: { damping: 14, stiffness: 110, mass: 0.9 },
  });

  const sheenX = interpolate(frame % 90, [0, 90], [-140, 420]);
  const ringRotate = frame * 0.6;
  const iconBox = size === "lg" ? 132 : 104;

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        transform: `scale(${interpolate(pop, [0, 1], [0.84, 1])})`,
        opacity: interpolate(pop, [0, 0.3], [0, 1], {
          extrapolateRight: "clamp",
        }),
      }}
    >
      {eyebrow && (
        <div
          style={{
            fontFamily: FONT_MONO,
            fontSize: 20,
            letterSpacing: "0.34em",
            textTransform: "uppercase",
            color: COLORS.cyan,
            marginBottom: 24,
            padding: "8px 22px",
            borderRadius: 999,
            border: "1px solid rgba(34, 211, 238, 0.3)",
            background: "rgba(34, 211, 238, 0.08)",
          }}
        >
          {eyebrow}
        </div>
      )}

      {/* Illuminated Glass Crest */}
      <div
        style={{
          position: "relative",
          width: iconBox,
          height: iconBox,
          borderRadius: 32,
          border: "1px solid rgba(255,255,255,0.22)",
          background:
            "linear-gradient(135deg, rgba(139,92,246,0.38), rgba(59,130,246,0.26), rgba(34,211,238,0.28))",
          boxShadow:
            "0 0 65px rgba(139, 92, 246, 0.45), 0 0 110px rgba(34, 211, 238, 0.2), inset 0 1px 0 rgba(255,255,255,0.35)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginBottom: 32,
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            top: -20,
            left: sheenX,
            width: 56,
            height: 200,
            background:
              "linear-gradient(90deg, transparent, rgba(255,255,255,0.28), transparent)",
            transform: "rotate(22deg)",
          }}
        />
        <svg
          width={iconBox * 0.62}
          height={iconBox * 0.62}
          viewBox="0 0 80 80"
          fill="none"
        >
          <g
            style={{
              transformOrigin: "40px 40px",
              transform: `rotate(${ringRotate}deg)`,
            }}
          >
            <circle
              cx="40"
              cy="40"
              r="32"
              stroke="rgba(34,211,238,0.45)"
              strokeWidth="1.5"
              strokeDasharray="6 6"
            />
          </g>
          <path
            d="M25 18H48L57 27V58C57 60.2 55.2 62 53 62H25C22.8 62 21 60.2 21 58V22C21 19.8 22.8 18 25 18Z"
            stroke="#F8FAFC"
            strokeWidth="2.5"
            fill="rgba(8,11,22,0.45)"
          />
          <circle cx="39" cy="40" r="7" fill={COLORS.cyan} />
          <circle cx="31" cy="31" r="2.6" fill={COLORS.violet} />
          <circle cx="48" cy="49" r="2.6" fill={COLORS.mint} />
          <line
            x1="31"
            y1="31"
            x2="39"
            y2="40"
            stroke={COLORS.cyan}
            strokeWidth="1.8"
          />
          <line
            x1="48"
            y1="49"
            x2="39"
            y2="40"
            stroke={COLORS.mint}
            strokeWidth="1.8"
          />
        </svg>
      </div>

      {/* Brand Wordmark */}
      <h1
        style={{
          margin: 0,
          fontFamily: FONT_SANS,
          fontSize: size === "lg" ? 96 : 82,
          fontWeight: 800,
          letterSpacing: "-0.04em",
          lineHeight: 1.02,
          background:
            "linear-gradient(92deg, #FFFFFF 12%, #DDD6FE 54%, #22D3EE 95%)",
          WebkitBackgroundClip: "text",
          WebkitTextFillColor: "transparent",
          filter: "drop-shadow(0 10px 30px rgba(139,92,246,0.35))",
        }}
      >
        DOCUMIND AI
      </h1>

      <p
        style={{
          margin: "18px 0 0",
          fontFamily: FONT_SANS,
          fontSize: 28,
          fontWeight: 500,
          letterSpacing: "0.14em",
          textTransform: "uppercase",
          color: "#CBD5E1",
        }}
      >
        {subtitle}
      </p>
    </div>
  );
};
