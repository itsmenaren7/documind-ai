import React from "react";
import { AbsoluteFill, Audio, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import { ArrowUp, Plus, Sparkles } from "lucide-react";
import { DarkStage, FramerCursor, RimGlassCard } from "./components/TourPrimitives";
import { TourBeat4FloatingModal, TourBeat5BentoPan } from "./scenes/TourFramerWorkspace";
import { TourBeat6PulseRing, TourBeat7FieldStack } from "./scenes/TourFramerOutro";
import { COLORS, FONT_MONO, FONT_SANS, FRAMER_BLACK, FRAMER_BLUE, FRAMER_GLOW } from "./tourTheme";

// Launch-craft 25.00s timeline (750 frames @ 30fps):
// 6 beats with 5x8f snappy transitions = 40 overlap frames -> sequence sum = 790 -> 750f (25.00s)
const CUT_FRAMES = 8;
const SNAP_SPRING = springTiming({ config: { damping: 200 }, durationInFrames: CUT_FRAMES });

// Beat A (110f = 0.00s..3.67s): Open ALREADY MOVING on + New Workspace click -> Macro pullback reveal
const SprintBeat1Opener: React.FC = () => {
  const frame = useCurrentFrame();
  const clicked = frame >= 34;
  const zoomOut = interpolate(frame, [42, 102], [2.15, 1.0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const panY = interpolate(frame, [42, 102], [-90, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill>
      <DarkStage glowX={50} glowY={45} glowSize={1250} glowOpacity={clicked ? 0.34 : 0.22} />
      {!clicked || frame < 48 ? (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div
            style={{
              transform: `scale(${clicked ? 1.06 : interpolate(frame, [0, 34], [0.95, 1.02])})`,
              display: "flex",
              alignItems: "center",
              gap: 24,
              padding: "34px 66px",
              borderRadius: 40,
              border: `3.5px solid ${clicked ? FRAMER_GLOW : FRAMER_BLUE}`,
              background: clicked ? "rgba(59,130,246,0.24)" : "rgba(5,10,24,0.92)",
              boxShadow: `0 0 75px ${clicked ? FRAMER_GLOW : FRAMER_BLUE}55`,
            }}
          >
            <div
              style={{
                width: 66,
                height: 66,
                borderRadius: "9999px",
                border: `3px solid ${clicked ? FRAMER_GLOW : FRAMER_BLUE}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Plus size={36} color={clicked ? FRAMER_GLOW : FRAMER_BLUE} strokeWidth={2.5} />
            </div>
            <span style={{ fontFamily: FONT_SANS, fontSize: 58, fontWeight: 700, color: "#F8FAFC" }}>
              DocuMind Workspace
            </span>
          </div>
          <FramerCursor
            scale={1.8}
            waypoints={[
              { frame: 0, x: 1320, y: 800 },
              { frame: 34, x: 1120, y: 580, click: true },
            ]}
          />
        </AbsoluteFill>
      ) : (
        <AbsoluteFill
          style={{
            alignItems: "center",
            justifyContent: "center",
            transform: `scale(${zoomOut}) translateY(${panY}px)`,
          }}
        >
          <RimGlassCard
            glowColor={FRAMER_GLOW}
            style={{
              width: 1460,
              height: 830,
              borderRadius: 30,
              padding: 40,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <span style={{ fontFamily: FONT_SANS, fontSize: 24, fontWeight: 700, color: "#F8FAFC" }}>
                DocuMind AI · Multi-Field RAG
              </span>
              <span style={{ fontFamily: FONT_MONO, fontSize: 15, color: FRAMER_GLOW }}>
                PDF · DOCX · XLSX · OCR · VECTOR INDEXED
              </span>
            </div>
            <div style={{ textAlign: "center" }}>
              <div style={{ fontFamily: FONT_SANS, fontSize: 64, fontWeight: 800, color: "#F8FAFC" }}>
                Every Document. <span style={{ color: "#60A5FA" }}>Verified Answers.</span>
              </div>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 150px", gap: 18 }}>
              {[
                { k: "Ingestion", v: "99.4%" },
                { k: "Vector Recall", v: "384-dim" },
                { k: "Domains", v: "6 Fields" },
              ].map((m) => (
                <RimGlassCard key={m.k} style={{ borderRadius: 20, padding: 22 }}>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 13, color: COLORS.cyan }}>{m.k}</div>
                  <div style={{ fontFamily: FONT_MONO, fontSize: 36, fontWeight: 800, color: "#F8FAFC" }}>{m.v}</div>
                </RimGlassCard>
              ))}
              <RimGlassCard
                glowColor={FRAMER_GLOW}
                style={{ borderRadius: 20, display: "flex", alignItems: "center", justifyContent: "center", gap: 12 }}
              >
                <Plus size={26} color="#E2E8F0" />
                <ArrowUp size={26} color={FRAMER_GLOW} />
              </RimGlassCard>
            </div>
          </RimGlassCard>
        </AbsoluteFill>
      )}
    </AbsoluteFill>
  );
};

// Beat F (135f = 20.50s..25.00s): Calm crisp brand + URL held solid (never faded to black!)
const SprintBeat6CalmEnd: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const settle = spring({ frame: frame - 4, fps, config: { damping: 18, stiffness: 105 } });

  return (
    <AbsoluteFill>
      <DarkStage glowX={50} glowY={48} glowSize={840} glowOpacity={0.22} />
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", gap: 24 }}>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 24,
            opacity: settle,
            transform: `scale(${0.92 + settle * 0.08})`,
          }}
        >
          <div
            style={{
              width: 92,
              height: 92,
              borderRadius: 26,
              background: `linear-gradient(135deg, ${FRAMER_BLUE}, ${FRAMER_GLOW})`,
              boxShadow: `0 0 60px ${FRAMER_BLUE}77`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <Sparkles size={46} color="#FFFFFF" />
          </div>
          <div style={{ fontFamily: FONT_SANS, fontSize: 78, fontWeight: 800, letterSpacing: "-0.03em", color: "#F8FAFC" }}>
            DocuMind AI
          </div>
        </div>

        <div style={{ fontFamily: FONT_MONO, fontSize: 22, letterSpacing: "0.2em", color: COLORS.cyan, opacity: settle }}>
          ONE PLATFORM · EVERY FIELD · VERIFIED ANSWERS
        </div>

        <div
          style={{
            marginTop: 8,
            padding: "12px 28px",
            borderRadius: 999,
            border: `1.5px solid ${FRAMER_GLOW}66`,
            background: "rgba(34,211,238,0.1)",
            fontFamily: FONT_MONO,
            fontSize: 22,
            fontWeight: 700,
            color: "#F8FAFC",
            opacity: settle,
          }}
        >
          documind.ai
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

export const DocuMindSprint25s: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: FRAMER_BLACK }}>
      <Audio src={staticFile("assets/audio/tour/sprint_25s_mix.wav")} />

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={110}>
          <SprintBeat1Opener />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={SNAP_SPRING} />

        <TransitionSeries.Sequence durationInFrames={220}>
          <TourBeat4FloatingModal />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={SNAP_SPRING} />

        <TransitionSeries.Sequence durationInFrames={175}>
          <TourBeat5BentoPan />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={SNAP_SPRING} />

        <TransitionSeries.Sequence durationInFrames={95}>
          <TourBeat6PulseRing />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={SNAP_SPRING} />

        <TransitionSeries.Sequence durationInFrames={80}>
          <TourBeat7FieldStack />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={SNAP_SPRING} />

        <TransitionSeries.Sequence durationInFrames={110}>
          <SprintBeat6CalmEnd />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
