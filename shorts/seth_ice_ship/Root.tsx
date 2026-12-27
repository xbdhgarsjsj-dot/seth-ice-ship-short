import React from "react";
import { Composition } from "remotion";
import { SethIceShip } from "./SethIceShip";
import { FPS, FRAMES, HEIGHT, WIDTH } from "./layout";

export const Root: React.FC = () => (
  <>
    <Composition
      id="SethIceShip"
      component={SethIceShip}
      durationInFrames={FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ captions: true }}
    />
    <Composition
      id="SethIceShipNoCaptions"
      component={SethIceShip}
      durationInFrames={FRAMES}
      fps={FPS}
      width={WIDTH}
      height={HEIGHT}
      defaultProps={{ captions: false }}
    />
  </>
);
