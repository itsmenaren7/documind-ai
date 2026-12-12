import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS } from "../theme";

interface Particle {
  x: number;
  y: number;
  size: number;
  speedX: number;
  speedY: number;
  color: string;
  opacity: number;
}

function seededRand(seed: number): number {
  const x = Math.sin(seed * 9301 + 49297) * 233280;
  return x - Math.floor(x);
}

export const Backdrop: React.FC<{
  intensity?: number;
  accentShift?: number;
}> = ({ intensity = 1, accentShift = 0 }) => {
  const frame = useCurrentFrame();

  const particles = useMemo<Particle[]>(() => {
    const palette = [COLORS.cyan, COLORS.violet, COLORS.blue, COLORS.mint];
    return Array.from({ length: 48 }).map((_, i) => ({
      x: seededRand(i + 1) * 1920,
      y: seededRand(i + 101) * 1080,
      size: 2 + seededRand(i + 201) * 4,
      speedX: (seededRand(i + 301) - 0.5) * 0.45,
      speedY: -0.25 - seededRand(i + 401) * 0.55,
      color: palette[i % palette.length],
      opacity: 0.25 + seededRand(i + 501) * 0.55,
    }));
  }, []);

  const orb1X = 18 + Math.sin(frame * 0.014 + accentShift) * 6;
  const orb1Y = 16 + Math.cos(frame * 0.011) * 6;
  const orb2X = 82 + Math.cos(frame * 0.012 + accentShift) * 6;
  const orb2Y = 78 + Math.sin(frame * 0.015) * 6;

  return (
    <AbsoluteFill
      style={{
        backgroundColor: COLORS.bgPrimary,
        overflow: "hidden",
      }}
    >
      {/* Ambient Radial Lighting */}
      <div
        style={{
          position: "absolute",
          left: `${orb1X}%`,
          top: `${orb1Y}%`,
          width: 960,
          height: 960,
          transform: "translate(-50%, -50%)",
          borderRadius: "9999px",
          background: `radial-gradient(circle, rgba(139, 92, 246, ${0.26 * intensity}) 0%, transparent 65%)`,
          filter: "blur(50px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: `${orb2X}%`,
          top: `${orb2Y}%`,
          width: 900,
          height: 900,
          transform: "translate(-50%, -50%)",
          borderRadius: "9999px",
          background: `radial-gradient(circle, rgba(34, 211, 238, ${0.2 * intensity}) 0%, transparent 65%)`,
          filter: "blur(55px)",
        }}
      />
      <div
        style={{
          position: "absolute",
          left: "50%",
          top: "52%",
          width: 1100,
          height: 600,
          transform: "translate(-50%, -50%)",
          borderRadius: "9999px",
          background: `radial-gradient(ellipse, rgba(59, 130, 246, ${0.13 * intensity}) 0%, transparent 68%)`,
          filter: "blur(60px)",
        }}
      />

      {/* Subtle architectural cyber grid */}
      <div
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage:
            "linear-gradient(to right, rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.035) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          maskImage:
            "radial-gradient(ellipse at 50% 50%, rgba(0,0,0,0.9) 25%, transparent 82%)",
        }}
      />

      {/* Floating luminous particles */}
      {particles.map((p, idx) => {
        const px = (p.x + frame * p.speedX + 1920) % 1920;
        const py = (p.y + frame * p.speedY + 1080) % 1080;
        const pulse = interpolate(
          Math.sin(frame * 0.08 + idx),
          [-1, 1],
          [0.5, 1],
        );
        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: px,
              top: py,
              width: p.size,
              height: p.size,
              borderRadius: "9999px",
              backgroundColor: p.color,
              opacity: p.opacity * pulse * intensity,
              boxShadow: `0 0 ${p.size * 3.5}px ${p.color}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
