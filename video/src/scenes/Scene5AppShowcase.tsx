import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { COLORS, FONT_MONO, FONT_SANS, GLASS_SURFACE } from "../theme";

const SCREENS = [
  {
    src: "assets/screens/dashboard-hero.png",
    tag: "01 / MAIN DASHBOARD",
    title: "Executive Overview & Connected Intelligence",
    from: 0,
    to: 34,
    rotY: -5,
  },
  {
    src: "assets/screens/dashboard-charts.png",
    tag: "02 / INTERACTIVE ANALYTICS",
    title: "Real-Time Document, Risk & AI Metrics",
    from: 28,
    to: 64,
    rotY: 4,
  },
  {
    src: "assets/screens/documents-library.png",
    tag: "03 / DOCUMENT LIBRARY",
    title: "Multi-Format Indexing & Searchable Repository",
    from: 58,
    to: 92,
    rotY: -4,
  },
  {
    src: "assets/screens/ai-assistant.png",
    tag: "04 / AI ASSISTANT",
    title: "Grounded RAG Synthesis & [P#] Source Citations",
    from: 86,
    to: 122,
    rotY: 5,
  },
  {
    src: "assets/screens/project-analytics.png",
    tag: "05 / PROJECT INTELLIGENCE",
    title: "Verified Observations & Project Risk Register",
    from: 116,
    to: 150,
    rotY: -3,
  },
];

export const Scene5AppShowcase: React.FC = () => {
  const frame = useCurrentFrame(); // 0..150

  const fadeOut = interpolate(frame, [138, 150], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const activeScreen =
    [...SCREENS].reverse().find((s) => frame >= s.from) ?? SCREENS[0];

  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <Backdrop intensity={1.0} accentShift={4.5} />

      <AbsoluteFill
        style={{
          padding: "46px 86px 56px",
          justifyContent: "space-between",
          perspective: "1500px",
        }}
      >
        {/* Top Live Showcase Header */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
            <span
              style={{
                fontFamily: FONT_MONO,
                fontSize: 16,
                letterSpacing: "0.22em",
                color: COLORS.cyan,
                padding: "8px 16px",
                borderRadius: 999,
                border: "1px solid rgba(34,211,238,0.35)",
                background: "rgba(34,211,238,0.1)",
              }}
            >
              {activeScreen.tag}
            </span>
            <h2
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 34,
                fontWeight: 700,
                color: "#F8FAFC",
              }}
            >
              {activeScreen.title}
            </h2>
          </div>

          {/* 5 Step Dots */}
          <div style={{ display: "flex", gap: 10 }}>
            {SCREENS.map((s) => {
              const current = s.tag === activeScreen.tag;
              return (
                <div
                  key={s.tag}
                  style={{
                    width: current ? 34 : 10,
                    height: 10,
                    borderRadius: 999,
                    background: current ? COLORS.cyan : "rgba(255,255,255,0.22)",
                    boxShadow: current ? `0 0 14px ${COLORS.cyan}` : "none",
                  }}
                />
              );
            })}
          </div>
        </div>

        {/* 3D Floating Glass App Viewport */}
        <div
          style={{
            position: "relative",
            width: "100%",
            height: 860,
            transformStyle: "preserve-3d",
          }}
        >
          {SCREENS.map((scr) => {
            const local = frame - scr.from;
            const span = scr.to - scr.from;
            const opacity = interpolate(
              frame,
              [scr.from - 4, scr.from + 7, scr.to - 6, scr.to + 4],
              [0, 1, 1, 0],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            );
            if (opacity <= 0.01) return null;

            const zoom = interpolate(local, [0, span], [1.01, 1.075], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            const tiltY = interpolate(local, [0, span], [scr.rotY, -scr.rotY * 0.4]);
            const panY = interpolate(local, [0, span], [10, -14]);

            return (
              <div
                key={scr.src}
                style={{
                  position: "absolute",
                  inset: 0,
                  opacity,
                  ...GLASS_SURFACE,
                  borderRadius: 26,
                  padding: 12,
                  overflow: "hidden",
                  transform: `rotateY(${tiltY}deg) rotateX(2deg) translateY(${panY}px)`,
                  boxShadow:
                    "0 36px 90px rgba(2,6,23,0.85), 0 0 55px rgba(139,92,246,0.22)",
                }}
              >
                <div
                  style={{
                    width: "100%",
                    height: "100%",
                    borderRadius: 18,
                    overflow: "hidden",
                    position: "relative",
                  }}
                >
                  <Img
                    src={staticFile(scr.src)}
                    style={{
                      width: "100%",
                      height: "100%",
                      objectFit: "cover",
                      transform: `scale(${zoom})`,
                    }}
                  />
                  {/* Subtle glass reflection overlay */}
                  <div
                    style={{
                      position: "absolute",
                      inset: 0,
                      background:
                        "linear-gradient(125deg, rgba(255,255,255,0.08) 0%, transparent 36%, transparent 100%)",
                      pointerEvents: "none",
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
