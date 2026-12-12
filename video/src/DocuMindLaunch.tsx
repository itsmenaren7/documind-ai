import React from "react";
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
import { Scene1Problem } from "./scenes/Scene1Problem";
import { Scene2Intro } from "./scenes/Scene2Intro";
import { Scene3Pipeline } from "./scenes/Scene3Pipeline";
import { Scene4NeuralAI } from "./scenes/Scene4NeuralAI";
import { Scene5AppShowcase } from "./scenes/Scene5AppShowcase";
import { Scene6Security } from "./scenes/Scene6Security";
import { Scene7Finale } from "./scenes/Scene7Finale";
import { COLORS, SCENE_FRAMES } from "./theme";

export const DocuMindLaunch: React.FC = () => {
  return (
    <AbsoluteFill style={{ backgroundColor: COLORS.bgPrimary }}>
      <Audio src={staticFile("assets/audio/master_mix.wav")} />

      <Sequence
        name="Scene 1 - The Problem"
        from={SCENE_FRAMES.scene1.from}
        durationInFrames={SCENE_FRAMES.scene1.duration}
      >
        <Scene1Problem />
      </Sequence>

      <Sequence
        name="Scene 2 - Brand Introduction"
        from={SCENE_FRAMES.scene2.from}
        durationInFrames={SCENE_FRAMES.scene2.duration}
      >
        <Scene2Intro />
      </Sequence>

      <Sequence
        name="Scene 3 - Document Intelligence"
        from={SCENE_FRAMES.scene3.from}
        durationInFrames={SCENE_FRAMES.scene3.duration}
      >
        <Scene3Pipeline />
      </Sequence>

      <Sequence
        name="Scene 4 - AI Intelligence"
        from={SCENE_FRAMES.scene4.from}
        durationInFrames={SCENE_FRAMES.scene4.duration}
      >
        <Scene4NeuralAI />
      </Sequence>

      <Sequence
        name="Scene 5 - Real Application Showcase"
        from={SCENE_FRAMES.scene5.from}
        durationInFrames={SCENE_FRAMES.scene5.duration}
      >
        <Scene5AppShowcase />
      </Sequence>

      <Sequence
        name="Scene 6 - Security Intelligence"
        from={SCENE_FRAMES.scene6.from}
        durationInFrames={SCENE_FRAMES.scene6.duration}
      >
        <Scene6Security />
      </Sequence>

      <Sequence
        name="Scene 7 - Final Brand Reveal"
        from={SCENE_FRAMES.scene7.from}
        durationInFrames={SCENE_FRAMES.scene7.duration}
      >
        <Scene7Finale />
      </Sequence>
    </AbsoluteFill>
  );
};
