import React from "react";
import { Composition } from "remotion";
import { Elotero, TOTAL_FRAMES } from "./Elotero";
import { Gallinero, TOTAL_FRAMES as GALLINERO_FRAMES, totalFrames, GallineroProps } from "./Gallinero";
import {
  TierraMaceta,
  TOTAL_FRAMES as TIERRA_FRAMES,
  totalFrames as tierraTotalFrames,
  TierraMacetaProps,
} from "./TierraMaceta";
import { Narrado, NarradoProps, totalNarrado } from "./Narrado";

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
    <Composition
      id="TierraMaceta"
      component={TierraMaceta}
      durationInFrames={TIERRA_FRAMES}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{} as TierraMacetaProps}
      calculateMetadata={({ props }) => ({ durationInFrames: tierraTotalFrames((props as TierraMacetaProps).duraciones) })}
    />
    <Composition
      id="Narrado"
      component={Narrado}
      durationInFrames={300}
      fps={30}
      width={1080}
      height={1920}
      defaultProps={{} as NarradoProps}
      calculateMetadata={({ props }) => ({ durationInFrames: totalNarrado(props as NarradoProps) })}
    />
  </>
);
