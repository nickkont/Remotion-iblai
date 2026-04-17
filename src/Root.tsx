import React from "react";
import { Composition } from "remotion";
import { ChatDemo, TOTAL_FRAMES } from "./ChatDemo";

export const Root: React.FC = () => {
  return (
    <Composition
      id="ChatDemo"
      component={ChatDemo}
      durationInFrames={TOTAL_FRAMES}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
