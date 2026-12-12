import React from "react";
import { AbsoluteFill, Audio, staticFile } from "remotion";
import { TransitionSeries, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import {
  TourBeat1Hook,
  TourBeat2Button,
  TourBeat3MacroReveal,
} from "./scenes/TourFramerIntro";
import {
  TourBeat4FloatingModal,
  TourBeat5BentoPan,
} from "./scenes/TourFramerWorkspace";
import {
  TourBeat6PulseRing,
  TourBeat7FieldStack,
  TourBeat8LogoFinale,
} from "./scenes/TourFramerOutro";
import { BEAT_DURATIONS, FRAMER_BLACK, TOUR_TRANSITION_FRAMES } from "./tourTheme";

const SNAPPY_SPRING = springTiming({
  config: { damping: 200 },
  durationInFrames: TOUR_TRANSITION_FRAMES,
});

export const DocuMindPlatformTour: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: FRAMER_BLACK }}>
      <Audio src={staticFile("assets/audio/tour/tour_master_mix.wav")} />

      <TransitionSeries>
        <TransitionSeries.Sequence durationInFrames={BEAT_DURATIONS.b1Hook}>
          <TourBeat1Hook />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={SNAPPY_SPRING} />

        <TransitionSeries.Sequence durationInFrames={BEAT_DURATIONS.b2Button}>
          <TourBeat2Button />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-bottom-right" })} timing={SNAPPY_SPRING} />

        <TransitionSeries.Sequence durationInFrames={BEAT_DURATIONS.b3MacroReveal}>
          <TourBeat3MacroReveal />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={SNAPPY_SPRING} />

        <TransitionSeries.Sequence durationInFrames={BEAT_DURATIONS.b4ModalPrompt}>
          <TourBeat4FloatingModal />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-bottom" })} timing={SNAPPY_SPRING} />

        <TransitionSeries.Sequence durationInFrames={BEAT_DURATIONS.b5BentoPan}>
          <TourBeat5BentoPan />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={wipe({ direction: "from-left" })} timing={SNAPPY_SPRING} />

        <TransitionSeries.Sequence durationInFrames={BEAT_DURATIONS.b6PulseRing}>
          <TourBeat6PulseRing />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={slide({ direction: "from-right" })} timing={SNAPPY_SPRING} />

        <TransitionSeries.Sequence durationInFrames={BEAT_DURATIONS.b7FieldStack}>
          <TourBeat7FieldStack />
        </TransitionSeries.Sequence>
        <TransitionSeries.Transition presentation={fade()} timing={SNAPPY_SPRING} />

        <TransitionSeries.Sequence durationInFrames={BEAT_DURATIONS.b8LogoFinale}>
          <TourBeat8LogoFinale />
        </TransitionSeries.Sequence>
      </TransitionSeries>
    </AbsoluteFill>
  );
};
