import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Easing,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  interpolateColors,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/* =========================================================
   ¿ESTO YA ES UN GALLINERO?   1080x1920 · 30 fps · 80 s
   ========================================================= */

export const TOTAL_FRAMES = 2400;
const TITLE = "Anton, Impact, sans-serif";
const BODY = "Montserrat, Arial, sans-serif";
const INK = "#1A1A22";
const SW = 7; // stroke width (thick cartoon outline)

const useFonts = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const a = new FontFace("Anton", `url(${staticFile("fonts/Anton.ttf")})`);
    const m = new FontFace("Montserrat", `url(${staticFile("fonts/Montserrat.ttf")})`, { weight: "100 900" });
    Promise.all([a.load(), m.load()])
      .then((fs) => { fs.forEach((f) => (document as any).fonts.add(f)); continueRender(h); })
      .catch(() => continueRender(h));
  }, [h]);
};

const clamp = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
const lerp = (f: number, a: number, b: number, from = 0, to = 1, ease = Easing.inOut(Easing.cubic)) =>
  interpolate(f, [a, b], [from, to], { ...clamp, easing: ease });

/* ---------------- TIMELINE ---------------- */
type Sc = { id: string; s: number; e: number; title?: string; color?: string; cap: string };
const SC: Sc[] = [
  { id: "hook", s: 0, e: 150, title: "¿ESTO YA ES\nUN GALLINERO?", color: "#FFD23F", cap: "Tienes gallinas y les pones una *caja* encima" },
  { id: "night", s: 150, e: 300, title: "¡LLEGÓ EL\nTLACUACHE!", color: "#FF3B3B", cap: "pero en la noche llega el *tlacuache* y adiós gallinas" },
  { id: "box", s: 300, e: 420, title: "¡CAJA BIEN\nCERRADA!", color: "#FFFFFF", cap: "entonces haces una *casita* de madera bien cerrada" },
  { id: "stink", s: 420, e: 570, title: "¡HUELE A\nAMONIACO!", color: "#9BE15D", cap: "pero la caca suelta *amoniaco* y sin aire se enferman" },
  { id: "vents", s: 570, e: 690, title: "VENTILAS\nARRIBA", color: "#4FC3F7", cap: "le abres *ventilas* arriba donde no les pegue el aire" },
  { id: "hex", s: 690, e: 870, title: "¡ESA MALLA\nNO PROTEGE!", color: "#FF3B3B", cap: "le haces un patio con *malla* de gallinero pero esa es para que no salgan no para que no entren" },
  { id: "weld", s: 870, e: 990, title: "MALLA DE\nALAMBRE SOLDADO", color: "#FFD23F", cap: "usas malla de alambre *soldado* mucho más gruesa" },
  { id: "dig", s: 990, e: 1170, title: "¡ENTRA\nPOR ABAJO!", color: "#FF8A1F", cap: "pero escarba por *abajo* entonces entierras la malla unos 30 centímetros" },
  { id: "mud", s: 1170, e: 1320, title: "CAMA DE\nVIRUTA", color: "#FFFFFF", cap: "cuando llueve el piso se vuelve *lodo* le pones viruta o paja" },
  { id: "perch", s: 1320, e: 1470, title: "¡DUERMEN\nEN ALTO!", color: "#9BE15D", cap: "las gallinas duermen en *alto* ponles palos unos 20 centímetros por gallina" },
  { id: "nest", s: 1470, e: 1620, title: "UN NIDAL POR\nCADA 4 GALLINAS", color: "#FFD23F", cap: "y para que no pongan donde sea un *nidal* oscuro por cada cuatro" },
  { id: "blue", s: 1620, e: 1800, title: "LO QUE\nNADIE VE", color: "#FFD23F", cap: "con menos de 14 horas de *luz* ponen menos huevo por eso la ventana va al sol" },
  { id: "party", s: 1800, e: 1950, title: "¡FELICIDADES!", color: "#2ECC71", cap: "felicidades ya tienes un *gallinero*" },
  { id: "recap", s: 1950, e: 2130, title: "TU GALLINERO", color: "#FFFFFF", cap: "ventilas malla soldada y enterrada *perchas* nidales y viruta" },
  { id: "final", s: 2130, e: 2280, title: "¿GALLINERO…", color: "#FFD23F", cap: "¿esto es un gallinero o un *buffet* para el tlacuache?" },
  { id: "cta", s: 2280, e: 2400, title: "¿TÚ TIENES\nGALLINAS?", color: "#FFD23F", cap: "dime en los *comentarios* cuántas tienes" },
];
const S = Object.fromEntries(SC.map((x) => [x.id, x])) as Record<string, Sc>;
const at = (f: number) => SC.find((x) => f >= x.s && f < x.e) || SC[SC.length - 1];

/* ---------------- PALETTE ---------------- */
const P = {
  sky: "#4DB8FF", skyLow: "#BDE8FF", night: "#13204F", nightLow: "#2D3F86",
  grass: "#5CCB3E", grassDark: "#3DA52A", dirt: "#9A5B2E", dirtDark: "#7A4320", dirtTop: "#5E3417",
  wood: "#D9954E", woodDark: "#A8652B", roof: "#C9452F", white: "#FFFFFF",
};

/* =========================================================
   BACKGROUND (sky, colonia, fence, grass, ground cutaway)
   ========================================================= */
const nightAmount = (f: number) =>
  Math.max(lerp(f, S.night.s - 10, S.night.s + 20) * (1 - lerp(f, S.night.e - 20, S.night.e)), lerp(f, S.dig.s, S.dig.s + 25) * (1 - lerp(f, S.dig.e - 25, S.dig.e)));

const Background: React.FC = () => {
  const f = useCurrentFrame();
  const n = nightAmount(f);
  const rain = lerp(f, S.mud.s, S.mud.s + 15) * (1 - lerp(f, S.mud.e - 40, S.mud.e - 20));
  const top = interpolateColors(Math.max(n, rain * 0.6), [0, 1], [P.sky, P.night]);
  const low = interpolateColors(Math.max(n, rain * 0.6), [0, 1], [P.skyLow, P.nightLow]);
  const houses = [
    { x: -470, w: 220, h: 300, c: "#7FD3F7" }, { x: -250, w: 230, h: 350, c: "#FFD23F" }, { x: -20, w: 210, h: 330, c: "#FF8FB1" }, { x: 190, w: 180, h: 260, c: "#FFD23F" },
    { x: 370, w: 230, h: 360, c: "#7FD3F7" }, { x: 600, w: 190, h: 280, c: "#B18CFF" },
    { x: 790, w: 310, h: 340, c: "#FF9F43" }, { x: 1100, w: 220, h: 300, c: "#FF8FB1" }, { x: 1320, w: 240, h: 350, c: "#9BE15D" },
  ];
  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={low} /></linearGradient>
      </defs>
      <rect x={-700} y={-400} width={2480} height={1700} fill="url(#sky)" />
      {/* sun / moon */}
      <g opacity={1 - n} transform={`translate(130 ${150 + n * 200}) rotate(${f * 0.6})`}>
        {Array.from({ length: 10 }).map((_, i) => (
          <rect key={i} x={-8} y={-95} width={16} height={30} rx={6} fill="#FFC107" stroke={INK} strokeWidth={4} transform={`rotate(${i * 36})`} />
        ))}
        <circle r={58} fill="#FFD23F" stroke={INK} strokeWidth={SW} />
      </g>
      <g opacity={n}>
        <circle cx={900} cy={170} r={50} fill="#FFF3C4" stroke={INK} strokeWidth={5} />
        {Array.from({ length: 28 }).map((_, i) => (
          <circle key={i} cx={(i * 173) % 1080} cy={40 + ((i * 97) % 520)} r={i % 3 ? 3 : 5} fill="#fff" opacity={0.5 + 0.5 * Math.sin(f / 8 + i)} />
        ))}
      </g>
      {/* clouds */}
      {[0, 1].map((i) => {
        const x = ((i * 600 + f * 0.8) % 1500) - 300;
        return (
          <g key={i} transform={`translate(${x} ${110 + i * 130})`} opacity={1 - n * 0.6}>
            <path d="M0 40 Q 10 0 60 10 Q 90 -25 140 5 Q 190 0 190 40 Z" fill="#fff" stroke={INK} strokeWidth={5} />
          </g>
        );
      })}
      {/* colonia */}
      {houses.map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${1060 - h.h})`}>
          <rect width={h.w} height={h.h} fill={interpolateColors(n, [0, 1], [h.c, "#4A4A7A"])} stroke={INK} strokeWidth={SW} />
          <rect x={h.w / 2 - 34} y={-60} width={68} height={62} rx={14} fill="#2B2B33" stroke={INK} strokeWidth={5} />
          {[0, 1].map((j) => (
            <rect key={j} x={24 + j * (h.w - 110)} y={50} width={62} height={62} rx={6} fill={n > 0.5 ? "#FFE08A" : "#BFE9FF"} stroke={INK} strokeWidth={5} />
          ))}
        </g>
      ))}
      {/* fence */}
      {Array.from({ length: 40 }).map((_, i) => (
        <rect key={i} x={i * 58 - 600} y={1000} width={50} height={210} rx={6} fill={interpolateColors(n, [0, 1], ["#C98B4E", "#5E4A55"])} stroke={INK} strokeWidth={5} />
      ))}
      <rect x={-700} y={1040} width={2480} height={20} fill={interpolateColors(n, [0, 1], ["#A86C35", "#4A3A45"])} stroke={INK} strokeWidth={4} />
      {/* grass + ground cutaway */}
      <rect x={-700} y={1180} width={2480} height={80} fill={interpolateColors(n, [0, 1], [P.grass, "#2F5A40"])} stroke={INK} strokeWidth={SW} />
      <rect x={-700} y={1250} width={2480} height={70} fill={P.dirtTop} />
      <rect x={-700} y={1320} width={2480} height={900} fill={P.dirt} />
      <path d="M-700 1320 Q -200 1305 0 1320 Q 270 1305 540 1322 T 1080 1318 T 1780 1320" stroke={INK} strokeWidth={5} fill="none" />
      {Array.from({ length: 70 }).map((_, i) => (
        <ellipse key={i} cx={((i * 211) % 1800) - 360} cy={1350 + ((i * 131) % 760)} rx={10 + (i % 4) * 4} ry={7 + (i % 3) * 3} fill={P.dirtDark} />
      ))}
      {/* worm */}
      <path d={`M ${120 + Math.sin(f / 10) * 8} 1390 q 20 -14 40 0 q 20 14 40 0`} stroke="#FF8FA3" strokeWidth={12} strokeLinecap="round" fill="none" />
      {/* rain */}
      {rain > 0.01 && Array.from({ length: 60 }).map((_, i) => {
        const y = ((i * 97 + f * 28) % 1300);
        return <line key={i} x1={(i * 53) % 1080} y1={y} x2={(i * 53) % 1080 - 10} y2={y + 34} stroke="#BFE9FF" strokeWidth={5} opacity={0.8 * rain} />;
      })}
    </g>
  );
};

/* =========================================================
   CHARACTERS
   ========================================================= */
const Hen: React.FC<{ x: number; y: number; s?: number; c?: string; flip?: boolean; seed?: number; sleep?: boolean }> = ({ x, y, s = 1, c = "#FFFFFF", flip, seed = 0, sleep }) => {
  const f = useCurrentFrame();
  const peck = sleep ? 0 : Math.max(0, Math.sin((f + seed * 17) / 6)) ** 6 * 28;
  const bob = sleep ? Math.sin((f + seed * 9) / 14) * 2 : Math.sin((f + seed * 11) / 5) * 3;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${flip ? -s : s} ${s})`}>
      {!sleep && <><line x1={-8} y1={-6} x2={-12} y2={14} stroke="#F39C12" strokeWidth={6} strokeLinecap="round" /><line x1={10} y1={-6} x2={14} y2={14} stroke="#F39C12" strokeWidth={6} strokeLinecap="round" /></>}
      <path d="M -46 -38 Q -62 -70 -40 -76 Q -30 -60 -24 -54 Z" fill={c} stroke={INK} strokeWidth={5} />
      <ellipse cx={0} cy={-34} rx={44} ry={32} fill={c} stroke={INK} strokeWidth={5} />
      <path d="M -10 -40 Q 6 -22 24 -38" stroke={INK} strokeWidth={4} fill="none" opacity={0.5} />
      <g transform={`rotate(${peck} 30 -50)`}>
        <circle cx={34} cy={-66} r={20} fill={c} stroke={INK} strokeWidth={5} />
        <path d="M 22 -86 q 6 -14 12 -2 q 6 -14 12 0 q 4 10 -6 8 Z" fill="#FF3B3B" stroke={INK} strokeWidth={4} />
        <path d="M 52 -68 L 66 -62 L 52 -56 Z" fill="#FFA726" stroke={INK} strokeWidth={4} />
        <path d="M 46 -54 q 4 12 -4 14 q -6 -6 0 -14" fill="#FF3B3B" stroke={INK} strokeWidth={3} />
        {sleep ? <path d="M 34 -70 q 6 4 12 0" stroke={INK} strokeWidth={4} fill="none" /> : <circle cx={40} cy={-70} r={4} fill={INK} />}
      </g>
    </g>
  );
};

const Tlacuache: React.FC<{ x: number; y: number; s?: number; flip?: boolean; dig?: boolean }> = ({ x, y, s = 1, flip, dig }) => {
  const f = useCurrentFrame();
  const step = Math.sin(f / 3) * (dig ? 10 : 6);
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <path d={`M -80 -40 Q -150 -50 -170 ${-80 + step}`} stroke="#F4A6B8" strokeWidth={10} fill="none" strokeLinecap="round" />
      <path d="M -80 -40 Q -150 -50 -170 -80" stroke={INK} strokeWidth={16} fill="none" strokeLinecap="round" opacity={0} />
      <rect x={-60} y={-16} width={16} height={24} rx={6} fill="#F4A6B8" stroke={INK} strokeWidth={4} transform={`rotate(${step})`} />
      <rect x={30} y={-16} width={16} height={24} rx={6} fill="#F4A6B8" stroke={INK} strokeWidth={4} transform={`rotate(${-step})`} />
      <ellipse cx={-10} cy={-48} rx={80} ry={44} fill="#9A9AAA" stroke={INK} strokeWidth={5} />
      <path d="M -60 -70 q 20 -20 40 -4 M -20 -84 q 20 -14 40 2" stroke="#B9B9C8" strokeWidth={6} fill="none" />
      <circle cx={62} cy={-62} r={22} fill={INK} />
      <path d="M 50 -84 Q 120 -78 130 -56 Q 100 -34 54 -38 Z" fill="#FFFFFF" stroke={INK} strokeWidth={5} />
      <circle cx={132} cy={-56} r={9} fill="#FF7A9A" stroke={INK} strokeWidth={3} />
      <circle cx={88} cy={-66} r={6} fill={INK} />
      <path d="M 112 -46 l 4 8 l 4 -8" fill="#fff" stroke={INK} strokeWidth={2} />
    </g>
  );
};

const Beto: React.FC<{ x: number; y: number; s?: number; flip?: boolean; pose?: "idle" | "hammer" | "point" | "happy" | "scared" }> = ({ x, y, s = 1, flip, pose = "idle" }) => {
  const f = useCurrentFrame();
  const armR = pose === "hammer" ? -60 + Math.abs(Math.sin(f / 4)) * 90 : pose === "point" ? -100 : pose === "happy" ? -150 + Math.sin(f / 4) * 20 : pose === "scared" ? -160 : 10;
  const armL = pose === "happy" ? 150 - Math.sin(f / 4) * 20 : pose === "scared" ? 160 : -10;
  const jump = pose === "happy" ? Math.abs(Math.sin(f / 5)) * -20 : pose === "scared" ? Math.sin(f) * 3 : Math.sin(f / 12) * 2;
  return (
    <g transform={`translate(${x} ${y + jump}) scale(${flip ? -s : s} ${s})`}>
      <rect x={-34} y={-110} width={28} height={110} rx={10} fill="#2C5BA8" stroke={INK} strokeWidth={5} />
      <rect x={6} y={-110} width={28} height={110} rx={10} fill="#2C5BA8" stroke={INK} strokeWidth={5} />
      <ellipse cx={-22} cy={2} rx={26} ry={12} fill="#5A3A22" stroke={INK} strokeWidth={4} />
      <ellipse cx={22} cy={2} rx={26} ry={12} fill="#5A3A22" stroke={INK} strokeWidth={4} />
      <g transform={`rotate(${armL} -52 -210)`}>
        <rect x={-66} y={-214} width={26} height={96} rx={12} fill="#E84A3C" stroke={INK} strokeWidth={5} />
        <circle cx={-53} cy={-114} r={15} fill="#D9956A" stroke={INK} strokeWidth={4} />
      </g>
      <rect x={-56} y={-230} width={112} height={140} rx={30} fill="#E84A3C" stroke={INK} strokeWidth={5} />
      {[-36, -12, 12, 36].map((xx) => <line key={xx} x1={xx} y1={-226} x2={xx} y2={-94} stroke="#B8322A" strokeWidth={6} />)}
      <rect x={-40} y={-180} width={80} height={90} rx={12} fill="#3A6FC4" stroke={INK} strokeWidth={5} />
      <g transform={`rotate(${armR} 52 -210)`}>
        <rect x={40} y={-214} width={26} height={96} rx={12} fill="#E84A3C" stroke={INK} strokeWidth={5} />
        <circle cx={53} cy={-114} r={15} fill="#D9956A" stroke={INK} strokeWidth={4} />
        {pose === "hammer" && <g><rect x={48} y={-150} width={10} height={60} fill="#8B5A2B" stroke={INK} strokeWidth={3} /><rect x={36} y={-160} width={36} height={20} rx={4} fill="#888" stroke={INK} strokeWidth={4} /></g>}
      </g>
      <circle cx={0} cy={-276} r={52} fill="#D9956A" stroke={INK} strokeWidth={5} />
      <circle cx={-18} cy={-284} r={7} fill={INK} />
      <circle cx={18} cy={-284} r={7} fill={INK} />
      <path d="M -30 -258 Q -16 -268 0 -258 Q 16 -268 30 -258 Q 16 -246 0 -252 Q -16 -246 -30 -258 Z" fill="#3B2314" stroke={INK} strokeWidth={3} />
      {pose === "happy" ? <path d="M -16 -244 Q 0 -228 16 -244" stroke={INK} strokeWidth={5} fill="#B03A2E" /> : pose === "scared" ? <ellipse cx={0} cy={-238} rx={10} ry={14} fill="#B03A2E" stroke={INK} strokeWidth={4} /> : null}
      <ellipse cx={0} cy={-312} rx={100} ry={22} fill="#F2CF6B" stroke={INK} strokeWidth={5} />
      <path d="M -50 -314 Q -46 -372 0 -374 Q 46 -372 50 -314 Z" fill="#F2CF6B" stroke={INK} strokeWidth={5} />
      <rect x={-48} y={-334} width={96} height={14} fill="#B8322A" />
    </g>
  );
};

/* =========================================================
   GALLINERO (the build evolves with the timeline)
   ========================================================= */
const HX = 170, HW = 380, HY = 880, GY = 1250; // house x, width, top y, ground y
const RX = HX + HW, RW = 330, RY = 980; // run

const Coop: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const boxIn = spring({ frame: f - S.box.s, fps, config: { damping: 12 } });
  const hasBox = f >= S.box.s;
  const vents = f >= S.vents.s + 20;
  const runIn = f >= S.hex.s;
  const weld = f >= S.weld.s + 20;
  const buried = f >= S.dig.s + 110;
  const cut = f >= S.mud.s; // front wall removed → see inside
  const litter = f >= S.mud.s + 70;
  const perches = f >= S.perch.s + 40;
  const nests = f >= S.nest.s + 30;
  const windowOn = f >= S.blue.s;
  const ripped = f >= S.hex.s + 110 && !weld;
  const wallCol = interpolateColors(nightAmount(f), [0, 1], [P.wood, "#6B5A6E"]);

  return (
    <g>
      {/* crate (hook / night) */}
      {f < S.box.s && (
        <g transform={`translate(540 ${GY}) rotate(${f > S.night.s + 70 ? lerp(f, S.night.s + 70, S.night.s + 85, 0, -35) : 0} -150 0)`}>
          {[0, 1, 2, 3].map((i) => <rect key={i} x={-150} y={-180 + i * 46} width={300} height={30} fill={P.wood} stroke={INK} strokeWidth={SW} />)}
          <rect x={-150} y={-190} width={24} height={190} fill={P.woodDark} stroke={INK} strokeWidth={SW} />
          <rect x={126} y={-190} width={24} height={190} fill={P.woodDark} stroke={INK} strokeWidth={SW} />
        </g>
      )}

      {/* run (patio with mesh) */}
      {runIn && (
        <g opacity={lerp(f, S.hex.s, S.hex.s + 15)}>
          <rect x={RX} y={RY} width={RW} height={GY - RY} fill="rgba(255,255,255,0.08)" />
          <defs>
            <pattern id="hex" width="34" height="30" patternUnits="userSpaceOnUse">
              <path d="M 8 0 L 26 0 L 34 15 L 26 30 L 8 30 L 0 15 Z" fill="none" stroke="#C9D3DC" strokeWidth={3} />
            </pattern>
            <pattern id="weld" width="40" height="40" patternUnits="userSpaceOnUse">
              <path d="M 0 0 L 40 0 M 0 0 L 0 40" stroke="#3E4A56" strokeWidth={7} />
            </pattern>
          </defs>
          <rect x={RX} y={RY} width={RW} height={GY - RY} fill={`url(#${weld ? "weld" : "hex"})`} stroke={INK} strokeWidth={SW} />
          {ripped && <path d={`M ${RX + RW - 90} ${GY - 40} q 30 -90 70 -60 q -10 50 -70 60`} fill="#7FB8E0" stroke={INK} strokeWidth={6} />}
          <rect x={RX + RW - 16} y={RY - 10} width={22} height={GY - RY + 10} fill={P.woodDark} stroke={INK} strokeWidth={SW} />
          <rect x={RX} y={RY - 14} width={RW + 6} height={20} fill={P.woodDark} stroke={INK} strokeWidth={SW} />
          {/* buried mesh */}
          {buried && (
            <g>
              <rect x={RX} y={GY} width={RW} height={lerp(f, S.dig.s + 110, S.dig.s + 140, 0, 90)} fill="url(#weld)" stroke={INK} strokeWidth={5} />
            </g>
          )}
        </g>
      )}

      {/* house */}
      {hasBox && (
        <g transform={`translate(${HX + HW / 2} ${GY}) scale(${boxIn}) translate(${-(HX + HW / 2)} ${-GY})`}>
          {/* back wall (visible when cut) */}
          <rect x={HX} y={HY} width={HW} height={GY - HY} fill="#B87638" stroke={INK} strokeWidth={SW} />
          {Array.from({ length: 6 }).map((_, i) => <line key={i} x1={HX + (i + 1) * (HW / 7)} y1={HY} x2={HX + (i + 1) * (HW / 7)} y2={GY} stroke="#8F5726" strokeWidth={5} />)}
          {windowOn && (
            <g>
              <rect x={HX + 230} y={HY + 40} width={110} height={90} fill="#FFF3B0" stroke={INK} strokeWidth={6} />
              <line x1={HX + 285} y1={HY + 40} x2={HX + 285} y2={HY + 130} stroke={INK} strokeWidth={5} />
            </g>
          )}
          {/* litter */}
          {litter && (
            <g>
              <rect x={HX + 6} y={GY - 46} width={HW - 12} height={46} fill="#F2D27A" stroke={INK} strokeWidth={4} />
              {Array.from({ length: 22 }).map((_, i) => <path key={i} d={`M ${HX + 16 + i * 16} ${GY - 36 + (i % 3) * 8} q 8 -8 14 0`} stroke="#C79A3B" strokeWidth={4} fill="none" />)}
            </g>
          )}
          {/* mud */}
          {cut && !litter && (
            <path d={`M ${HX + 6} ${GY - 30} Q ${HX + 100} ${GY - 52} ${HX + 190} ${GY - 30} T ${HX + HW - 6} ${GY - 34} L ${HX + HW - 6} ${GY} L ${HX + 6} ${GY} Z`} fill="#6B4226" stroke={INK} strokeWidth={4} />
          )}
          {/* perches */}
          {perches && [0, 1].map((i) => (
            <g key={i} transform={`translate(0 ${lerp(f, S.perch.s + 40 + i * 8, S.perch.s + 55 + i * 8, -40, 0, Easing.out(Easing.back(2)))})`}>
              <rect x={HX + 150 + i * 30} y={HY + 150 + i * 70} width={HW - 170 - i * 30} height={18} rx={9} fill="#8B5A2B" stroke={INK} strokeWidth={5} />
            </g>
          ))}
          {/* nests */}
          {nests && [0, 1].map((i) => (
            <g key={i} transform={`translate(${HX + 20} ${HY + 150 + i * 105}) scale(${spring({ frame: f - S.nest.s - 30 - i * 8, fps, config: { damping: 10 } })})`}>
              <rect x={0} y={0} width={110} height={90} fill="#5A3A22" stroke={INK} strokeWidth={6} />
              <path d="M 8 90 Q 55 60 102 90 Z" fill="#F2D27A" stroke={INK} strokeWidth={4} />
              {f > S.nest.s + 80 + i * 15 && <ellipse cx={55} cy={74} rx={16} ry={20} fill="#FFF7E6" stroke={INK} strokeWidth={4} />}
            </g>
          ))}
          {/* front wall (hidden when cut) */}
          {!cut && (
            <g>
              <rect x={HX} y={HY} width={HW} height={GY - HY} fill={wallCol} stroke={INK} strokeWidth={SW} />
              {Array.from({ length: 6 }).map((_, i) => <line key={i} x1={HX + (i + 1) * (HW / 7)} y1={HY} x2={HX + (i + 1) * (HW / 7)} y2={GY} stroke={P.woodDark} strokeWidth={5} />)}
              <rect x={HX + 140} y={GY - 120} width={90} height={120} rx={8} fill={P.woodDark} stroke={INK} strokeWidth={SW} />
            </g>
          )}
          {cut && <rect x={HX} y={HY} width={HW} height={GY - HY} fill="none" stroke={INK} strokeWidth={SW + 2} strokeDasharray="22 14" />}
          {/* vents */}
          {vents && [0, 1].map((i) => (
            <g key={i} transform={`translate(${HX + 40 + i * 190} ${HY + 18}) scale(${spring({ frame: f - S.vents.s - 20 - i * 6, fps, config: { damping: 9 } })})`}>
              <rect x={0} y={0} width={110} height={44} fill="#20242E" stroke={INK} strokeWidth={5} />
              {Array.from({ length: 5 }).map((_, k) => <line key={k} x1={k * 22 + 11} y1={0} x2={k * 22 + 11} y2={44} stroke="#9AA6B2" strokeWidth={3} />)}
            </g>
          ))}
          {/* roof */}
          <path d={`M ${HX - 40} ${HY + 10} L ${HX + HW / 2} ${HY - 120} L ${HX + HW + 40} ${HY + 10} Z`} fill={P.roof} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
          {[1, 2, 3, 4].map((i) => <line key={i} x1={HX - 40 + i * 25} y1={HY + 10 - i * 26} x2={HX + HW + 40 - i * 25} y2={HY + 10 - i * 26} stroke="#9E3322" strokeWidth={4} opacity={0} />)}
        </g>
      )}
    </g>
  );
};

/* ---------------- Stink & air ---------------- */
const Stink: React.FC = () => {
  const f = useCurrentFrame();
  const o = lerp(f, S.stink.s + 10, S.stink.s + 30) * (1 - lerp(f, S.vents.s + 30, S.vents.s + 60));
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      {Array.from({ length: 7 }).map((_, i) => {
        const t = ((f + i * 14) % 90) / 90;
        return <path key={i} d={`M ${HX + 40 + i * 50} ${GY - 40 - t * 260} q 20 -20 0 -40 q -20 -20 0 -40`} stroke="#8BC34A" strokeWidth={12} fill="none" strokeLinecap="round" opacity={1 - t} />;
      })}
    </g>
  );
};
const AirFlow: React.FC = () => {
  const f = useCurrentFrame();
  const o = lerp(f, S.vents.s + 30, S.vents.s + 45) * (1 - lerp(f, S.vents.e - 10, S.vents.e));
  if (o <= 0) return null;
  return (
    <g opacity={o}>
      {[0, 1, 2].map((i) => {
        const t = ((f + i * 15) % 45) / 45;
        return <path key={i} d={`M ${HX + 60 + i * 110} ${HY + 60 - t * 160} l -16 30 h 32 Z`} fill="#4FC3F7" stroke={INK} strokeWidth={4} />;
      })}
    </g>
  );
};

/* ---------------- Magnifier ---------------- */
const Lens: React.FC<{ x: number; y: number; r?: number; children: React.ReactNode; delay?: number; label?: string }> = ({ x, y, r = 170, children, delay = 0, label }) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - delay, fps, config: { damping: 11 } });
  const id = `lens${x}${y}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={r * 0.62} y={r * 0.62} width={30} height={150} rx={12} fill="#8B5A2B" stroke={INK} strokeWidth={SW} transform={`rotate(-45 ${r * 0.62} ${r * 0.62})`} />
      <defs><clipPath id={id}><circle r={r} /></clipPath></defs>
      <circle r={r + 14} fill="#E8EEF3" stroke={INK} strokeWidth={SW} />
      <g clipPath={`url(#${id})`}><rect x={-r} y={-r} width={2 * r} height={2 * r} fill="#F7FBFF" />{children}</g>
      <circle r={r} fill="none" stroke={INK} strokeWidth={SW} />
      {label && (
        <g transform={`translate(0 ${-r - 40})`}>
          <rect x={-label.length * 13 - 20} y={-30} width={label.length * 26 + 40} height={56} rx={14} fill="#fff" stroke={INK} strokeWidth={5} />
          <text x={0} y={10} textAnchor="middle" fontFamily={TITLE} fontSize={34} fill={INK}>{label}</text>
        </g>
      )}
    </g>
  );
};

/* =========================================================
   ACTORS PER SCENE
   ========================================================= */
const Actors: React.FC = () => {
  const f = useCurrentFrame();
  const n = at(f).id;
  const hens: React.ReactNode[] = [];
  const cols = ["#FFFFFF", "#C8743C", "#FFFFFF", "#8A4B2A"];

  // hook: hens under crate
  if (f < S.night.s + 80) {
    cols.forEach((c, i) => hens.push(<Hen key={`h${i}`} x={440 + i * 65} y={GY - 6} s={0.8} c={c} seed={i} flip={i % 2 === 1} />));
  }
  // night: tlacuache steals
  if (n === "night") {
    const tx = lerp(f, S.night.s + 20, S.night.s + 70, 1200, 760, Easing.out(Easing.quad));
    const leave = lerp(f, S.night.s + 95, S.night.s + 140, 0, 700);
    hens.push(<Tlacuache key="t" x={tx + leave} y={GY - 10} s={1.1} flip={leave === 0} />);
    if (f > S.night.s + 80) {
      [0, 1, 2, 3].map((i) => {
        const t = ((f + i * 7) % 40) / 40;
        hens.push(<path key={`fe${i}`} d={`M ${540 + i * 40 - 60} ${GY - 120 - t * 200} q 20 -10 30 10 q -20 6 -30 -10`} fill="#fff" stroke={INK} strokeWidth={3} opacity={1 - t} />);
      });
    }
  }
  // box..vents: hens in front of the house
  if (f >= S.box.s && f < S.hex.s) {
    [0, 1, 2].forEach((i) => hens.push(<Hen key={`hb${i}`} x={HX + 80 + i * 110} y={GY - 4} s={0.7} c={cols[i]} seed={i} sleep={n === "stink"} />));
  }
  // run scenes: hens in run
  if (f >= S.hex.s && f < S.mud.s) {
    [0, 1, 2].forEach((i) => hens.push(<Hen key={`hr${i}`} x={RX + 70 + i * 95} y={GY - 4} s={0.7} c={cols[i]} seed={i} flip={i === 1} />));
  }
  // hex: tlacuache rips the mesh
  if (n === "hex") {
    const tx = lerp(f, S.hex.s + 50, S.hex.s + 100, 1250, RX + RW + 70);
    hens.push(<Tlacuache key="t2" x={tx} y={GY - 10} s={0.9} flip />);
  }
  // weld: bounces back
  if (n === "weld") {
    const tx = RX + RW + 90 + Math.abs(Math.sin((f - S.weld.s) / 8)) * 30 + lerp(f, S.weld.s + 60, S.weld.s + 100, 0, 400);
    hens.push(<Tlacuache key="t3" x={tx} y={GY - 10} s={0.9} flip />);
  }
  // dig: tunnel under the run
  if (n === "dig") {
    const p = lerp(f, S.dig.s + 15, S.dig.s + 95, 0, 1);
    const blocked = f > S.dig.s + 120;
    const x = 1000 - p * 260;
    const y = GY + 50 + Math.sin(p * Math.PI) * 60;
    hens.push(
      <g key="tun">
        <path d={`M 1010 ${GY} Q 960 ${GY + 120} ${x} ${y + 10}`} stroke="#3E2412" strokeWidth={70} fill="none" strokeLinecap="round" />
        <Tlacuache x={blocked ? x + lerp(f, S.dig.s + 120, S.dig.s + 160, 0, 260) : x} y={y + 40} s={0.6} flip={!blocked} dig />
      </g>
    );
  }
  // inside scenes
  if (f >= S.mud.s && f < S.blue.s) {
    const onPerch = f >= S.perch.s + 70;
    [0, 1, 2].forEach((i) => {
      const px = onPerch ? HX + 210 + i * 80 : HX + 170 + i * 80;
      const py = onPerch ? (i < 2 ? HY + 150 : HY + 220) : GY - 40;
      hens.push(<Hen key={`hi${i}`} x={px} y={py} s={0.6} c={cols[i]} seed={i} sleep={onPerch && n === "perch"} />);
    });
    if (n === "nest") hens.push(<Hen key="hn" x={HX + 75} y={HY + 228} s={0.55} c="#C8743C" seed={5} />);
  }
  // party / recap / final / cta: hens around
  if (f >= S.party.s) {
    [0, 1, 2, 3].forEach((i) => hens.push(<Hen key={`hp${i}`} x={RX + 60 + i * 80} y={GY - 4} s={0.65} c={cols[i]} seed={i + 3} flip={i % 2 === 0} />));
  }
  if (n === "final") {
    hens.push(<Tlacuache key="t4" x={lerp(f, S.final.s + 30, S.final.s + 70, 1250, 1000)} y={GY + 140} s={0.8} flip />);
  }

  // Beto
  let beto: React.ReactNode = null;
  const pose = n === "night" ? "scared" : n === "party" || n === "cta" ? "happy" : ["box", "vents", "weld", "mud", "perch", "nest"].includes(n) ? "hammer" : n === "recap" || n === "final" ? "point" : "idle";
  if (n !== "night" && n !== "dig" && n !== "blue") beto = <Beto x={n === "hook" ? 820 : n === "box" || n === "stink" || n === "vents" ? 990 : 135} y={GY} s={0.9} pose={pose as any} flip={n === "box" || n === "stink" || n === "vents"} />;
  if (n === "night" && f < S.night.s + 140) beto = <Beto x={lerp(f, S.night.s + 60, S.night.s + 100, 1250, 960)} y={GY} s={0.9} pose="scared" flip />;

  return <g>{hens}{beto}</g>;
};

/* ---------------- Lenses per scene ---------------- */
const Lenses: React.FC = () => {
  const f = useCurrentFrame();
  const n = at(f).id;
  if (n === "hex" || n === "weld") {
    const weld = n === "weld";
    return (
      <Lens x={300} y={1745} r={130} delay={(weld ? S.weld.s : S.hex.s) + 20} label={weld ? "SOLDADA ✔" : "HEXAGONAL ✘"}>
        <rect x={-200} y={-200} width={400} height={400} fill={`url(#${weld ? "weld" : "hex"})`} transform="scale(1.8)" />
        {!weld && <path d="M -30 -20 q 40 -60 80 0 q -30 50 -80 0" fill="#F7FBFF" stroke={INK} strokeWidth={6} />}
      </Lens>
    );
  }
  if (n === "perch") {
    return (
      <Lens x={780} y={1745} r={130} delay={S.perch.s + 75} label="20 CM POR GALLINA">
        <rect x={-150} y={10} width={300} height={22} rx={11} fill="#8B5A2B" stroke={INK} strokeWidth={5} />
        <Hen x={-50} y={14} s={0.7} sleep seed={1} />
        <Hen x={60} y={14} s={0.7} sleep seed={2} c="#C8743C" />
        <path d="M -50 60 L 60 60" stroke="#FF3B3B" strokeWidth={6} />
        <text x={5} y={100} textAnchor="middle" fontFamily={TITLE} fontSize={40} fill="#FF3B3B">20 cm</text>
      </Lens>
    );
  }
  if (n === "dig") {
    return f > S.dig.s + 110 ? (
      <g>
        <line x1={RX - 30} y1={GY} x2={RX - 30} y2={GY + 90} stroke="#FFD23F" strokeWidth={8} />
        <rect x={RX - 160} y={GY + 20} width={124} height={54} rx={12} fill="#FFD23F" stroke={INK} strokeWidth={5} />
        <text x={RX - 98} y={GY + 60} textAnchor="middle" fontFamily={TITLE} fontSize={36} fill={INK}>30 CM</text>
      </g>
    ) : null;
  }
  return null;
};

/* =========================================================
   BLUEPRINT  ("lo que nadie ve")
   ========================================================= */
const Blueprint: React.FC = () => {
  const l = useCurrentFrame();
  const grid = [];
  for (let i = 0; i < 28; i++) grid.push(<line key={`v${i}`} x1={i * 40} y1={0} x2={i * 40} y2={1920} stroke="#5D8FE0" strokeWidth={1.5} opacity={0.5} />);
  for (let i = 0; i < 49; i++) grid.push(<line key={`h${i}`} x1={0} y1={i * 40} x2={1080} y2={i * 40} stroke="#5D8FE0" strokeWidth={1.5} opacity={0.5} />);
  const hours = Math.round(lerp(l, 20, 90, 0, 14));
  const draw = lerp(l, 0, 40, 1, 0);
  const W = "#EAF2FF";
  return (
    <AbsoluteFill style={{ background: "#1F4FB8", opacity: lerp(l, 0, 10) * (1 - lerp(l, 165, 180)) }}>
      <svg width={1080} height={1920}>
        {grid}
        <g stroke={W} strokeWidth={6} fill="none" strokeDasharray="1" strokeDashoffset={draw}>
          <path pathLength={1} d="M 260 1440 L 260 1200 L 540 1050 L 820 1200 L 820 1440 Z" />
          <rect pathLength={1} x={590} y={1220} width={150} height={120} />
          <line pathLength={1} x1={665} y1={1220} x2={665} y2={1340} />
          <line pathLength={1} x1={300} y1={1300} x2={500} y2={1300} />
        </g>
        {/* sun rays into window */}
        <g opacity={lerp(l, 30, 45)}>
          <circle cx={900} cy={720} r={60} fill="none" stroke="#FFD23F" strokeWidth={8} />
          {[0, 1, 2].map((i) => <line key={i} x1={870 + i * 10} y1={790} x2={700 - i * 25} y2={1240 + i * 25} stroke="#FFD23F" strokeWidth={6} strokeDasharray="20 14" strokeDashoffset={-l * 3} />)}
        </g>
        {/* clock 14 h */}
        <g transform="translate(300 690)" opacity={lerp(l, 20, 35)}>
          <circle r={110} fill="none" stroke={W} strokeWidth={8} />
          <line x1={0} y1={0} x2={0} y2={-80} stroke="#FFD23F" strokeWidth={10} strokeLinecap="round" transform={`rotate(${hours * 25.7})`} />
          <text x={0} y={200} textAnchor="middle" fontFamily={TITLE} fontSize={90} fill="#FFD23F">{hours} H</text>
          <text x={0} y={250} textAnchor="middle" fontFamily={BODY} fontWeight={900} fontSize={36} fill={W}>DE LUZ AL DÍA</text>
        </g>
        {/* eggs */}
        {Array.from({ length: 5 }).map((_, i) => (
          <ellipse key={i} cx={340 + i * 50} cy={1390} rx={20} ry={26} fill="none" stroke={W} strokeWidth={6} opacity={lerp(l, 60 + i * 8, 70 + i * 8)} />
        ))}
        <text x={540} y={1720} textAnchor="middle" fontFamily={TITLE} fontSize={70} fill="#FFD23F" opacity={lerp(l, 100, 115)}>MÁS LUZ = MÁS HUEVO</text>
      </svg>
    </AbsoluteFill>
  );
};

/* =========================================================
   PARTY (papel picado + confetti), RECAP labels, FINAL buttons
   ========================================================= */
const Party: React.FC = () => {
  const f = useCurrentFrame();
  const id = at(f).id;
  if (id !== "party" && id !== "cta") return null;
  const l = f - S.party.s;
  const flags = ["#FF3B3B", "#FFD23F", "#2ECC71", "#4FC3F7", "#B18CFF", "#FF8FB1"];
  return (
    <g>
      <path d="M -20 560 Q 540 640 1100 560" stroke={INK} strokeWidth={4} fill="none" />
      {Array.from({ length: 14 }).map((_, i) => {
        const x = i * 80 + 10;
        const y = 560 + Math.sin((i / 13) * Math.PI) * 60;
        return <path key={i} d={`M ${x} ${y} h 60 v 70 l -15 -12 l -15 12 l -15 -12 l -15 12 Z`} fill={flags[i % 6]} stroke={INK} strokeWidth={3} transform={`rotate(${Math.sin(f / 9 + i) * 6} ${x + 30} ${y})`} />;
      })}
      {l < 150 && Array.from({ length: 40 }).map((_, i) => {
        const y = ((i * 71 + l * (9 + (i % 4))) % 1300);
        return <rect key={`c${i}`} x={(i * 113) % 1080} y={y} width={16} height={26} fill={flags[i % 6]} transform={`rotate(${l * 8 + i * 30} ${(i * 113) % 1080} ${y})`} />;
      })}
    </g>
  );
};

const Recap: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (at(f).id !== "recap") return null;
  const l = f - S.recap.s;
  const items: [string, number, number, number, number][] = [
    ["VENTILAS", HX + 95, HY + 40, 175, 740],
    ["PERCHAS", HX + 300, HY + 160, 440, 780],
    ["NIDALES", HX + 75, HY + 200, 200, 1390],
    ["VIRUTA", HX + 200, GY - 20, 450, 1390],
    ["MALLA SOLDADA", RX + 160, RY + 80, 780, 860],
    ["MALLA ENTERRADA", RX + 160, GY + 60, 770, 1390],
  ];
  return (
    <g>
      {items.map(([t, x, y, lx, ly], i) => {
        const s = spring({ frame: l - i * 12, fps, config: { damping: 11 } });
        return (
          <g key={t} opacity={Math.min(1, s)}>
            <line x1={x} y1={y} x2={lx} y2={ly} stroke={INK} strokeWidth={5} strokeDasharray="10 8" />
            <circle cx={x} cy={y} r={10} fill="#FFD23F" stroke={INK} strokeWidth={4} />
            <g transform={`translate(${lx} ${ly}) scale(${s})`}>
              <rect x={-t.length * 12 - 22} y={-32} width={t.length * 24 + 44} height={60} rx={14} fill="#fff" stroke={INK} strokeWidth={5} />
              <text x={0} y={12} textAnchor="middle" fontFamily={TITLE} fontSize={36} fill={INK}>{t}</text>
            </g>
          </g>
        );
      })}
    </g>
  );
};

const FinalButtons: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (at(f).id !== "final") return null;
  const l = f - S.final.s;
  const b = (txt: string, y: number, c: string, d: number, fg: string) => {
    const s = spring({ frame: l - d, fps, config: { damping: 9 } });
    return (
      <div style={{ position: "absolute", top: y, left: 140, width: 800, transform: `scale(${s}) rotate(${d ? 2 : -2}deg)`, background: c, border: `8px solid ${INK}`, borderRadius: 26, boxShadow: `10px 10px 0 ${INK}`, padding: "18px 0", textAlign: "center", fontFamily: TITLE, fontSize: 76, color: fg }}>{txt}</div>
    );
  };
  return (
    <AbsoluteFill>
      {b("🐔  GALLINERO", 470, "#2ECC71", 10, "#fff")}
      {b("…O BUFFET DEL TLACUACHE", 640, "#FF3B3B", 35, "#fff")}
    </AbsoluteFill>
  );
};

/* =========================================================
   TITLE STICKER & CAPTIONS
   ========================================================= */
const Sticker: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sc = at(f);
  if (!sc.title || sc.id === "final") return null;
  const l = f - sc.s;
  const s = spring({ frame: l, fps, config: { damping: 8, stiffness: 160 } });
  const wob = Math.sin(l / 6) * 1.2;
  const out = 1 - lerp(l, sc.e - sc.s - 8, sc.e - sc.s);
  const dark = sc.color === "#FF3B3B" || sc.color === "#2ECC71";
  const top = sc.id === "blue" ? 230 : sc.id === "party" || sc.id === "recap" || sc.id === "cta" ? 210 : 230;
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity: out }}>
      <div style={{ position: "absolute", top, transform: `scale(${s}) rotate(${-3 + wob}deg)`, background: sc.color, border: `9px solid ${INK}`, borderRadius: 22, boxShadow: `12px 12px 0 ${INK}`, padding: "14px 40px", textAlign: "center", fontFamily: TITLE, fontSize: 92, lineHeight: 1.05, color: dark ? "#fff" : INK, whiteSpace: "pre-line" }}>
        {sc.title}
      </div>
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sc = at(f);
  const words = sc.cap.split(" ");
  const chunks: string[][] = [];
  for (let i = 0; i < words.length; i += 2) chunks.push(words.slice(i, i + 2));
  const len = (sc.e - sc.s) / chunks.length;
  const idx = Math.min(chunks.length - 1, Math.floor((f - sc.s) / len));
  const local = f - sc.s - idx * len;
  const pop = spring({ frame: local, fps, config: { damping: 10, stiffness: 220 } });
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 1490, display: "flex", gap: 22, transform: `scale(${0.6 + 0.4 * pop})` }}>
        {chunks[idx].map((w, i) => {
          const key = w.startsWith("*");
          const t = w.replace(/\*/g, "").toUpperCase();
          return key ? (
            <span key={i} style={{ background: idx % 2 ? "#FF3B3B" : "#FFD23F", color: idx % 2 ? "#fff" : INK, fontFamily: BODY, fontWeight: 900, fontSize: 84, padding: "0 18px", borderRadius: 12, border: `6px solid ${INK}`, boxShadow: `6px 6px 0 ${INK}`, transform: "rotate(-2deg)" }}>{t}</span>
          ) : (
            <span key={i} style={{ color: "#fff", fontFamily: BODY, fontWeight: 900, fontSize: 84, WebkitTextStroke: `14px ${INK}`, paintOrder: "stroke" }}>{t}</span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* =========================================================
   CAMERA + MAIN
   ========================================================= */
const camera = (f: number) => {
  const keys: [number, number, number, number][] = [
    // frame, scale, focusX, focusY
    [0, 1.12, 540, 1010],
    [S.stink.s, 1.12, 540, 1010], [S.stink.s + 25, 1.25, 400, 1080], [S.vents.e - 10, 1.25, 400, 1080],
    [S.hex.s + 10, 1.12, 560, 1010],
    [S.dig.s, 1.12, 560, 1010], [S.dig.s + 20, 1.2, 760, 1250], [S.dig.e - 10, 1.2, 760, 1250],
    [S.mud.s + 10, 1.3, 380, 1080], [S.nest.e - 10, 1.3, 380, 1080],
    [S.party.s, 1.12, 540, 1010], [TOTAL_FRAMES, 1.12, 540, 1010],
  ];
  let a = keys[0], b = keys[keys.length - 1];
  for (let i = 0; i < keys.length - 1; i++) if (f >= keys[i][0] && f <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
  const t = a[0] === b[0] ? 1 : interpolate(f, [a[0], b[0]], [0, 1], { ...clamp, easing: Easing.inOut(Easing.cubic) });
  const s = a[1] + (b[1] - a[1]) * t;
  const fx = a[2] + (b[2] - a[2]) * t;
  const fy = a[3] + (b[3] - a[3]) * t;
  return `translate(540 960) scale(${s}) translate(${-fx} ${-fy})`;
};

export const Gallinero: React.FC = () => {
  useFonts();
  const f = useCurrentFrame();
  const shake = at(f).id === "night" && f > S.night.s + 75 && f < S.night.s + 95 ? Math.sin(f * 3) * 8 : 0;
  return (
    <AbsoluteFill style={{ background: "#000", filter: "saturate(1.15)" }}>
      <AbsoluteFill style={{ transform: `translateX(${shake}px)` }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <g transform={camera(f)}>
            <Background />
            <Coop />
            <Stink />
            <AirFlow />
            <Actors />
            <Recap />
          </g>
          <Party />
          <Lenses />
        </svg>
      </AbsoluteFill>
      <Sequence from={S.blue.s} durationInFrames={S.blue.e - S.blue.s}>
        <Blueprint />
      </Sequence>
      <FinalButtons />
      <Sticker />
      <Captions />
    </AbsoluteFill>
  );
};
