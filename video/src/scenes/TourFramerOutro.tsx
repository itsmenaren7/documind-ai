import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import {
  BookOpen,
  Building2,
  Cpu,
  FlaskConical,
  Landmark,
  Scale,
  Sparkles,
} from "lucide-react";
import { DarkStage, RimGlassCard } from "../components/TourPrimitives";
import { COLORS, FONT_MONO, FONT_SANS, FRAMER_BLUE, FRAMER_GLOW } from "../tourTheme";

// Beat 6 (190f): Kinetic glowing action pill ("Verify") -> Neon rotating orbital ring (Tiles 7 & 8)
export const TourBeat6PulseRing: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const phaseTwo = frame >= 86;
  const pillPop = spring({ frame: frame - 4, fps, config: { damping: 14, stiffness: 130 } });
  const ringPop = spring({ frame: frame - 86, fps, config: { damping: 16, stiffness: 110 } });
  const spinDeg = interpolate(frame, [86, 190], [0, 120]);

  return (
    <AbsoluteFill>
      <DarkStage glowX={50} glowY={50} glowSize={950} glowOpacity={0.34} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        {!phaseTwo ? (
          <div
            style={{
              opacity: pillPop,
              transform: `scale(${0.84 + pillPop * 0.16})`,
              padding: "36px 96px",
              borderRadius: 36,
              border: `3px solid ${FRAMER_GLOW}`,
              background: `linear-gradient(135deg, rgba(59,130,246,0.34), rgba(34,211,238,0.22))`,
              boxShadow: `0 0 90px ${FRAMER_BLUE}88, inset 0 0 28px ${FRAMER_GLOW}44`,
              fontFamily: FONT_SANS,
              fontSize: 82,
              fontWeight: 700,
              letterSpacing: "-0.02em",
              color: "#67E8F9",
            }}
          >
            Compare &amp; Verify
          </div>
        ) : (
          <div
            style={{
              position: "relative",
              width: 700,
              height: 700,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              opacity: ringPop,
              transform: `scale(${0.9 + ringPop * 0.1})`,
            }}
          >
            <svg
              width="700"
              height="700"
              viewBox="0 0 700 700"
              style={{
                position: "absolute",
                transform: `rotate(${spinDeg}deg)`,
                filter: `drop-shadow(0 0 22px ${FRAMER_GLOW}88)`,
              }}
            >
              <circle
                cx="350"
                cy="350"
                r="295"
                fill="none"
                stroke={FRAMER_GLOW}
                strokeWidth="5"
                strokeDasharray="340 110 220 90"
                strokeLinecap="round"
              />
            </svg>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: FONT_SANS, fontSize: 54, fontWeight: 500, color: "#F8FAFC" }}>
                Zero Hallucinations
              </div>
              <div
                style={{
                  fontFamily: FONT_SANS,
                  fontSize: 56,
                  fontWeight: 700,
                  marginTop: 6,
                  color: "#60A5FA",
                  textShadow: `0 0 36px ${FRAMER_BLUE}88`,
                }}
              >
                Citation-Backed
              </div>
            </div>
          </div>
        )}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Beat 7 (190f): 3D Layered Depth Field Tiles (Study, Tech, Legal, Finance, Construction, Research — Tile 9)
const FIELD_TILES = [
  { label: "Research", Icon: FlaskConical, x: -340, y: -110, depthBlur: 2, scale: 0.8, delay: 12 },
  { label: "Legal", Icon: Scale, x: 350, y: -90, depthBlur: 2, scale: 0.82, delay: 20 },
  { label: "Finance", Icon: Landmark, x: -240, y: 120, depthBlur: 1, scale: 0.9, delay: 28 },
  { label: "Site Ops", Icon: Building2, x: 250, y: 110, depthBlur: 1, scale: 0.9, delay: 36 },
  { label: "Study", Icon: BookOpen, x: -120, y: -20, depthBlur: 0, scale: 1.05, delay: 44 },
  { label: "Engineering", Icon: Cpu, x: 110, y: 10, depthBlur: 0, scale: 1.08, delay: 52 },
];

export const TourBeat7FieldStack: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const float = Math.sin(frame * 0.06) * 8;

  return (
    <AbsoluteFill>
      <DarkStage glowX={50} glowY={50} glowSize={1100} glowOpacity={0.32} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
        <div style={{ position: "relative", width: 1200, height: 680 }}>
          {FIELD_TILES.map((tile) => {
            const p = spring({ frame: frame - tile.delay, fps, config: { damping: 14, stiffness: 120 } });
            const Icon = tile.Icon;
            return (
              <div
                key={tile.label}
                style={{
                  position: "absolute",
                  left: "50%",
                  top: "50%",
                  transform: `translate(-50%, -50%) translate(${tile.x}px, ${tile.y + float * tile.scale}px) scale(${tile.scale * p})`,
                  opacity: p,
                  filter: tile.depthBlur ? `blur(${tile.depthBlur}px)` : "none",
                }}
              >
                <RimGlassCard
                  glowColor={tile.depthBlur === 0 ? FRAMER_GLOW : FRAMER_BLUE}
                  style={{
                    width: 210,
                    height: 210,
                    borderRadius: 36,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 14,
                  }}
                >
                  <Icon size={58} color="#F8FAFC" strokeWidth={1.8} />
                  <span style={{ fontFamily: FONT_MONO, fontSize: 15, color: FRAMER_GLOW }}>{tile.label}</span>
                </RimGlassCard>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// Beat 8 (190f): Minimal Pitch-Black Logo Reveal & Wordmark (Tiles 10 & 11)
export const TourBeat8LogoFinale: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const iconPop = spring({ frame: frame - 6, fps, config: { damping: 15, stiffness: 110 } });
  const wordPop = spring({ frame: frame - 36, fps, config: { damping: 14, stiffness: 110 } });
  const fadeOut = interpolate(frame, [168, 190], [1, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill style={{ opacity: fadeOut }}>
      <DarkStage glowX={50} glowY={48} glowSize={780} glowOpacity={0.2} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 22 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 26,
            transform: `scale(${0.88 + iconPop * 0.12})`,
            opacity: iconPop,
          }}
        >
          <div
            style={{
              width: 94,
              height: 94,
              borderRadius: 26,
              background: `linear-gradient(135deg, ${FRAMER_BLUE}, ${FRAMER_GLOW})`,
              boxShadow: `0 0 60px ${FRAMER_BLUE}77`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={48} color="#FFFFFF" />
          </div>
          <div
            style={{
              opacity: wordPop,
              transform: `translateX(${(1 - wordPop) * -28}px)`,
              fontFamily: FONT_SANS,
              fontSize: 78,
              fontWeight: 700,
              letterSpacing: "-0.03em",
              color: "#F8FAFC",
            }}
          >
            DocuMind AI
          </div>
        </div>

        <div
          style={{
            opacity: wordPop,
            fontFamily: FONT_MONO,
            fontSize: 20,
            letterSpacing: "0.22em",
            color: COLORS.cyan,
          }}
        >
          ONE PLATFORM · EVERY FIELD · VERIFIED ANSWERS
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
