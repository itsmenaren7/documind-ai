import React from "react";
import { AbsoluteFill, Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Backdrop } from "../components/Backdrop";
import { COLORS, FONT_MONO, FONT_SANS, GLASS_SURFACE } from "../theme";

export const Scene6Security: React.FC = () => {
  const frame = useCurrentFrame(); // 0..120

  const topOpacity = interpolate(frame, [0, 10, 52, 60], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const tableOpacity = interpolate(frame, [56, 64, 112, 120], [0, 1, 1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const tableTranslateY = interpolate(frame, [56, 66], [28, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const scanY = interpolate((frame * 1.4) % 100, [0, 100], [0, 820]);
  const radarAngle = frame * 3.8;
  const zoom = interpolate(frame, [0, 120], [1.01, 1.07]);

  return (
    <AbsoluteFill>
      <Backdrop intensity={1.1} accentShift={5.8} />

      <AbsoluteFill style={{ padding: "48px 86px", justifyContent: "space-between" }}>
        {/* Header Bar */}
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div>
            <div
              style={{
                fontFamily: FONT_MONO,
                fontSize: 17,
                letterSpacing: "0.28em",
                color: COLORS.cyan,
                marginBottom: 8,
              }}
            >
              SECURITY INTELLIGENCE CENTER
            </div>
            <h2
              style={{
                margin: 0,
                fontFamily: FONT_SANS,
                fontSize: 44,
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "#FFFFFF",
              }}
            >
              Zero-Trust Verification &amp; Risk Analytics
            </h2>
          </div>

          {/* Cyber Telemetry Badges */}
          <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
            {/* Holographic mini radar */}
            <div
              style={{
                ...GLASS_SURFACE,
                width: 68,
                height: 68,
                borderRadius: "9999px",
                position: "relative",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                borderColor: "rgba(34, 211, 238, 0.4)",
              }}
            >
              <svg width="56" height="56" viewBox="0 0 60 60">
                <circle cx="30" cy="30" r="24" stroke="rgba(34,211,238,0.28)" strokeWidth="1.2" fill="none" />
                <circle cx="30" cy="30" r="14" stroke="rgba(139,92,246,0.35)" strokeWidth="1" fill="none" />
                <g transform={`rotate(${radarAngle} 30 30)`}>
                  <path d="M30 30 L30 6 A24 24 0 0 1 50 18 Z" fill="rgba(34,211,238,0.38)" />
                  <line x1="30" y1="30" x2="30" y2="6" stroke={COLORS.cyan} strokeWidth="2" />
                </g>
              </svg>
            </div>

            <div
              style={{
                ...GLASS_SURFACE,
                borderRadius: 16,
                padding: "12px 22px",
                borderColor: "rgba(34, 197, 94, 0.4)",
              }}
            >
              <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: "#94A3B8" }}>
                LIVE PROBE STATUS
              </div>
              <div style={{ fontFamily: FONT_MONO, fontSize: 22, fontWeight: 700, color: COLORS.mint }}>
                9 / 10 PASSED · 0 FAILED
              </div>
            </div>
          </div>
        </div>

        {/* Real Security Center Screenshots with Cyber Scan Overlay */}
        <div
          style={{
            position: "relative",
            height: 820,
            ...GLASS_SURFACE,
            borderRadius: 26,
            padding: 12,
            borderColor: "rgba(34, 211, 238, 0.3)",
            boxShadow:
              "0 30px 85px rgba(2,6,23,0.9), 0 0 48px rgba(34,211,238,0.18)",
            overflow: "hidden",
          }}
        >
          <div style={{ position: "relative", width: "100%", height: "100%", borderRadius: 18, overflow: "hidden", backgroundColor: "#080B16" }}>
            {topOpacity > 0.01 && (
              <Img
                src={staticFile("assets/screens/security-center.png")}
                style={{
                  position: "absolute",
                  inset: 0,
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  opacity: topOpacity,
                  transform: `scale(${zoom})`,
                }}
              />
            )}
            {tableOpacity > 0.01 && (
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  backgroundColor: "#080B16",
                  opacity: tableOpacity,
                  transform: `translateY(${tableTranslateY}px)`,
                }}
              >
                <Img
                  src={staticFile("assets/screens/security-table.png")}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    transform: `scale(${zoom})`,
                  }}
                />
              </div>
            )}

            {/* Holographic Cyan Scan Beam */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                top: scanY,
                height: 3,
                background: `linear-gradient(90deg, transparent, ${COLORS.cyan}, ${COLORS.violet}, transparent)`,
                boxShadow: `0 0 28px ${COLORS.cyan}`,
              }}
            />

            {/* Floating Cyber Pillar Pills */}
            <div
              style={{
                position: "absolute",
                bottom: 24,
                left: 28,
                display: "flex",
                gap: 12,
              }}
            >
              {[
                "JWT & Bcrypt Guard",
                "RBAC Access Enforcement",
                "Prompt-Injection Defense",
                "8-Domain Audit",
              ].map((pill) => (
                <span
                  key={pill}
                  style={{
                    fontFamily: FONT_MONO,
                    fontSize: 15,
                    fontWeight: 600,
                    padding: "9px 16px",
                    borderRadius: 999,
                    background: "rgba(8, 11, 22, 0.88)",
                    border: "1px solid rgba(34, 211, 238, 0.42)",
                    color: "#E2E8F0",
                    backdropFilter: "blur(12px)",
                  }}
                >
                  {pill}
                </span>
              ))}
            </div>
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
