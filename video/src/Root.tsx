import React from "react";
import { Composition } from "remotion";
import { DocuMindLaunch } from "./DocuMindLaunch";
import { DocuMindPlatformTour } from "./DocuMindPlatformTour";
import { DocuMindSprint25s } from "./DocuMindSprint25s";
import { Scene1Problem } from "./scenes/Scene1Problem";
import { Scene2Intro } from "./scenes/Scene2Intro";
import { Scene3Pipeline } from "./scenes/Scene3Pipeline";
import { Scene4NeuralAI } from "./scenes/Scene4NeuralAI";
import { Scene5AppShowcase } from "./scenes/Scene5AppShowcase";
import { Scene6Security } from "./scenes/Scene6Security";
import { Scene7Finale } from "./scenes/Scene7Finale";
import {
  SCENE_FRAMES,
  TOTAL_DURATION_FRAMES,
  VIDEO_FPS,
  VIDEO_HEIGHT,
  VIDEO_WIDTH,
} from "./theme";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="DocuMindLaunch"
        component={DocuMindLaunch}
        durationInFrames={TOTAL_DURATION_FRAMES}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />

      <Composition
        id="DocuMindPlatformTour"
        component={DocuMindPlatformTour}
        durationInFrames={1350}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />

      <Composition
        id="DocuMindSprint25s"
        component={DocuMindSprint25s}
        durationInFrames={750}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />

      <Composition
        id="Scene1Problem"
        component={Scene1Problem}
        durationInFrames={SCENE_FRAMES.scene1.duration}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
      <Composition
        id="Scene2Intro"
        component={Scene2Intro}
        durationInFrames={SCENE_FRAMES.scene2.duration}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
      <Composition
        id="Scene3Pipeline"
        component={Scene3Pipeline}
        durationInFrames={SCENE_FRAMES.scene3.duration}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
      <Composition
        id="Scene4NeuralAI"
        component={Scene4NeuralAI}
        durationInFrames={SCENE_FRAMES.scene4.duration}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
      <Composition
        id="Scene5AppShowcase"
        component={Scene5AppShowcase}
        durationInFrames={SCENE_FRAMES.scene5.duration}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
      <Composition
        id="Scene6Security"
        component={Scene6Security}
        durationInFrames={SCENE_FRAMES.scene6.duration}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
      <Composition
        id="Scene7Finale"
        component={Scene7Finale}
        durationInFrames={SCENE_FRAMES.scene7.duration}
        fps={VIDEO_FPS}
        width={VIDEO_WIDTH}
        height={VIDEO_HEIGHT}
      />
    </>
  );
};
