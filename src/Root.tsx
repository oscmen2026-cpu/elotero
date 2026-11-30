import React from "react";
import { Composition } from "remotion";
import { Elotero, TOTAL_FRAMES } from "./Elotero";
import { Gallinero, TOTAL_FRAMES as GALLINERO_FRAMES, totalFrames, GallineroProps } from "./Gallinero";

export const RemotionRoot: React.FC = () => (
  <>
    <Composition id="Elotero" component={Elotero} durationInFrames={TOTAL_FRAMES} fps={30} width={1080} height={1920} />
    <Composition
      id="Gallinero"
      component={Gallinero}
      durationInFrames={GALLINERO_FRAMES}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{} as GallineroProps}
      calculateMetadata={({ props }) => ({ durationInFrames: totalFrames((props as GallineroProps).duraciones) })}
    />
  </>
);
