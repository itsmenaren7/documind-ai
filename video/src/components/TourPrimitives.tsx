import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { COLORS, FRAMER_BLACK, FRAMER_BLUE, FRAMER_GLOW } from "../tourTheme";

export const DarkStage: React.FC<{
  glowX?: number;
  glowY?: number;
  glowSize?: number;
  glowOpacity?: number;
}> = ({ glowX = 50, glowY = 50, glowSize = 900, glowOpacity = 0.22 }) => (
  <AbsoluteFill style={{ backgroundColor: FRAMER_BLACK, overflow: "hidden" }}>
    <div
      style={{
        position: "absolute",
        left: `${glowX}%`,
        top: `${glowY}%`,
        width: glowSize,
        height: glowSize,
        transform: "translate(-50%, -50%)",
        borderRadius: "9999px",
        background: `radial-gradient(circle, rgba(59,130,246,${glowOpacity}) 0%, rgba(34,211,238,${glowOpacity * 0.45}) 38%, transparent 70%)`,
        filter: "blur(64px)",
      }}
    />
  </AbsoluteFill>
);

export interface CursorWaypoint {
  frame: number;
  x: number;
  y: number;
  click?: boolean;
}

export const FramerCursor: React.FC<{
  waypoints: CursorWaypoint[];
  color?: string;
  scale?: number;
}> = ({ waypoints, color = "#60A5FA", scale = 1 }) => {
  return <FramerCursorInner waypoints={waypoints} color={color} scale={scale} />;
};

const FramerCursorInner: React.FC<{
  waypoints: CursorWaypoint[];
  color: string;
  scale: number;
}> = ({ waypoints, color, scale }) => {
  const frame = useCurrentFrame();
  if (waypoints.length === 0) return null;

  let x = waypoints[0].x;
  let y = waypoints[0].y;
  let activeClickAge = 999;

  for (let i = 0; i < waypoints.length; i++) {
    const wp = waypoints[i];
    if (wp.click && frame >= wp.frame) activeClickAge = frame - wp.frame;
    if (i < waypoints.length - 1) {
      const next = waypoints[i + 1];
      if (frame >= wp.frame && frame <= next.frame) {
        const t = interpolate(frame, [wp.frame, next.frame], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        });
        const eased = 1 - Math.pow(1 - t, 3);
        x = wp.x + (next.x - wp.x) * eased;
        y = wp.y + (next.y - wp.y) * eased;
      }
    } else if (frame > wp.frame) {
      x = wp.x;
      y = wp.y;
    }
  }

  const ripple = interpolate(activeClickAge, [0, 18], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const clickBump =
    activeClickAge < 7 ? interpolate(activeClickAge, [0, 3, 7], [1, 0.8, 1]) : 1;

  return (
    <div style={{ position: "absolute", left: x, top: y, pointerEvents: "none", zIndex: 80 }}>
      {activeClickAge < 18 && (
        <div
          style={{
            position: "absolute",
            left: -26,
            top: -26,
            width: 56,
            height: 56,
            borderRadius: "9999px",
            border: `2.5px solid ${FRAMER_GLOW}`,
            opacity: 1 - ripple,
            transform: `scale(${0.45 + ripple * 1.5})`,
          }}
        />
      )}
      <svg
        width={42 * scale}
        height={46 * scale}
        viewBox="0 0 28 32"
        style={{
          transform: `scale(${clickBump})`,
          filter: `drop-shadow(0 0 18px ${FRAMER_BLUE}AA)`,
        }}
      >
        <path
          d="M3 2L24 15.5L14 17.8L18.5 27.5L14.5 29.2L10 19.5L3 24.5V2Z"
          fill={color}
          stroke="#02040A"
          strokeWidth="1.8"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
};

export const RimGlassCard: React.FC<{
  children: React.ReactNode;
  style?: React.CSSProperties;
  glowColor?: string;
}> = ({ children, style, glowColor = FRAMER_BLUE }) => (
  <div
    style={{
      background: "linear-gradient(155deg, rgba(14, 22, 42, 0.92), rgba(5, 8, 18, 0.96))",
      border: `1.5px solid ${glowColor}55`,
      boxShadow: `0 0 42px ${glowColor}26, inset 0 1px 0 rgba(255,255,255,0.18)`,
      backdropFilter: "blur(24px)",
      ...style,
    }}
  >
    {children}
  </div>
);

export { COLORS };
