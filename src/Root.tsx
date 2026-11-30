import React from "react";
import { Composition } from "remotion";
import { Elotero, TOTAL_FRAMES } from "./Elotero";

export const RemotionRoot: React.FC = () => (
  <Composition
    id="Elotero"
    component={Elotero}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);
