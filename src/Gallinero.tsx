import React, { createContext, useContext, useEffect, useState } from "react";
import {
  AbsoluteFill,
  Audio,
  Easing,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  interpolateColors,
  spring,
  staticFile,
  useCurrentFrame as useRawFrame,
  useVideoConfig,
} from "remotion";

/* Tiempo elástico: cada escena puede durar más (para que quepa la voz) */
export type GallineroProps = { guion?: Record<string, string>; duraciones?: Record<string, number>; voz?: boolean };
type Ctx = { warp: (f: number) => number; cap: (id: string, def: string) => string };
const TiempoCtx = createContext<Ctx>({ warp: (f) => f, cap: (_id, d) => d });
const useCurrentFrame = () => useContext(TiempoCtx).warp(useRawFrame());

/* =========================================================
   ¿ESTO YA ES UN GALLINERO?  v2 — 1080x1920 · 30 fps · 80 s
   Todo se arma por partes, con acciones y cámara en movimiento
   ========================================================= */

export const TOTAL_FRAMES = 2400;
const TITLE = "Anton, Impact, sans-serif";
const BODY = "Montserrat, Arial, sans-serif";
const INK = "#1A1A22";
const SW = 7;

const useFonts = () => {
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const a = new FontFace("Anton", `url(${staticFile("fonts/Anton.ttf")})`);
    const m = new FontFace("Montserrat", `url(${staticFile("fonts/Montserrat.ttf")})`, { weight: "100 900" });
    Promise.all([a.load(), m.load()])
      .then((fs) => { fs.forEach((x) => (document as any).fonts.add(x)); continueRender(h); })
      .catch(() => continueRender(h));
  }, [h]);
};

const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
const EIO = Easing.inOut(Easing.cubic);
const lerp = (f: number, a: number, b: number, from = 0, to = 1, ease = EIO) => interpolate(f, [a, b], [from, to], { ...CL, easing: ease });
const kf = (f: number, keys: [number, number][], ease = EIO) => {
  if (f <= keys[0][0]) return keys[0][1];
  for (let i = 0; i < keys.length - 1; i++) {
    const [a, va] = keys[i];
    const [b, vb] = keys[i + 1];
    if (f <= b) return a === b ? vb : va + (vb - va) * interpolate(f, [a, b], [0, 1], { ...CL, easing: ease });
  }
  return keys[keys.length - 1][1];
};
const bounceIn = (l: number, start: number, dur = 10) => lerp(l, start, start + dur, 0, 1, Easing.out(Easing.back(2.2)));
const rnd = (i: number) => { const x = Math.sin(i * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

/* ---------------- TIMELINE ---------------- */
type Stk = { at: number; text: string; color: string; dur?: number };
type Sc = { id: string; s: number; e: number; cap: string; stickers: Stk[] };
const SC: Sc[] = [
  { id: "hook", s: 0, e: 150, cap: "tienes gallinas y les pones una *caja* encima ¿esto ya es un *gallinero*?", stickers: [{ at: 18, text: "¿ESTO YA ES\nUN GALLINERO?", color: "#FFD23F" }] },
  { id: "night", s: 150, e: 300, cap: "pero en la noche llega el *tlacuache* y adiós *gallinas*", stickers: [{ at: 88, text: "¡LLEGÓ EL\nTLACUACHE!", color: "#FF3B3B" }] },
  { id: "box", s: 300, e: 420, cap: "entonces armas una *casita* de madera bien *cerrada*", stickers: [{ at: 8, text: "CASITA\nCERRADA", color: "#FFFFFF" }] },
  { id: "stink", s: 420, e: 570, cap: "pero la caca suelta *amoniaco* y sin aire se *enferman*", stickers: [{ at: 15, text: "¡HUELE A\nAMONIACO!", color: "#9BE15D" }] },
  { id: "vents", s: 570, e: 690, cap: "le cortas *ventilas* arriba para que salga el aire *malo*", stickers: [{ at: 6, text: "VENTILAS\nARRIBA", color: "#4FC3F7" }] },
  { id: "hex", s: 690, e: 870, cap: "les haces un patio con *malla* de gallinero pero esa malla es para que no *salgan* no para que no entren", stickers: [{ at: 8, text: "UN PATIO\nCON MALLA", color: "#FFFFFF", dur: 95 }, { at: 120, text: "¡ESA MALLA\nNO PROTEGE!", color: "#FF3B3B" }] },
  { id: "weld", s: 870, e: 990, cap: "rebobina usas malla de alambre *soldado* mucho más *gruesa*", stickers: [{ at: 26, text: "MALLA\nSOLDADA", color: "#FFD23F" }] },
  { id: "dig", s: 990, e: 1170, cap: "pero escarba por *abajo* entonces entierras la malla unos *30* centímetros", stickers: [{ at: 28, text: "¡ENTRA\nPOR ABAJO!", color: "#FF8A1F", dur: 75 }, { at: 112, text: "MALLA ENTERRADA\n30 CM", color: "#FFD23F" }] },
  { id: "mud", s: 1170, e: 1320, cap: "cuando llueve el piso se vuelve *lodo* le echas *viruta* o paja", stickers: [{ at: 12, text: "CON LLUVIA:\n¡LODO!", color: "#4FC3F7", dur: 62 }, { at: 80, text: "CAMA DE\nVIRUTA", color: "#FFFFFF" }] },
  { id: "perch", s: 1320, e: 1470, cap: "las gallinas duermen en *alto* ponles palos de *20* centímetros por gallina", stickers: [{ at: 6, text: "¡DUERMEN\nEN ALTO!", color: "#9BE15D" }] },
  { id: "nest", s: 1470, e: 1620, cap: "si no ponen *huevos* por todos lados un *nidal* oscuro por cada cuatro", stickers: [{ at: 6, text: "¡HUEVOS POR\nTODOS LADOS!", color: "#FF3B3B", dur: 44 }, { at: 52, text: "1 NIDAL POR\nCADA 4 GALLINAS", color: "#FFD23F" }] },
  { id: "blue", s: 1620, e: 1800, cap: "lo que nadie ve con menos de *14* horas de luz ponen *menos* huevo", stickers: [{ at: 4, text: "LO QUE\nNADIE VE", color: "#FFD23F" }] },
  { id: "party", s: 1800, e: 1950, cap: "*felicidades* ya tienes un *gallinero*", stickers: [{ at: 6, text: "¡FELICIDADES!", color: "#2ECC71" }] },
  { id: "recap", s: 1950, e: 2130, cap: "ventilas malla *soldada* y enterrada perchas *nidales* y viruta", stickers: [{ at: 4, text: "TU GALLINERO", color: "#FFFFFF" }] },
  { id: "final", s: 2130, e: 2280, cap: "¿esto es un *gallinero* o un *buffet* para el tlacuache?", stickers: [] },
  { id: "cta", s: 2280, e: 2400, cap: "dime en los *comentarios* cuántas *tienes*", stickers: [{ at: 4, text: "¿TÚ TIENES\nGALLINAS?", color: "#FFD23F" }] },
];
const S = Object.fromEntries(SC.map((x) => [x.id, x])) as Record<string, Sc>;
const at = (f: number) => SC.find((x) => f >= x.s && f < x.e) || SC[SC.length - 1];
export const plan = (dur?: Record<string, number>) => {
  let o = 0;
  return SC.map((sc) => {
    const d = Math.max(sc.e - sc.s, Math.round(Number(dur?.[sc.id]) || 0));
    const r = { id: sc.id, o, d, s: sc.s, e: sc.e };
    o += d;
    return r;
  });
};
export const totalFrames = (dur?: Record<string, number>) => {
  const p = plan(dur);
  return p[p.length - 1].o + p[p.length - 1].d;
};

/* ---------------- WORLD ---------------- */
const P = { wood: "#D9954E", woodDark: "#A8652B", roof: "#E0533A", dirt: "#9A5B2E", dirtDark: "#7A4320", dirtTop: "#5E3417" };
const GY = 1250;
const HX = 170, HW = 380, HY = 880;
const RX = HX + HW, RW = 330, RY = 980;

const nightAmount = (f: number) => Math.max(
  lerp(f, S.night.s - 8, S.night.s + 14) * (1 - lerp(f, S.night.e - 14, S.night.e)),
  lerp(f, S.dig.s, S.dig.s + 12) * (1 - lerp(f, S.dig.s + 92, S.dig.s + 106)),
  0.55 * lerp(f, S.perch.s, S.perch.s + 10) * (1 - lerp(f, S.perch.e - 25, S.perch.e - 10)),
);
const rainAmount = (f: number) => lerp(f, S.mud.s, S.mud.s + 14) * (1 - lerp(f, S.mud.s + 118, S.mud.s + 136));

/* =========================================================
   BACKGROUND
   ========================================================= */
const Background: React.FC = () => {
  const f = useCurrentFrame();
  const n = nightAmount(f);
  const r = rainAmount(f);
  const dark = Math.max(n, r * 0.55);
  const top = interpolateColors(dark, [0, 1], ["#45B4FF", "#13204F"]);
  const low = interpolateColors(dark, [0, 1], ["#BDE8FF", "#2D3F86"]);
  const houses = [
    { x: -470, w: 220, h: 300, c: "#7FD3F7" }, { x: -250, w: 230, h: 350, c: "#FFD23F" }, { x: -20, w: 210, h: 330, c: "#FF8FB1" },
    { x: 190, w: 180, h: 260, c: "#FFD23F" }, { x: 370, w: 230, h: 360, c: "#7FD3F7" }, { x: 600, w: 190, h: 280, c: "#B18CFF" },
    { x: 790, w: 310, h: 340, c: "#FF9F43" }, { x: 1100, w: 220, h: 300, c: "#FF8FB1" }, { x: 1320, w: 240, h: 350, c: "#9BE15D" },
  ];
  const cloudX = kf(f, [[S.mud.s, -700], [S.mud.s + 16, 0], [S.mud.s + 118, 0], [S.mud.s + 140, 1400]]);
  return (
    <g>
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={top} /><stop offset="1" stopColor={low} /></linearGradient>
      </defs>
      <rect x={-700} y={-400} width={2480} height={1700} fill="url(#sky)" />
      <g opacity={1 - n} transform={`translate(140 ${170 + n * 300}) rotate(${f * 0.8})`}>
        {Array.from({ length: 10 }).map((_, i) => (
          <rect key={i} x={-8} y={-98} width={16} height={30} rx={6} fill="#FFC107" stroke={INK} strokeWidth={4} transform={`rotate(${i * 36})`} />
        ))}
        <circle r={60} fill="#FFD23F" stroke={INK} strokeWidth={SW} />
      </g>
      <g opacity={n}>
        <circle cx={880} cy={190} r={52} fill="#FFF3C4" stroke={INK} strokeWidth={5} />
        <circle cx={860} cy={175} r={9} fill="#EADFA8" />
        {Array.from({ length: 30 }).map((_, i) => (
          <circle key={i} cx={(i * 173) % 1300 - 100} cy={30 + ((i * 97) % 560)} r={i % 3 ? 3 : 5} fill="#fff" opacity={0.4 + 0.6 * Math.abs(Math.sin(f / 7 + i))} />
        ))}
      </g>
      {[0, 1, 2].map((i) => {
        const x = ((i * 520 + f * 0.9) % 1700) - 400;
        return (
          <g key={i} transform={`translate(${x} ${90 + i * 120})`} opacity={1 - dark * 0.7}>
            <path d="M0 40 Q 10 0 60 10 Q 90 -25 140 5 Q 190 0 190 40 Z" fill="#fff" stroke={INK} strokeWidth={5} />
          </g>
        );
      })}
      {/* rain cloud */}
      {r > 0.01 && (
        <g transform={`translate(${cloudX} 0)`}>
          {[-300, 0, 300].map((dx, i) => (
            <path key={i} d={`M ${dx - 60} 330 Q ${dx - 60} 230 ${dx + 50} 240 Q ${dx + 100} 160 ${dx + 200} 220 Q ${dx + 300} 210 ${dx + 300} 330 Z`} fill="#5B6478" stroke={INK} strokeWidth={6} />
          ))}
        </g>
      )}
      {houses.map((h, i) => (
        <g key={i} transform={`translate(${h.x} ${1060 - h.h})`}>
          <rect width={h.w} height={h.h} fill={interpolateColors(dark, [0, 1], [h.c, "#4A4A7A"])} stroke={INK} strokeWidth={SW} />
          <rect x={h.w / 2 - 34} y={-60} width={68} height={62} rx={14} fill="#2B2B33" stroke={INK} strokeWidth={5} />
          {[0, 1].map((j) => (
            <rect key={j} x={24 + j * (h.w - 110)} y={50} width={62} height={62} rx={6} fill={n > 0.5 ? "#FFE08A" : "#BFE9FF"} stroke={INK} strokeWidth={5} />
          ))}
        </g>
      ))}
      {Array.from({ length: 40 }).map((_, i) => (
        <rect key={i} x={i * 58 - 600} y={1000} width={50} height={210} rx={6} fill={interpolateColors(dark, [0, 1], ["#C98B4E", "#5E4A55"])} stroke={INK} strokeWidth={5} />
      ))}
      <rect x={-700} y={1040} width={2480} height={20} fill={interpolateColors(dark, [0, 1], ["#A86C35", "#4A3A45"])} stroke={INK} strokeWidth={4} />
      {/* tree */}
      <g transform="translate(1010 1000)">
        <rect x={-18} y={-40} width={36} height={220} fill="#8B5A2B" stroke={INK} strokeWidth={6} />
        {[[-60, -90, 80], [40, -120, 90], [0, -190, 90], [80, -40, 70], [-90, -20, 60]].map(([x, y, rr], i) => (
          <circle key={i} cx={x} cy={y} r={rr} fill={interpolateColors(dark, [0, 1], ["#3DBE4A", "#25553A"])} stroke={INK} strokeWidth={6} />
        ))}
      </g>
      <rect x={-700} y={1180} width={2480} height={80} fill={interpolateColors(dark, [0, 1], ["#5CCB3E", "#2F5A40"])} stroke={INK} strokeWidth={SW} />
      <rect x={-700} y={1250} width={2480} height={70} fill={P.dirtTop} />
      <rect x={-700} y={1320} width={2480} height={900} fill={P.dirt} />
      <path d="M-700 1320 Q -200 1305 0 1320 Q 270 1305 540 1322 T 1080 1318 T 1780 1320" stroke={INK} strokeWidth={5} fill="none" />
      {Array.from({ length: 70 }).map((_, i) => (
        <ellipse key={i} cx={((i * 211) % 1800) - 360} cy={1350 + ((i * 131) % 760)} rx={10 + (i % 4) * 4} ry={7 + (i % 3) * 3} fill={P.dirtDark} />
      ))}
      {Array.from({ length: 16 }).map((_, i) => (
        <path key={`root${i}`} d={`M ${i * 90 - 300} 1262 q ${10 - (i % 3) * 10} 30 ${(i % 2 ? 1 : -1) * 14} 52`} stroke="#3A2010" strokeWidth={3} fill="none" />
      ))}
      <path d={`M ${120 + Math.sin(f / 10) * 8} 1400 q 20 -14 40 0 q 20 14 40 0`} stroke="#FF8FA3" strokeWidth={12} strokeLinecap="round" fill="none" />
      {r > 0.01 && Array.from({ length: 80 }).map((_, i) => {
        const y = ((i * 97 + f * 30) % 1500) - 150;
        const x = (i * 53) % 1500 - 200;
        return <line key={i} x1={x} y1={y} x2={x - 10} y2={y + 36} stroke="#CDEBFF" strokeWidth={5} opacity={0.85 * r} />;
      })}
    </g>
  );
};

/* =========================================================
   CHARACTERS
   ========================================================= */
type HenMode = "peck" | "walk" | "sleep" | "panic" | "sick" | "sit" | "jump";
const Hen: React.FC<{ x: number; y: number; s?: number; c?: string; flip?: boolean; seed?: number; mode?: HenMode }> = ({ x, y, s = 1, c = "#FFFFFF", flip, seed = 0, mode = "peck" }) => {
  const f = useCurrentFrame() + seed * 13;
  const peck = mode === "peck" ? Math.max(0, Math.sin(f / 6)) ** 6 * 30 : mode === "sick" ? 18 + Math.sin(f / 8) * 6 : 0;
  const bob = mode === "sleep" ? Math.sin(f / 14) * 2 : mode === "panic" ? -Math.abs(Math.sin(f / 3)) * 30 : mode === "walk" ? -Math.abs(Math.sin(f / 3)) * 6 : Math.sin(f / 5) * 2;
  const wing = mode === "panic" || mode === "jump" ? Math.sin(f / 1.6) * 40 - 30 : mode === "sick" ? 25 : 0;
  const leg = mode === "walk" || mode === "panic" ? Math.sin(f / 2.5) * 22 : 0;
  const sway = mode === "sick" ? Math.sin(f / 9) * 8 : mode === "sleep" ? Math.sin(f / 20) * 2 : 0;
  const body = mode === "sick" ? interpolateColors(0.35, [0, 1], [c, "#8BC34A"]) : c;
  return (
    <g transform={`translate(${x} ${y + bob}) scale(${flip ? -s : s} ${s}) rotate(${sway})`}>
      {mode !== "sleep" && mode !== "sit" && (
        <>
          <line x1={-8} y1={-6} x2={-8 + Math.sin((leg * Math.PI) / 180) * 18} y2={14} stroke="#F39C12" strokeWidth={6} strokeLinecap="round" />
          <line x1={10} y1={-6} x2={10 - Math.sin((leg * Math.PI) / 180) * 18} y2={14} stroke="#F39C12" strokeWidth={6} strokeLinecap="round" />
        </>
      )}
      <path d="M -46 -38 Q -64 -72 -40 -78 Q -30 -60 -24 -54 Z" fill={body} stroke={INK} strokeWidth={5} />
      <ellipse cx={0} cy={-34} rx={44} ry={32} fill={body} stroke={INK} strokeWidth={5} />
      <g transform={`rotate(${wing} -14 -40)`}>
        <path d="M -24 -44 Q 2 -58 20 -36 Q 0 -18 -24 -30 Z" fill={body} stroke={INK} strokeWidth={4} />
      </g>
      <g transform={`rotate(${peck} 30 -50)`}>
        <circle cx={34} cy={-66} r={20} fill={body} stroke={INK} strokeWidth={5} />
        <path d="M 22 -86 q 6 -14 12 -2 q 6 -14 12 0 q 4 10 -6 8 Z" fill="#FF3B3B" stroke={INK} strokeWidth={4} />
        <path d="M 52 -68 L 66 -62 L 52 -56 Z" fill="#FFA726" stroke={INK} strokeWidth={4} />
        <path d="M 46 -54 q 4 12 -4 14 q -6 -6 0 -14" fill="#FF3B3B" stroke={INK} strokeWidth={3} />
        {mode === "sleep" ? <path d="M 34 -70 q 6 4 12 0" stroke={INK} strokeWidth={4} fill="none" />
          : mode === "sick" ? <path d="M 36 -74 l 8 8 M 44 -74 l -8 8" stroke={INK} strokeWidth={3} />
          : mode === "panic" ? <circle cx={40} cy={-70} r={6} fill="#fff" stroke={INK} strokeWidth={3} />
          : <circle cx={40} cy={-70} r={4} fill={INK} />}
      </g>
      {mode === "panic" && <text x={20} y={-110} fontFamily={TITLE} fontSize={40} fill="#FF3B3B" stroke={INK} strokeWidth={2}>!</text>}
      {mode === "sleep" && <text x={50} y={-100 - ((f % 40) / 40) * 20} fontFamily={TITLE} fontSize={26} fill="#fff" stroke={INK} strokeWidth={1.5} opacity={1 - (f % 40) / 40}>z</text>}
    </g>
  );
};

type TlMode = "walk" | "tiptoe" | "dig" | "rip" | "bonk" | "sad";
const Tlacuache: React.FC<{ x: number; y: number; s?: number; flip?: boolean; mode?: TlMode }> = ({ x, y, s = 1, flip, mode = "walk" }) => {
  const f = useCurrentFrame();
  const sp = mode === "dig" ? 2 : mode === "tiptoe" ? 5 : 3;
  const step = Math.sin(f / sp) * (mode === "dig" ? 30 : 14);
  const lift = mode === "tiptoe" ? -Math.abs(Math.sin(f / 5)) * 10 : 0;
  const armUp = mode === "rip" ? -70 + Math.sin(f / 2) * 25 : mode === "dig" ? step : 0;
  return (
    <g transform={`translate(${x} ${y + lift}) scale(${flip ? -s : s} ${s})`}>
      <path d={`M -80 -40 Q -150 -50 -175 ${-85 + Math.sin(f / 6) * 10}`} stroke={INK} strokeWidth={18} fill="none" strokeLinecap="round" />
      <path d={`M -80 -40 Q -150 -50 -175 ${-85 + Math.sin(f / 6) * 10}`} stroke="#F4A6B8" strokeWidth={10} fill="none" strokeLinecap="round" />
      <rect x={-62} y={-20} width={18} height={26} rx={7} fill="#F4A6B8" stroke={INK} strokeWidth={4} transform={`rotate(${step} -53 -20)`} />
      <rect x={-36} y={-20} width={18} height={26} rx={7} fill="#F4A6B8" stroke={INK} strokeWidth={4} transform={`rotate(${-step} -27 -20)`} />
      <ellipse cx={-10} cy={-48} rx={80} ry={44} fill={mode === "sad" ? "#8A8A9A" : "#9A9AAA"} stroke={INK} strokeWidth={5} />
      <path d="M -60 -70 q 20 -20 40 -4 M -20 -84 q 20 -14 40 2" stroke="#B9B9C8" strokeWidth={6} fill="none" />
      <g transform={`rotate(${armUp} 40 -30)`}>
        <rect x={30} y={-30} width={18} height={40} rx={8} fill="#F4A6B8" stroke={INK} strokeWidth={4} />
      </g>
      <rect x={10} y={-20} width={18} height={26} rx={7} fill="#F4A6B8" stroke={INK} strokeWidth={4} transform={`rotate(${-step} 19 -20)`} />
      <circle cx={62} cy={-66} r={22} fill={INK} />
      <path d="M 50 -86 Q 120 -80 132 -58 Q 102 -36 54 -40 Z" fill="#FFFFFF" stroke={INK} strokeWidth={5} />
      <circle cx={134} cy={-58} r={9} fill="#FF7A9A" stroke={INK} strokeWidth={3} />
      {mode === "bonk" ? <path d="M 82 -74 l 10 10 M 92 -74 l -10 10" stroke={INK} strokeWidth={4} /> : <circle cx={88} cy={-68} r={6} fill={INK} />}
      {mode !== "sad" && <path d="M 112 -48 l 4 8 l 4 -8" fill="#fff" stroke={INK} strokeWidth={2} />}
      {mode === "bonk" && [0, 1, 2].map((i) => {
        const a = f / 4 + (i * Math.PI * 2) / 3;
        return <path key={i} transform={`translate(${60 + Math.cos(a) * 50} ${-120 + Math.sin(a) * 14})`} d="M0 -12 L4 -4 L12 -4 L6 2 L8 10 L0 5 L-8 10 L-6 2 L-12 -4 L-4 -4 Z" fill="#FFD23F" stroke={INK} strokeWidth={2} />;
      })}
    </g>
  );
};

type BetoPose = "idle" | "walk" | "carry" | "hammer" | "saw" | "shovel" | "pour" | "nose" | "wipe" | "scared" | "happy" | "point" | "weld" | "unroll";
const Beto: React.FC<{ x: number; y: number; s?: number; flip?: boolean; pose?: BetoPose; hatOff?: number; carryItem?: "crate" | "plank" | "pole" | "none" }> = ({ x, y, s = 1, flip, pose = "idle", hatOff = 0, carryItem = "none" }) => {
  const f = useCurrentFrame();
  const walk = pose === "walk" || pose === "carry" || pose === "unroll";
  const legA = walk ? Math.sin(f / 3) * 24 : pose === "scared" ? Math.sin(f * 1.3) * 6 : pose === "happy" ? Math.sin(f / 4) * 14 : 0;
  const bodyY = walk ? -Math.abs(Math.sin(f / 3)) * 6 : pose === "happy" ? -Math.abs(Math.sin(f / 5)) * 26 : pose === "shovel" ? Math.abs(Math.sin(f / 5)) * 10 : 0;
  let armR = walk ? Math.sin(f / 3) * 22 : 8;
  let armL = walk ? -Math.sin(f / 3) * 22 : -8;
  if (pose === "hammer") armR = -95 + Math.abs(Math.sin(f / 3.2)) * 105;
  if (pose === "saw") armR = -95 + Math.sin(f / 1.8) * 18;
  if (pose === "weld") armR = -80 + Math.sin(f / 4) * 6;
  if (pose === "shovel") { armR = -30 + Math.sin(f / 5) * 30; armL = 30 + Math.sin(f / 5) * 30; }
  if (pose === "pour") { armR = -120; armL = 120; }
  if (pose === "carry") { armR = -165; armL = 165; }
  if (pose === "nose") { armL = 150; armR = 10; }
  if (pose === "wipe") { armR = -150 + Math.sin(f / 3) * 12; }
  if (pose === "scared") { armR = -165 + Math.sin(f) * 10; armL = 165 - Math.sin(f) * 10; }
  if (pose === "happy") { armR = -150 + Math.sin(f / 4) * 25; armL = 150 - Math.sin(f / 4) * 25; }
  if (pose === "point") armR = -95;
  if (pose === "unroll") { armR = -70; armL = 70; }
  const face = pose === "nose" ? interpolateColors(0.45, [0, 1], ["#D9956A", "#8BC34A"]) : "#D9956A";
  const hatY = -hatOff * 260;
  const hatR = hatOff * 200;
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <g transform={`translate(0 ${bodyY})`}>
        <g transform={`rotate(${legA} -20 -110)`}>
          <rect x={-34} y={-110} width={28} height={110} rx={10} fill="#2C5BA8" stroke={INK} strokeWidth={5} />
          <ellipse cx={-22} cy={2} rx={26} ry={12} fill="#5A3A22" stroke={INK} strokeWidth={4} />
        </g>
        <g transform={`rotate(${-legA} 20 -110)`}>
          <rect x={6} y={-110} width={28} height={110} rx={10} fill="#2C5BA8" stroke={INK} strokeWidth={5} />
          <ellipse cx={22} cy={2} rx={26} ry={12} fill="#5A3A22" stroke={INK} strokeWidth={4} />
        </g>
        <g transform={`rotate(${armL} -52 -210)`}>
          <rect x={-66} y={-214} width={26} height={96} rx={12} fill="#E84A3C" stroke={INK} strokeWidth={5} />
          <circle cx={-53} cy={-114} r={15} fill="#D9956A" stroke={INK} strokeWidth={4} />
        </g>
        <rect x={-56} y={-230} width={112} height={140} rx={30} fill="#E84A3C" stroke={INK} strokeWidth={5} />
        {[-36, -12, 12, 36].map((xx) => <line key={xx} x1={xx} y1={-226} x2={xx} y2={-94} stroke="#B8322A" strokeWidth={6} />)}
        <rect x={-40} y={-180} width={80} height={90} rx={12} fill="#3A6FC4" stroke={INK} strokeWidth={5} />
        <rect x={-14} y={-160} width={28} height={20} rx={4} fill="#2C5BA8" stroke={INK} strokeWidth={3} />
        {/* head */}
        <circle cx={0} cy={-276} r={52} fill={face} stroke={INK} strokeWidth={5} />
        {pose === "scared" ? (
          <><circle cx={-18} cy={-286} r={11} fill="#fff" stroke={INK} strokeWidth={4} /><circle cx={18} cy={-286} r={11} fill="#fff" stroke={INK} strokeWidth={4} /><circle cx={-18} cy={-286} r={4} fill={INK} /><circle cx={18} cy={-286} r={4} fill={INK} /></>
        ) : pose === "nose" ? (
          <><path d="M -26 -288 l 14 6 M 26 -288 l -14 6" stroke={INK} strokeWidth={5} /></>
        ) : (
          <><circle cx={-18} cy={-284} r={7} fill={INK} /><circle cx={18} cy={-284} r={7} fill={INK} /></>
        )}
        <ellipse cx={0} cy={-268} rx={9} ry={7} fill="#C47A50" stroke={INK} strokeWidth={3} />
        <path d="M -30 -258 Q -16 -268 0 -258 Q 16 -268 30 -258 Q 16 -246 0 -252 Q -16 -246 -30 -258 Z" fill="#3B2314" stroke={INK} strokeWidth={3} />
        {pose === "happy" || pose === "point" ? <path d="M -16 -244 Q 0 -228 16 -244" stroke={INK} strokeWidth={5} fill="#B03A2E" />
          : pose === "scared" ? <ellipse cx={0} cy={-236} rx={11} ry={15} fill="#B03A2E" stroke={INK} strokeWidth={4} /> : null}
        {(pose === "wipe" || pose === "shovel" || pose === "hammer") && <path d={`M 40 -300 q 8 ${12 + (f % 20)} 0 ${20 + (f % 20)}`} fill="#7FD3F7" stroke={INK} strokeWidth={2} opacity={1 - (f % 20) / 20} />}
        {/* hat */}
        <g transform={`translate(${hatOff * 90} ${hatY}) rotate(${hatR} 0 -312)`}>
          <ellipse cx={0} cy={-312} rx={100} ry={22} fill="#F2CF6B" stroke={INK} strokeWidth={5} />
          <path d="M -50 -314 Q -46 -372 0 -374 Q 46 -372 50 -314 Z" fill="#F2CF6B" stroke={INK} strokeWidth={5} />
          <rect x={-48} y={-334} width={96} height={14} fill="#B8322A" />
        </g>
        {/* carried item */}
        {pose === "carry" && carryItem === "crate" && (
          <g transform="translate(0 -420)">
            {[0, 1, 2].map((i) => <rect key={i} x={-110} y={-80 + i * 34} width={220} height={24} fill={P.wood} stroke={INK} strokeWidth={5} />)}
            <rect x={-110} y={-86} width={18} height={110} fill={P.woodDark} stroke={INK} strokeWidth={5} />
            <rect x={92} y={-86} width={18} height={110} fill={P.woodDark} stroke={INK} strokeWidth={5} />
          </g>
        )}
        {pose === "carry" && carryItem === "plank" && <rect x={-170} y={-392} width={340} height={30} rx={6} fill={P.wood} stroke={INK} strokeWidth={5} />}
        {pose === "carry" && carryItem === "pole" && <rect x={-190} y={-388} width={380} height={20} rx={10} fill="#8B5A2B" stroke={INK} strokeWidth={5} />}
        {pose === "pour" && (
          <g transform="translate(110 -330) rotate(-60)">
            <path d="M -50 -70 L 50 -70 L 60 60 L -60 60 Z" fill="#E8D7A9" stroke={INK} strokeWidth={5} />
            <text x={0} y={10} textAnchor="middle" fontFamily={TITLE} fontSize={26} fill={INK} transform={`${flip ? "scale(-1 1) " : ""}rotate(60)`}>VIRUTA</text>
          </g>
        )}
        {pose === "unroll" && null}
        {/* right arm on top */}
        <g transform={`rotate(${armR} 52 -210)`}>
          <rect x={40} y={-214} width={26} height={96} rx={12} fill="#E84A3C" stroke={INK} strokeWidth={5} />
          <circle cx={53} cy={-114} r={15} fill="#D9956A" stroke={INK} strokeWidth={4} />
          {pose === "hammer" && <g><rect x={48} y={-160} width={10} height={70} fill="#8B5A2B" stroke={INK} strokeWidth={3} /><rect x={34} y={-172} width={40} height={22} rx={4} fill="#888" stroke={INK} strokeWidth={4} /></g>}
          {pose === "saw" && <g><path d="M 53 -110 L 53 -40 L 75 -40 L 75 -110 Z" fill="#C8D0D8" stroke={INK} strokeWidth={4} /><rect x={44} y={-130} width={40} height={24} rx={6} fill="#C0392B" stroke={INK} strokeWidth={4} /></g>}
          {pose === "weld" && <g><rect x={44} y={-110} width={20} height={60} rx={6} fill="#555" stroke={INK} strokeWidth={4} /><circle cx={54} cy={-44} r={10} fill="#FFF59D" opacity={0.6 + 0.4 * Math.sin(f)} /></g>}
          {pose === "shovel" && <g><rect x={48} y={-120} width={10} height={170} fill="#8B5A2B" stroke={INK} strokeWidth={3} /><path d="M 30 50 L 76 50 L 70 100 L 53 112 L 36 100 Z" fill="#9AA6B2" stroke={INK} strokeWidth={4} /></g>}
        </g>
        {pose === "weld" && <rect x={-50} y={-300} width={100} height={50} rx={10} fill="#333" stroke={INK} strokeWidth={4} opacity={0.9} />}
      </g>
    </g>
  );
};

/* =========================================================
   EFFECTS
   ========================================================= */
const Dust: React.FC<{ x: number; y: number; t: number; s?: number; c?: string }> = ({ x, y, t, s = 1, c = "#E8D8C0" }) => {
  if (t <= 0 || t >= 1) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} opacity={1 - t}>
      {[-1, 0, 1, -0.5, 0.5].map((k, i) => (
        <circle key={i} cx={k * 70 * (0.4 + t)} cy={-20 - t * 30 - (i % 2) * 20} r={26 + t * 40} fill={c} stroke={INK} strokeWidth={4} />
      ))}
    </g>
  );
};
const Particles: React.FC<{ x: number; y: number; l: number; n?: number; c?: string; spread?: number; up?: number; seed?: number; len?: number }> = ({ x, y, l, n = 14, c = "#7A4320", spread = 140, up = 160, seed = 1, len = 30 }) => {
  if (l < 0) return null;
  return (
    <g>
      {Array.from({ length: n }).map((_, i) => {
        const life = (l + i * (len / n)) % len;
        const t = life / len;
        const vx = (rnd(i + seed) - 0.5) * spread;
        const vy = -up * (0.5 + rnd(i * 3 + seed));
        const px = x + vx * t;
        const py = y + vy * t + 500 * t * t;
        return <rect key={i} x={px} y={py} width={12} height={12} rx={3} fill={c} stroke={INK} strokeWidth={2} transform={`rotate(${t * 360} ${px} ${py})`} opacity={1 - t} />;
      })}
    </g>
  );
};
const Sparks: React.FC<{ x: number; y: number; l: number }> = ({ x, y, l }) => (
  <g>
    {Array.from({ length: 10 }).map((_, i) => {
      const t = ((l + i * 3) % 12) / 12;
      const a = rnd(i) * Math.PI * 2;
      return <line key={i} x1={x + Math.cos(a) * 10 * t} y1={y + Math.sin(a) * 10 * t} x2={x + Math.cos(a) * 60 * t} y2={y + Math.sin(a) * 60 * t} stroke="#FFE082" strokeWidth={5} strokeLinecap="round" opacity={1 - t} />;
    })}
    <circle cx={x} cy={y} r={14} fill="#FFF9C4" opacity={0.9} />
  </g>
);
const Feathers: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  if (t <= 0 || t >= 1) return null;
  return (
    <g>
      {Array.from({ length: 12 }).map((_, i) => {
        const a = rnd(i * 7) * Math.PI * 2;
        const d = 60 + rnd(i) * 160;
        const px = x + Math.cos(a) * d * Math.min(1, t * 2.5);
        const py = y + Math.sin(a) * d * Math.min(1, t * 2.5) * 0.6 + t * t * 180;
        return <path key={i} transform={`translate(${px} ${py}) rotate(${t * 400 + i * 30})`} d="M -18 0 Q 0 -12 18 0 Q 0 12 -18 0 Z" fill={i % 3 ? "#fff" : "#C8743C"} stroke={INK} strokeWidth={3} opacity={1 - t * 0.6} />;
      })}
    </g>
  );
};
const FightCloud: React.FC<{ x: number; y: number; t: number }> = ({ x, y, t }) => {
  const f = useCurrentFrame();
  if (t <= 0 || t >= 1) return null;
  const s = Math.min(1, t * 6) * (1 - Math.max(0, t - 0.85) * 6);
  return (
    <g transform={`translate(${x + Math.sin(f) * 8} ${y + Math.cos(f * 1.3) * 6}) scale(${s})`}>
      {Array.from({ length: 9 }).map((_, i) => {
        const a = (i / 9) * Math.PI * 2 + f / 5;
        return <circle key={i} cx={Math.cos(a) * 90} cy={Math.sin(a) * 60} r={60} fill="#F2EEE6" stroke={INK} strokeWidth={6} />;
      })}
      <ellipse rx={120} ry={80} fill="#F2EEE6" />
      <rect x={-30 + Math.sin(f) * 20} y={-100} width={20} height={50} rx={8} fill="#F4A6B8" stroke={INK} strokeWidth={4} transform={`rotate(${f * 30})`} />
      <path transform={`translate(${Math.cos(f) * 60} -20)`} d="M0 -16 L5 -5 L16 -5 L8 3 L11 14 L0 7 L-11 14 L-8 3 L-16 -5 L-5 -5 Z" fill="#FFD23F" stroke={INK} strokeWidth={3} />
      <circle cx={40} cy={20} r={16} fill="#fff" stroke={INK} strokeWidth={4} />
      <path d="M 70 -40 q 10 -16 20 -2 q 10 -14 20 0" fill="#FF3B3B" stroke={INK} strokeWidth={3} />
    </g>
  );
};
const Bubble: React.FC<{ x: number; y: number; text: string; l: number; c?: string }> = ({ x, y, text, l, c = "#fff" }) => {
  if (l < 0) return null;
  const s = bounceIn(l, 0, 8);
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-4)`}>
      <rect x={-text.length * 12 - 22} y={-36} width={text.length * 24 + 44} height={64} rx={20} fill={c} stroke={INK} strokeWidth={5} />
      <text x={0} y={12} textAnchor="middle" fontFamily={TITLE} fontSize={36} fill={INK}>{text}</text>
    </g>
  );
};

/* =========================================================
   COOP — built piece by piece
   ========================================================= */
const meshLinesWeld = (x: number, y: number, w: number, h: number, pv: number, ph: number, color = "#3E4A56", sw = 7) => {
  const els: React.ReactNode[] = [];
  const nv = Math.floor(w / 40);
  const nh = Math.floor(h / 40);
  for (let i = 0; i <= nv; i++) {
    const vis = pv * (nv + 1) - i;
    if (vis <= 0) continue;
    els.push(<line key={`v${i}`} x1={x + i * 40} y1={y} x2={x + i * 40} y2={y + h * Math.min(1, vis)} stroke={color} strokeWidth={sw} />);
  }
  for (let j = 0; j <= nh; j++) {
    const vis = ph * (nh + 1) - j;
    if (vis <= 0) continue;
    els.push(<line key={`h${j}`} x1={x} y1={y + j * 40} x2={x + w * Math.min(1, vis)} y2={y + j * 40} stroke={color} strokeWidth={sw} />);
  }
  return els;
};

const Coop: React.FC = () => {
  const f = useCurrentFrame();
  const n = nightAmount(f);
  const wood = interpolateColors(n, [0, 1], [P.wood, "#6B5A6E"]);
  const woodD = interpolateColors(n, [0, 1], [P.woodDark, "#4E4256"]);
  const els: React.ReactNode[] = [];

  /* ---- crate (hook/night) ---- */
  if (f < S.box.s) {
    const lh = f - S.hook.s;
    const ln = f - S.night.s;
    const dropY = kf(lh, [[40, -150], [52, 0]], Easing.in(Easing.quad));
    const visible = lh >= 40;
    const lift = f >= S.night.s ? kf(ln, [[62, 0], [72, -60], [86, -30]]) : 0;
    const tilt = f >= S.night.s ? kf(ln, [[62, 0], [72, -28], [90, -75]]) : 0;
    if (visible) {
      els.push(
        <g key="crate" transform={`translate(540 ${GY + dropY + lift}) rotate(${tilt} 150 0)`}>
          {[0, 1, 2, 3].map((i) => <rect key={i} x={-150} y={-180 + i * 46} width={300} height={30} fill={wood} stroke={INK} strokeWidth={SW} />)}
          <rect x={-150} y={-190} width={24} height={190} fill={woodD} stroke={INK} strokeWidth={SW} />
          <rect x={126} y={-190} width={24} height={190} fill={woodD} stroke={INK} strokeWidth={SW} />
        </g>
      );
      els.push(<Dust key="cd" x={540} y={GY} t={lerp(lh, 52, 72)} s={1.2} />);
    }
  }

  /* ---- house: built plank by plank in "box" ---- */
  const lb = f - S.box.s;
  if (f >= S.box.s) {
    const cutT = lerp(f, S.mud.s + 4, S.mud.s + 22, 0, 1, Easing.in(Easing.cubic));
    const pw = HW / 7;
    // back wall + interior (always behind)
    els.push(<rect key="back" x={HX} y={HY} width={HW} height={(GY - HY) * lerp(lb, 6, 16)} fill="#B87638" stroke={INK} strokeWidth={SW} />);
    if (f >= S.mud.s) {
      // interior props
      els.push(...Interior(f));
    }
    // front planks
    for (let i = 0; i < 7; i++) {
      const st = 12 + i * 9;
      if (lb < st) continue;
      const y = kf(lb, [[st, -520], [st + 7, 0]], Easing.in(Easing.quad));
      const bounce = lb >= st + 7 && lb < st + 12 ? -Math.sin(((lb - st - 7) / 5) * Math.PI) * 14 : 0;
      const cutY = -cutT * (900 + i * 60);
      if (cutT >= 1) continue;
      els.push(<rect key={`pl${i}`} x={HX + i * pw} y={HY + y + bounce + cutY} width={pw + 1} height={GY - HY} fill={wood} stroke={INK} strokeWidth={SW} />);
      if (lb >= st + 7 && lb < st + 20) els.push(<Particles key={`pp${i}`} x={HX + i * pw + pw / 2} y={GY} l={lb - st - 7} n={6} c="#E8D8C0" spread={120} up={90} seed={i} len={13} />);
    }
    // door
    if (cutT < 1) {
      const ds = bounceIn(lb, 92, 10);
      els.push(<g key="door" transform={`translate(${HX + 185} ${GY}) scale(${ds}) translate(${-(HX + 185)} ${-GY}) translate(0 ${-cutT * 900})`}><rect x={HX + 140} y={GY - 130} width={90} height={130} rx={8} fill={woodD} stroke={INK} strokeWidth={SW} /><circle cx={HX + 212} cy={GY - 66} r={7} fill={INK} /></g>);
    }
    if (cutT > 0) els.push(<rect key="cutline" x={HX} y={HY} width={HW} height={GY - HY} fill="none" stroke={INK} strokeWidth={SW + 2} strokeDasharray="24 14" opacity={cutT} />);
    // vents (sawn in "vents")
    const lv = f - S.vents.s;
    if (f >= S.vents.s) {
      [0, 1].forEach((k) => {
        const w = lerp(lv, 14 + k * 34, 40 + k * 34, 0, 110, Easing.linear);
        if (w <= 0) return;
        const vx = HX + 40 + k * 190;
        const vy = HY + 24 - cutT * 900;
        els.push(<rect key={`vent${k}`} x={vx} y={vy} width={w} height={46} fill="#20242E" stroke={INK} strokeWidth={5} />);
        const meshP = lerp(lv, 72 + k * 6, 88 + k * 6);
        for (let m = 0; m < 5; m++) if (meshP * 5 > m) els.push(<line key={`vm${k}${m}`} x1={vx + 11 + m * 22} y1={vy} x2={vx + 11 + m * 22} y2={vy + 46} stroke="#C9D3DC" strokeWidth={4} />);
        if (lv > 14 + k * 34 && lv < 40 + k * 34) els.push(<Particles key={`saw${k}`} x={vx + w} y={vy + 40} l={lv} n={10} c="#F2D27A" spread={100} up={60} seed={k + 3} len={14} />);
      });
    }
    // window (blueprint onward)
    if (f >= S.blue.s) els.push(<g key="win"><rect x={HX + 230} y={HY + 40} width={110} height={90} fill="#FFF3B0" stroke={INK} strokeWidth={6} /><line x1={HX + 285} y1={HY + 40} x2={HX + 285} y2={HY + 130} stroke={INK} strokeWidth={5} /></g>);
    // roof halves
    const rl = kf(lb, [[80, -600], [88, 0]], Easing.in(Easing.quad));
    const rr = kf(lb, [[86, -600], [94, 0]], Easing.in(Easing.quad));
    if (lb >= 80) els.push(<path key="roofL" d={`M ${HX - 40} ${HY + 10} L ${HX + HW / 2} ${HY - 120} L ${HX + HW / 2} ${HY + 10} Z`} transform={`translate(0 ${rl})`} fill={P.roof} stroke={INK} strokeWidth={SW} strokeLinejoin="round" />);
    if (lb >= 86) els.push(<path key="roofR" d={`M ${HX + HW / 2} ${HY - 120} L ${HX + HW + 40} ${HY + 10} L ${HX + HW / 2} ${HY + 10} Z`} transform={`translate(0 ${rr})`} fill="#C9452F" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />);
    if (lb >= 88 && lb < 110) els.push(<Dust key="rd" x={HX + HW / 2} y={HY} t={lerp(lb, 88, 108)} s={0.8} c="#F2E2CC" />);
  }

  /* ---- run (patio) ---- */
  const lx = f - S.hex.s;
  if (f >= S.hex.s) {
    const weldStart = S.weld.s + 26;
    const isWeld = f >= weldStart;
    // posts drop
    [RX + 10, RX + RW / 2, RX + RW - 10].forEach((px, i) => {
      const y = kf(lx, [[i * 5, -500], [i * 5 + 7, 0]], Easing.in(Easing.quad));
      if (lx >= i * 5) els.push(<rect key={`post${i}`} x={px - 11} y={RY - 10 + y} width={22} height={GY - RY + 10} fill={P.woodDark} stroke={INK} strokeWidth={SW} />);
    });
    if (lx >= 16) els.push(<rect key="rail" x={RX} y={RY - 16} width={RW * lerp(lx, 16, 24)} height={20} fill={P.woodDark} stroke={INK} strokeWidth={SW} />);
    // hex mesh unrolled
    const rollX = kf(lx, [[28, RX], [72, RX + RW]]);
    const hexOp = isWeld ? 1 - lerp(f, S.weld.s + 20, weldStart) : 1;
    if (lx >= 28 && hexOp > 0) {
      els.push(
        <g key="hexmesh" opacity={hexOp}>
          <defs>
            <pattern id="hexp" width="34" height="30" patternUnits="userSpaceOnUse"><path d="M 8 0 L 26 0 L 34 15 L 26 30 L 8 30 L 0 15 Z" fill="none" stroke="#D5DEE6" strokeWidth={3} /></pattern>
            <clipPath id="hexclip"><rect x={RX} y={RY} width={rollX - RX} height={GY - RY} /></clipPath>
          </defs>
          <rect x={RX} y={RY} width={RW} height={GY - RY} fill="url(#hexp)" clipPath="url(#hexclip)" />
          {lx < 76 && <g><ellipse cx={rollX} cy={(RY + GY) / 2} rx={22} ry={(GY - RY) / 2} fill="#C9D3DC" stroke={INK} strokeWidth={5} /></g>}
        </g>
      );
      // rip hole
      const hole = f < S.weld.s ? lerp(lx, 120, 140, 0, 1) : kf(f - S.weld.s, [[0, 1], [18, 0]]);
      if (hole > 0 && hexOp > 0) els.push(<g key="hole" transform={`translate(${RX + RW - 70} ${GY - 70}) scale(${hole})`}><path d="M -55 40 Q -70 -30 -10 -60 Q 50 -50 55 20 Q 30 60 -55 40 Z" fill="#7FB8E0" stroke={INK} strokeWidth={6} />{[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={`M ${Math.cos(i) * 55} ${Math.sin(i) * 45} l ${Math.cos(i) * 18} ${Math.sin(i) * 14}`} stroke="#D5DEE6" strokeWidth={4} />)}</g>);
    }
    // welded mesh drawn line by line
    if (isWeld) {
      const lw = f - weldStart;
      const pv = lerp(lw, 0, 26, 0, 1, Easing.linear);
      const ph = lerp(lw, 26, 52, 0, 1, Easing.linear);
      els.push(<g key="weldmesh">{meshLinesWeld(RX, RY, RW, GY - RY, pv, ph)}</g>);
      if (lw >= 0 && lw < 52) {
        const sx = lw < 26 ? RX + pv * RW : RX + ph * RW;
        const sy = lw < 26 ? (RY + GY) / 2 : RY + ((lw * 37) % (GY - RY));
        els.push(<Sparks key="sp" x={sx} y={sy} l={lw} />);
      }
    }
    // buried mesh (dig)
    const ld = f - S.dig.s;
    if (f >= S.dig.s + 104) {
      const trench = kf(ld, [[104, 0], [128, 96]]);
      const meshDown = kf(ld, [[128, -120], [140, 0]], Easing.in(Easing.quad));
      const refill = lerp(ld, 142, 152);
      els.push(<rect key="trench" x={RX - 10} y={GY} width={RW + 20} height={trench} fill="#3E2412" stroke={INK} strokeWidth={5} />);
      if (ld >= 128) {
        els.push(<g key="bmesh" transform={`translate(0 ${meshDown})`}>{meshLinesWeld(RX, GY, RW, 90, 1, 1, "#3E4A56", 6)}</g>);
      }
      if (refill > 0) els.push(<rect key="refill" x={RX - 10} y={GY} width={RW + 20} height={96} fill={P.dirtTop} opacity={refill * 0.85} />);
      // dirt pile next to trench
      const pile = Math.min(1, trench / 96) * (1 - refill);
      if (pile > 0) els.push(<path key="pile" d={`M ${RX + RW + 20} ${GY} Q ${RX + RW + 90} ${GY - 110 * pile} ${RX + RW + 160} ${GY} Z`} fill={P.dirtTop} stroke={INK} strokeWidth={5} />);
      if (ld >= 146 && ld < S.dig.e - S.dig.s) {
        const rl = lerp(ld, 146, 156);
        els.push(<g key="ruler"><line x1={RX - 40} y1={GY} x2={RX - 40} y2={GY + 90 * rl} stroke="#FFD23F" strokeWidth={10} strokeLinecap="round" /><Bubble x={RX - 130} y={GY + 50} text="30 CM" l={ld - 150} c="#FFD23F" /></g>);
      }
    }
  }
  return <g>{els}</g>;
};

/* interior (visible after the front wall is lifted in "mud") */
function Interior(f: number): React.ReactNode[] {
  const els: React.ReactNode[] = [];
  const lm = f - S.mud.s;
  const lp = f - S.perch.s;
  const ln = f - S.nest.s;
  // floor: mud puddles → litter
  const litter = kf(lm, [[84, 0], [122, 46]], Easing.linear);
  const puddles = lerp(lm, 22, 60) * (1 - lerp(lm, 92, 120));
  els.push(<rect key="mudfloor" x={HX + 6} y={GY - 26} width={HW - 12} height={26} fill="#6B4226" />);
  [0, 1, 2, 3].forEach((i) => {
    if (puddles > 0) els.push(<ellipse key={`pud${i}`} cx={HX + 60 + i * 90} cy={GY - 18} rx={40 * puddles} ry={10 * puddles} fill="#7FB8E0" stroke={INK} strokeWidth={3} />);
  });
  if (litter > 0) {
    els.push(<rect key="lit" x={HX + 6} y={GY - litter} width={HW - 12} height={litter} fill="#F2D27A" stroke={INK} strokeWidth={4} />);
    for (let i = 0; i < 20; i++) els.push(<path key={`lc${i}`} d={`M ${HX + 18 + i * 17} ${GY - litter + 10 + (i % 3) * 9} q 8 -8 14 0`} stroke="#C79A3B" strokeWidth={4} fill="none" />);
  }
  // perches
  [0, 1].forEach((i) => {
    const st = 30 + i * 22;
    if (f < S.perch.s + st) return;
    const drop = kf(lp, [[st, -200], [st + 6, 0]], Easing.in(Easing.quad));
    els.push(<rect key={`per${i}`} x={HX + 160 + i * 30} y={HY + 150 + i * 70 + drop} width={HW - 180 - i * 30} height={18} rx={9} fill="#8B5A2B" stroke={INK} strokeWidth={5} />);
    els.push(<rect key={`perL${i}`} x={HX + 160 + i * 30} y={HY + 150 + i * 70 + drop} width={14} height={GY - (HY + 150 + i * 70) - 10} fill="#7A4A20" stroke={INK} strokeWidth={4} opacity={f >= S.perch.s + st + 6 ? 1 : 0} />);
  });
  // nests built side by side
  [0, 1].forEach((k) => {
    const base = 52 + k * 30;
    if (f < S.nest.s + base) return;
    const gx = HX + 18;
    const gy = HY + 150 + k * 105;
    const parts = [
      <rect key="b" x={gx} y={gy} width={112} height={92} fill="#5A3A22" stroke={INK} strokeWidth={6} />,
      <rect key="l" x={gx} y={gy} width={14} height={92} fill="#7A4A20" stroke={INK} strokeWidth={4} />,
      <rect key="r" x={gx + 98} y={gy} width={14} height={92} fill="#7A4A20" stroke={INK} strokeWidth={4} />,
      <rect key="t" x={gx - 6} y={gy - 8} width={124} height={16} fill="#8B5A2B" stroke={INK} strokeWidth={4} />,
    ];
    parts.forEach((p, j) => {
      const st = base + j * 6;
      if (ln < st) return;
      const dy = kf(ln, [[st, -140], [st + 5, 0]], Easing.in(Easing.quad));
      els.push(<g key={`n${k}${j}`} transform={`translate(0 ${dy})`}>{p}</g>);
    });
    const straw = lerp(ln, 112 + k * 4, 122 + k * 4);
    if (straw > 0) els.push(<path key={`straw${k}`} d={`M ${gx + 12} ${gy + 92} Q ${gx + 56} ${gy + 92 - 34 * straw} ${gx + 100} ${gy + 92} Z`} fill="#F2D27A" stroke={INK} strokeWidth={4} />);
    if (k === 0 && ln > 134) {
      const s = bounceIn(ln, 134, 8);
      els.push(<g key="egg0" transform={`translate(${gx + 56} ${gy + 78}) scale(${s})`}><ellipse rx={16} ry={20} fill="#FFF7E6" stroke={INK} strokeWidth={4} /></g>);
    }
  });
  return els;
}

/* =========================================================
   ACTORS — choreography per scene
   ========================================================= */
const COLS = ["#FFFFFF", "#C8743C", "#FFFFFF", "#8A4B2A"];

const Actors: React.FC = () => {
  const f = useCurrentFrame();
  const id = at(f).id;
  const l = f - at(f).s;
  const A: React.ReactNode[] = [];

  /* ---------- HOOK ---------- */
  if (id === "hook") {
    // hens wander, then the crate drops over them
    COLS.forEach((c, i) => {
      const wander = Math.sin((f + i * 40) / 30) * 40 * (1 - lerp(l, 30, 45));
      A.push(<Hen key={`h${i}`} x={450 + i * 60 + wander} y={GY - 4} s={0.8} c={c} seed={i} flip={Math.cos((f + i * 40) / 30) < 0} mode={l < 40 ? "walk" : "peck"} />);
    });
    const bx = kf(l, [[0, 1250], [36, 700], [56, 760], [150, 780]]);
    const pose: BetoPose = l < 36 ? "carry" : l < 100 ? "idle" : "wipe";
    A.push(<Beto key="b" x={bx} y={GY} s={0.9} pose={pose} carryItem="crate" flip />);
  }

  /* ---------- NIGHT ---------- */
  if (id === "night") {
    if (l < 80) COLS.forEach((c, i) => A.push(<Hen key={`h${i}`} x={450 + i * 60} y={GY - 4} s={0.8} c={c} seed={i} mode={l > 64 ? "panic" : "sleep"} />));
    const tx = kf(l, [[10, 1300], [55, 760], [96, 700], [140, 1500]]);
    const mode: TlMode = l < 55 ? "tiptoe" : l < 90 ? "rip" : "walk";
    A.push(<Tlacuache key="t" x={tx} y={GY - 6} s={1.15} flip={l < 96} mode={mode} />);
    A.push(<FightCloud key="fc" x={560} y={GY - 120} t={lerp(l, 66, 100, 0, 1, Easing.linear)} />);
    A.push(<Feathers key="fe" x={560} y={GY - 140} t={lerp(l, 72, 140, 0, 1, Easing.linear)} />);
    if (l > 100) {
      const bx = kf(l, [[100, 1250], [124, 880]]);
      A.push(<Beto key="b" x={bx} y={GY} s={0.9} pose={l < 124 ? "walk" : "scared"} flip hatOff={lerp(l, 126, 140, 0, 1, Easing.out(Easing.quad))} />);
    }
  }

  /* ---------- BOX ---------- */
  if (id === "box") {
    // Beto brings planks then hammers
    const bx = kf(l, [[0, 1100], [10, 820]]);
    const pose: BetoPose = l < 10 ? "carry" : l < 108 ? "hammer" : "wipe";
    A.push(<Beto key="b" x={bx} y={GY} s={0.9} pose={pose} carryItem="plank" flip />);
    if (l > 12 && l < 100 && (l % 9) < 3) A.push(<Bubble key="tok" x={HX + HW - 10} y={HY + 60 + ((l * 37) % 200)} text="¡TOC!" l={l % 9} />);
    COLS.slice(0, 3).forEach((c, i) => A.push(<Hen key={`h${i}`} x={HX + 80 + i * 110} y={GY - 4} s={0.7} c={c} seed={i} mode={l > 104 ? "walk" : "peck"} />));
  }

  /* ---------- STINK ---------- */
  if (id === "stink") {
    // stink seeps out of the closed house
    const o = lerp(l, 6, 30);
    A.push(
      <g key="stink" opacity={o}>
        {Array.from({ length: 9 }).map((_, i) => {
          const t = ((l + i * 11) % 80) / 80;
          return <path key={i} d={`M ${HX + 30 + i * 42} ${GY - 60 - t * 330} q 22 -22 0 -44 q -22 -22 0 -44`} stroke="#8BC34A" strokeWidth={14} fill="none" strokeLinecap="round" opacity={1 - t} />;
        })}
      </g>
    );
    const bx = kf(l, [[30, 1000], [60, 700]]);
    A.push(<Beto key="b" x={bx} y={GY} s={0.95} pose={l < 60 ? "walk" : "nose"} flip />);
  }

  /* ---------- VENTS ---------- */
  if (id === "vents") {
    A.push(<Beto key="b" x={HX - 30} y={GY - 20} s={0.95} pose={l < 92 ? "saw" : "point"} />);
    // ladder under Beto
    A.push(<g key="lad"><rect x={HX - 90} y={HY + 120} width={14} height={GY - HY - 120} fill="#8B5A2B" stroke={INK} strokeWidth={4} /><rect x={HX + 20} y={HY + 120} width={14} height={GY - HY - 120} fill="#8B5A2B" stroke={INK} strokeWidth={4} />{[0, 1, 2, 3].map((k) => <rect key={k} x={HX - 90} y={HY + 150 + k * 60} width={124} height={10} fill="#8B5A2B" stroke={INK} strokeWidth={3} />)}</g>);
    // stink exits through vents, fresh air in
    const o = 1 - lerp(l, 90, 118);
    if (l > 44) {
      A.push(
        <g key="air" opacity={o}>
          {[0, 1].map((k) =>
            [0, 1, 2].map((j) => {
              const t = ((l + j * 10) % 30) / 30;
              return <path key={`${k}${j}`} d={`M ${HX + 95 + k * 190} ${HY + 20 - t * 200} q 18 -18 0 -36 q -18 -18 0 -36`} stroke="#8BC34A" strokeWidth={12} fill="none" strokeLinecap="round" opacity={1 - t} />;
            })
          )}
          {[0, 1, 2].map((j) => {
            const t = ((l + j * 10) % 30) / 30;
            return <path key={`in${j}`} d={`M ${HX + HW + 160 - t * 140} ${GY - 80 - j * 40} l -30 -14 v 28 Z`} fill="#4FC3F7" stroke={INK} strokeWidth={4} />;
          })}
        </g>
      );
    }
  }

  /* ---------- HEX ---------- */
  if (id === "hex") {
    // Beto unrolls the mesh
    const bx = kf(l, [[0, RX - 20], [28, RX], [72, RX + RW + 30], [100, 1010]]);
    A.push(<Beto key="b" x={bx} y={GY} s={0.85} pose={l < 28 ? "hammer" : l < 100 ? "unroll" : l > 140 ? "scared" : "idle"} flip={l > 100} hatOff={lerp(l, 142, 156)} />);
    // hens walk into the run
    COLS.slice(0, 3).forEach((c, i) => {
      const hx = kf(l, [[76 + i * 6, HX + 185], [100 + i * 6, RX + 70 + i * 90]]);
      const panic = l > 136;
      A.push(<Hen key={`h${i}`} x={hx + (panic ? Math.sin(f / 2 + i) * 30 : 0)} y={GY - 4} s={0.7} c={c} seed={i} mode={panic ? "panic" : l < 104 ? "walk" : "peck"} flip={i === 1} />);
    });
    // tlacuache arrives & rips
    if (l > 96) {
      const tx = kf(l, [[96, 1300], [116, RX + RW + 80], [140, RX + RW + 80], [160, RX + RW - 40]]);
      A.push(<Tlacuache key="t" x={tx} y={GY - 6} s={0.95} flip mode={l < 116 ? "tiptoe" : l < 140 ? "rip" : "walk"} />);
    }
  }

  /* ---------- WELD ---------- */
  if (id === "weld") {
    // rewind: tlacuache walks backwards out
    if (l < 22) A.push(<Tlacuache key="tr" x={kf(l, [[0, RX + RW - 40], [22, 1300]])} y={GY - 6} s={0.95} flip mode="walk" />);
    COLS.slice(0, 3).forEach((c, i) => A.push(<Hen key={`h${i}`} x={RX + 70 + i * 90} y={GY - 4} s={0.7} c={c} seed={i} mode="peck" flip={i === 1} />));
    if (l >= 22) A.push(<Beto key="b" x={kf(l, [[22, RX + 40], [52, RX + RW - 40], [80, RX + RW + 70]])} y={GY} s={0.85} pose={l < 80 ? "weld" : "point"} flip={l > 80} />);
    if (l > 82) {
      const tx = kf(l, [[82, 1300], [100, RX + RW + 90], [106, RX + RW + 70], [120, 1300]]);
      A.push(<Tlacuache key="t" x={tx} y={GY - 6} s={0.95} flip={l < 106} mode={l < 100 ? "walk" : "bonk"} />);
      if (l > 100) A.push(<Bubble key="clank" x={RX + RW + 70} y={GY - 200} text="¡CLANK!" l={l - 100} c="#FFD23F" />);
    }
  }

  /* ---------- DIG ---------- */
  if (id === "dig") {
    COLS.slice(0, 3).forEach((c, i) => {
      const panic = l > 70 && l < 96;
      A.push(<Hen key={`h${i}`} x={RX + 70 + i * 90 + (panic ? Math.sin(f / 2 + i) * 30 : 0)} y={GY - 4} s={0.7} c={c} seed={i} mode={l < 70 ? "sleep" : panic ? "panic" : "peck"} />);
    });
    // tunnel
    const path = `M 1030 ${GY} Q 1000 ${GY + 140} 860 ${GY + 140} Q 720 ${GY + 140} 700 ${GY}`;
    const pT = lerp(l, 20, 68, 0, 1, Easing.linear);
    const tunnelOp = 1 - lerp(l, 98, 106);
    if (l > 10 && tunnelOp > 0) {
      A.push(<path key="tun" d={path} stroke="#3E2412" strokeWidth={70} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray="1" strokeDashoffset={1 - pT} opacity={tunnelOp} />);
    }
    if (l < 96) {
      // tlacuache follows the tunnel curve
      const bez = (t: number) => {
        if (t < 0.5) { const u = t * 2; return [(1 - u) ** 2 * 1030 + 2 * (1 - u) * u * 1000 + u * u * 860, (1 - u) ** 2 * GY + 2 * (1 - u) * u * (GY + 140) + u * u * (GY + 140)]; }
        const u = (t - 0.5) * 2; return [(1 - u) ** 2 * 860 + 2 * (1 - u) * u * 720 + u * u * 700, (1 - u) ** 2 * (GY + 140) + 2 * (1 - u) * u * (GY + 140) + u * u * GY];
      };
      const [tx, ty] = l < 20 ? [kf(l, [[0, 1300], [20, 1030]]), GY] : bez(pT);
      A.push(<Tlacuache key="t" x={tx} y={ty + (l >= 20 && l < 68 ? 30 : -6)} s={l >= 20 && l < 68 ? 0.6 : 0.85} flip mode={l < 20 ? "tiptoe" : l < 68 ? "dig" : "walk"} />);
      if (l >= 14 && l < 68) A.push(<Particles key="dp" x={tx - 40} y={ty} l={l} n={12} spread={180} up={200} seed={7} len={16} />);
      if (l >= 66 && l < 82) A.push(<Dust key="pop" x={700} y={GY} t={lerp(l, 66, 82)} c="#8B5A2B" />);
    }
    // day: Beto digs trench, mesh goes in
    if (l >= 100) {
      A.push(<Beto key="b" x={RX + RW + 90} y={GY} s={0.85} pose={l < 128 ? "shovel" : l < 152 ? "hammer" : "point"} flip />);
      if (l < 128) A.push(<Particles key="sh" x={RX + RW} y={GY + 20} l={l} n={10} spread={160} up={220} seed={9} len={14} />);
    }
    if (l >= 150) {
      const tx = kf(l, [[150, 1300], [164, 1060], [168, 1080], [180, 1300]]);
      A.push(<Tlacuache key="t2" x={tx} y={GY + 30} s={0.6} flip={l < 168} mode={l < 164 ? "dig" : "bonk"} />);
    }
  }

  /* ---------- MUD ---------- */
  if (id === "mud") {
    COLS.slice(0, 3).forEach((c, i) => A.push(<Hen key={`h${i}`} x={HX + 150 + i * 90 + Math.sin(f / 6 + i) * 10} y={GY - Math.max(26, kf(l, [[84, 26], [122, 46]], Easing.linear))} s={0.6} c={c} seed={i} mode={l < 84 ? "sick" : "peck"} />));
    if (l > 58) {
      const bx = kf(l, [[58, 1000], [80, HX + HW + 70]]);
      A.push(<Beto key="b" x={bx} y={GY} s={0.85} pose={l < 80 ? "walk" : l < 122 ? "pour" : "wipe"} flip />);
      if (l >= 82 && l < 122) A.push(<Particles key="pour" x={HX + HW - 40} y={HY + 120} l={l} n={18} c="#F2D27A" spread={160} up={-40} seed={11} len={18} />);
    }
  }

  /* ---------- PERCH ---------- */
  if (id === "perch") {
    const jumps = [0, 1, 2].map((i) => {
      const st = 84 + i * 12;
      const tgt = [[HX + 230, HY + 150], [HX + 330, HY + 150], [HX + 280, HY + 220]][i];
      const sx = HX + 150 + i * 90;
      const sy = GY - 46;
      const t = lerp(l, st, st + 12, 0, 1, Easing.inOut(Easing.quad));
      return { x: sx + (tgt[0] - sx) * t, y: sy + (tgt[1] - sy) * t - Math.sin(t * Math.PI) * 80, t };
    });
    COLS.slice(0, 3).forEach((c, i) => {
      const j = jumps[i];
      const mode: HenMode = j.t > 0 && j.t < 1 ? "jump" : j.t >= 1 ? "sleep" : "sleep";
      A.push(<Hen key={`h${i}`} x={j.x + (j.t === 0 ? Math.sin(f) * 2 : 0)} y={j.y} s={0.6} c={c} seed={i} mode={mode} />);
      if (j.t === 0 && l > 10) A.push(<text key={`brr${i}`} x={j.x - 10} y={j.y - 70} fontFamily={TITLE} fontSize={24} fill="#BFE9FF" stroke={INK} strokeWidth={1.5}>brr</text>);
    });
    const bx = kf(l, [[14, 1000], [40, HX + HW + 70]]);
    A.push(<Beto key="b" x={bx} y={GY} s={0.85} pose={l < 40 ? "carry" : l < 80 ? "hammer" : "point"} carryItem="pole" flip />);
  }

  /* ---------- NEST ---------- */
  if (id === "nest") {
    // eggs everywhere, one cracks
    const eggs = [[HX + 60, GY - 50], [HX + 210, GY - 50], [HX + 330, GY - 50], [RX + 120, GY - 10], [RX + 260, GY - 10]];
    eggs.forEach(([ex, ey], i) => {
      const s = bounceIn(l, 4 + i * 5, 8) * (1 - lerp(l, 100, 112));
      if (s <= 0) return;
      const cracked = i === 1 && l > 34;
      A.push(<g key={`egg${i}`} transform={`translate(${ex} ${ey}) scale(${s})`}>{cracked ? <><ellipse rx={30} ry={10} fill="#FFD23F" stroke={INK} strokeWidth={3} /><path d="M -20 -6 l 8 -16 l 6 10 l 8 -12 l 6 14" fill="#FFF7E6" stroke={INK} strokeWidth={3} /></> : <ellipse rx={16} ry={20} fill="#FFF7E6" stroke={INK} strokeWidth={4} />}</g>);
    });
    COLS.slice(0, 3).forEach((c, i) => {
      if (i === 0 && l > 112) {
        const hx = kf(l, [[112, HX + 150], [128, HX + 74]]);
        const hy = kf(l, [[112, GY - 46], [128, HY + 228]]);
        A.push(<Hen key="hn" x={hx} y={hy} s={0.55} c={c} seed={i} mode={l < 128 ? "jump" : "sit"} />);
        return;
      }
      A.push(<Hen key={`h${i}`} x={HX + 150 + i * 90 + (i === 1 && l < 40 ? kf(l, [[20, -60], [34, 0]]) : 0)} y={GY - 46} s={0.6} c={c} seed={i} mode={l < 34 ? "walk" : "peck"} flip={i === 2} />);
    });
    if (l > 46) A.push(<Beto key="b" x={HX + HW + 70} y={GY} s={0.85} pose={l < 120 ? "hammer" : "happy"} flip />);
    if (l > 134 && l < 150) A.push(<g key="spark">{[0, 1, 2, 3].map((k) => <path key={k} transform={`translate(${HX + 74 + Math.cos(k * 1.6) * 60} ${HY + 200 + Math.sin(k * 1.6) * 40}) scale(${bounceIn(l, 134 + k * 2, 6)})`} d="M0 -14 L4 -4 L14 0 L4 4 L0 14 L-4 4 L-14 0 L-4 -4 Z" fill="#FFD23F" stroke={INK} strokeWidth={2} />)}</g>);
  }

  /* ---------- PARTY / RECAP / FINAL / CTA ---------- */
  if (["party", "recap", "final", "cta"].includes(id)) {
    COLS.forEach((c, i) => A.push(<Hen key={`hp${i}`} x={RX + 60 + i * 76} y={GY - 4} s={0.65} c={c} seed={i + 3} flip={i % 2 === 0} mode={id === "party" ? "jump" : "peck"} />));
    A.push(<Beto key="b" x={150} y={GY} s={0.88} pose={id === "party" || id === "cta" ? "happy" : "point"} />);
    if (id === "final") {
      const tx = kf(l, [[30, 1300], [70, RX + RW + 90], [120, RX + RW + 90], [150, 1300]]);
      A.push(<Tlacuache key="t" x={tx} y={GY - 6} s={0.75} flip={l < 120} mode={l < 70 ? "walk" : l < 120 ? "sad" : "walk"} />);
      if (l > 76 && l < 120) A.push(<Bubble key="q" x={RX + RW + 140} y={GY - 10} text="¿Y LA CENA?" l={l - 76} />);
    }
  }
  return <g>{A}</g>;
};

/* =========================================================
   LENSES (magnifier close-ups)
   ========================================================= */
const Lens: React.FC<{ x: number; y: number; r?: number; l: number; label?: string; children: React.ReactNode }> = ({ x, y, r = 135, l, label, children }) => {
  if (l < 0) return null;
  const s = bounceIn(l, 0, 10);
  const id = `lens${x}${y}`;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={r * 0.62} y={r * 0.62} width={30} height={150} rx={12} fill="#8B5A2B" stroke={INK} strokeWidth={SW} transform={`rotate(-45 ${r * 0.62} ${r * 0.62})`} />
      <defs><clipPath id={id}><circle r={r} /></clipPath></defs>
      <circle r={r + 14} fill="#E8EEF3" stroke={INK} strokeWidth={SW} />
      <g clipPath={`url(#${id})`}><rect x={-r} y={-r} width={2 * r} height={2 * r} fill="#F7FBFF" />{children}</g>
      <circle r={r} fill="none" stroke={INK} strokeWidth={SW} />
      <path d={`M ${-r * 0.6} ${-r * 0.5} Q ${-r * 0.3} ${-r * 0.85} 0 ${-r * 0.85}`} stroke="#fff" strokeWidth={10} fill="none" strokeLinecap="round" opacity={0.7} />
      {label && (
        <g transform={`translate(0 ${-r - 40})`}>
          <rect x={-label.length * 13 - 20} y={-30} width={label.length * 26 + 40} height={56} rx={14} fill="#fff" stroke={INK} strokeWidth={5} />
          <text x={0} y={10} textAnchor="middle" fontFamily={TITLE} fontSize={34} fill={INK}>{label}</text>
        </g>
      )}
    </g>
  );
};

const ScreenLenses: React.FC = () => {
  const f = useCurrentFrame();
  const id = at(f).id;
  const l = f - at(f).s;
  if (id === "stink") {
    return (
      <Lens x={300} y={720} l={l - 44} label="ADENTRO">
        <rect x={-150} y={-150} width={300} height={300} fill="#B87638" />
        <rect x={-150} y={-150} width={300} height={300} fill="#8BC34A" opacity={0.35 + 0.1 * Math.sin(f / 6)} />
        <Hen x={-40} y={60} s={0.9} mode="sick" seed={1} />
        <Hen x={70} y={70} s={0.8} c="#C8743C" mode="sick" seed={2} />
        <text x={-10} y={-70} fontFamily={TITLE} fontSize={40} fill={INK}>¡COF! ¡COF!</text>
      </Lens>
    );
  }
  if (id === "hex") {
    const bend = lerp(l, 120, 140);
    return (
      <Lens x={300} y={720} l={l - 112} label="ALAMBRE DELGADO">
        <g transform="scale(2.2)">
          {Array.from({ length: 6 }).map((_, i) => <path key={i} d={`M ${-80 + i * 34} -80 l 17 30 l -17 30 l 17 30 l -17 30 l 17 30`} stroke="#9AA6B2" strokeWidth={3} fill="none" transform={i === 3 ? `rotate(${bend * 35} ${-80 + i * 34} 0)` : ""} />)}
        </g>
        <rect x={10} y={-10} width={40} height={70} rx={14} fill="#F4A6B8" stroke={INK} strokeWidth={5} transform={`rotate(${-30 + bend * 20})`} />
      </Lens>
    );
  }
  if (id === "weld") {
    return (
      <Lens x={300} y={720} l={l - 60} label="ALAMBRE SOLDADO">
        {meshLinesWeld(-160, -160, 320, 320, 1, 1, "#3E4A56", 16)}
        {[-1, 0, 1].map((i) => <circle key={i} cx={i * 40 - 0} cy={0} r={12} fill="#FFE082" opacity={0.6} />)}
      </Lens>
    );
  }
  if (id === "perch") {
    return (
      <Lens x={780} y={720} l={l - 112} label="20 CM POR GALLINA">
        <rect x={-150} y={10} width={300} height={22} rx={11} fill="#8B5A2B" stroke={INK} strokeWidth={5} />
        <Hen x={-50} y={14} s={0.7} mode="sleep" seed={1} />
        <Hen x={60} y={14} s={0.7} mode="sleep" seed={2} c="#C8743C" />
        <path d={`M -50 60 L ${-50 + 110 * lerp(l, 120, 132)} 60`} stroke="#FF3B3B" strokeWidth={7} strokeLinecap="round" />
        <text x={5} y={102} textAnchor="middle" fontFamily={TITLE} fontSize={40} fill="#FF3B3B" opacity={lerp(l, 128, 134)}>20 cm</text>
      </Lens>
    );
  }
  if (id === "nest") {
    return (
      <Lens x={790} y={720} l={l - 58} label="4 GALLINAS = 1 NIDAL">
        {[0, 1, 2, 3].map((i) => <Hen key={i} x={-105 + (i % 2) * 80} y={-30 + Math.floor(i / 2) * 90} s={0.45} seed={i} c={COLS[i]} mode="peck" />)}
        <text x={30} y={20} fontFamily={TITLE} fontSize={44} fill={INK}>=</text>
        <rect x={60} y={-30} width={80} height={66} fill="#5A3A22" stroke={INK} strokeWidth={5} />
        <path d="M 66 36 Q 100 14 134 36 Z" fill="#F2D27A" stroke={INK} strokeWidth={3} />
      </Lens>
    );
  }
  return null;
};

/* =========================================================
   REACTION PORTRAIT (circle inset with Beto's face)
   ========================================================= */
const REACT: { s: number; e: number; kind: "shock" | "disgust" | "angry" }[] = [
  { s: S.night.s + 96, e: S.night.e - 4, kind: "shock" },
  { s: S.stink.s + 70, e: S.stink.s + 120, kind: "disgust" },
  { s: S.hex.s + 140, e: S.hex.e - 4, kind: "shock" },
  { s: S.dig.s + 70, e: S.dig.s + 98, kind: "angry" },
  { s: S.nest.s + 34, e: S.nest.s + 60, kind: "shock" },
];
const Portrait: React.FC = () => {
  const f = useCurrentFrame();
  const r = REACT.find((x) => f >= x.s && f < x.e);
  if (!r) return null;
  const l = f - r.s;
  const s = bounceIn(l, 0, 8) * (1 - lerp(f, r.e - 6, r.e));
  const shake = Math.sin(f * 1.7) * 3;
  return (
    <svg width={1080} height={1920} style={{ position: "absolute" }}>
      <g transform={`translate(${900 + shake} 1260) scale(${s})`}>
        <circle r={118} fill="#FFF3C4" stroke={INK} strokeWidth={9} />
        <clipPath id="pc"><circle r={110} /></clipPath>
        <g clipPath="url(#pc)">
          <rect x={-120} y={-120} width={240} height={240} fill={r.kind === "angry" ? "#FFB4A8" : r.kind === "disgust" ? "#D6F5B8" : "#BDE8FF"} />
          <g transform="translate(0 255) scale(0.95)"><Beto x={0} y={0} pose={r.kind === "disgust" ? "nose" : r.kind === "shock" ? "scared" : "idle"} /></g>
          {r.kind === "angry" && <path d="M -40 -40 l 30 12 M 40 -40 l -30 12" stroke={INK} strokeWidth={7} />}
        </g>
      </g>
    </svg>
  );
};

/* =========================================================
   BLUEPRINT  ("lo que nadie ve")
   ========================================================= */
const Blueprint: React.FC = () => {
  const l = useCurrentFrame() - S.blue.s;
  const W = "#EAF2FF";
  const grid: React.ReactNode[] = [];
  for (let i = 0; i < 28; i++) grid.push(<line key={`v${i}`} x1={i * 40} y1={0} x2={i * 40} y2={1920} stroke="#5D8FE0" strokeWidth={1.5} opacity={0.5} />);
  for (let i = 0; i < 49; i++) grid.push(<line key={`h${i}`} x1={0} y1={i * 40} x2={1080} y2={i * 40} stroke="#5D8FE0" strokeWidth={1.5} opacity={0.5} />);
  const hours = Math.round(lerp(l, 30, 100, 0, 14, Easing.linear));
  const draw = lerp(l, 6, 46, 1, 0);
  const sunA = lerp(l, 20, 150, Math.PI, 0, Easing.linear);
  const sx = 540 + Math.cos(sunA) * 380;
  const sy = 950 - Math.sin(sunA) * 300;
  const wipe = lerp(l, 0, 10, 1080, 0, Easing.out(Easing.cubic));
  return (
    <AbsoluteFill style={{ background: "#1F4FB8", transform: `translateX(${wipe}px)`, opacity: 1 - lerp(l, 168, 180) }}>
      <svg width={1080} height={1920}>
        {grid}
        <path d="M 160 950 A 380 300 0 0 1 920 950" stroke={W} strokeWidth={3} strokeDasharray="12 12" fill="none" opacity={0.6} />
        <g transform={`translate(${sx} ${sy})`}>
          <circle r={46} fill="none" stroke="#FFD23F" strokeWidth={8} />
          {Array.from({ length: 8 }).map((_, i) => <line key={i} x1={0} y1={-58} x2={0} y2={-76} stroke="#FFD23F" strokeWidth={6} transform={`rotate(${i * 45 + l * 3})`} />)}
        </g>
        <g stroke={W} strokeWidth={6} fill="none" strokeDasharray="1" strokeDashoffset={draw}>
          <path pathLength={1} d="M 260 1440 L 260 1200 L 540 1050 L 820 1200 L 820 1440 Z" />
          <rect pathLength={1} x={590} y={1220} width={150} height={120} />
          <line pathLength={1} x1={665} y1={1220} x2={665} y2={1340} />
          <line pathLength={1} x1={300} y1={1300} x2={500} y2={1300} />
        </g>
        <line x1={sx} y1={sy} x2={665} y2={1280} stroke="#FFD23F" strokeWidth={6} strokeDasharray="20 14" strokeDashoffset={-l * 4} opacity={lerp(l, 40, 50) * (sy < 940 ? 1 : 0.3)} />
        <g transform="translate(250 700)" opacity={lerp(l, 24, 34)}>
          <circle r={100} fill="#1F4FB8" stroke={W} strokeWidth={8} />
          {Array.from({ length: 12 }).map((_, i) => <line key={i} x1={0} y1={-86} x2={0} y2={-72} stroke={W} strokeWidth={5} transform={`rotate(${i * 30})`} />)}
          <line x1={0} y1={0} x2={0} y2={-72} stroke="#FFD23F" strokeWidth={9} strokeLinecap="round" transform={`rotate(${l * 24})`} />
          <line x1={0} y1={0} x2={0} y2={-50} stroke={W} strokeWidth={9} strokeLinecap="round" transform={`rotate(${hours * 30})`} />
          <text x={0} y={190} textAnchor="middle" fontFamily={TITLE} fontSize={96} fill="#FFD23F">{hours} H</text>
          <text x={0} y={246} textAnchor="middle" fontFamily={BODY} fontWeight={900} fontSize={34} fill={W}>DE LUZ AL DÍA</text>
        </g>
        {Array.from({ length: 6 }).map((_, i) => (
          <g key={i} transform={`translate(${330 + i * 50} 1390) scale(${bounceIn(l, 80 + i * 9, 8)})`}>
            <ellipse rx={20} ry={26} fill="none" stroke={W} strokeWidth={6} />
          </g>
        ))}
        <text x={540} y={1720} textAnchor="middle" fontFamily={TITLE} fontSize={74} fill="#FFD23F" opacity={lerp(l, 120, 132)}>MÁS LUZ = MÁS HUEVO</text>
      </svg>
    </AbsoluteFill>
  );
};

/* =========================================================
   PARTY, RECAP, FINAL
   ========================================================= */
const Party: React.FC = () => {
  const f = useCurrentFrame();
  const id = at(f).id;
  if (id !== "party" && id !== "cta") return null;
  const l = f - at(f).s;
  const flags = ["#FF3B3B", "#FFD23F", "#2ECC71", "#4FC3F7", "#B18CFF", "#FF8FB1"];
  const drop = kf(l, [[0, -260], [14, 0]], Easing.out(Easing.back(1.6)));
  return (
    <g>
      <g transform={`translate(0 ${drop})`}>
        <path d="M -20 560 Q 540 640 1100 560" stroke={INK} strokeWidth={4} fill="none" />
        {Array.from({ length: 14 }).map((_, i) => {
          const x = i * 80 + 10;
          const y = 560 + Math.sin((i / 13) * Math.PI) * 60;
          return <path key={i} d={`M ${x} ${y} h 60 v 70 l -15 -12 l -15 12 l -15 -12 l -15 12 Z`} fill={flags[i % 6]} stroke={INK} strokeWidth={3} transform={`rotate(${Math.sin(f / 9 + i) * 7} ${x + 30} ${y})`} />;
        })}
      </g>
      {Array.from({ length: 46 }).map((_, i) => {
        const y = ((i * 71 + l * (9 + (i % 4))) % 1500) - 200;
        const x = (i * 113) % 1080;
        return <rect key={`c${i}`} x={x} y={y} width={16} height={26} fill={flags[i % 6]} transform={`rotate(${l * 8 + i * 30} ${x} ${y})`} />;
      })}
    </g>
  );
};

const Recap: React.FC = () => {
  const f = useCurrentFrame();
  if (at(f).id !== "recap") return null;
  const l = f - S.recap.s;
  const items: [string, number, number, number, number][] = [
    ["VENTILAS", HX + 95, HY + 40, 175, 740],
    ["PERCHAS", HX + 300, HY + 160, 440, 780],
    ["MALLA SOLDADA", RX + 160, RY + 80, 780, 860],
    ["NIDALES", HX + 75, HY + 200, 200, 1390],
    ["VIRUTA", HX + 200, GY - 20, 450, 1390],
    ["MALLA ENTERRADA", RX + 160, GY + 60, 770, 1390],
  ];
  return (
    <g>
      {items.map(([t, x, y, lx, ly], i) => {
        const st = 8 + i * 18;
        const lineP = lerp(l, st, st + 8);
        const s = bounceIn(l, st + 6, 9);
        if (l < st) return null;
        return (
          <g key={t}>
            <line x1={x} y1={y} x2={x + (lx - x) * lineP} y2={y + (ly - y) * lineP} stroke={INK} strokeWidth={5} strokeDasharray="10 8" />
            <circle cx={x} cy={y} r={11} fill="#FFD23F" stroke={INK} strokeWidth={4} />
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
  const b = (txt: string, y: number, c: string, d: number) => {
    const s = spring({ frame: l - d, fps, config: { damping: 9 } });
    const pulse = l > d + 20 ? 1 + Math.sin((l - d) / 4) * 0.02 : 1;
    return <div style={{ position: "absolute", top: y, left: 120, width: 840, transform: `scale(${s * pulse}) rotate(${d > 20 ? 2 : -2}deg)`, background: c, border: `8px solid ${INK}`, borderRadius: 26, boxShadow: `10px 10px 0 ${INK}`, padding: "18px 0", textAlign: "center", fontFamily: TITLE, fontSize: 78, color: "#fff" }}>{txt}</div>;
  };
  return (
    <AbsoluteFill>
      {b("¿GALLINERO…", 250, "#2ECC71", 6)}
      {b("…O BUFFET DEL TLACUACHE?", 420, "#FF3B3B", 32)}
    </AbsoluteFill>
  );
};

/* =========================================================
   STICKERS (typewriter) & CAPTIONS (karaoke)
   ========================================================= */
const Stickers: React.FC = () => {
  const f = useCurrentFrame();
  const sc = at(f);
  const l = f - sc.s;
  const active = sc.stickers.filter((k) => l >= k.at && l < (k.dur ? k.at + k.dur : sc.e - sc.s)).pop();
  if (!active) return null;
  const ll = l - active.at;
  const end = (active.dur ? active.at + active.dur : sc.e - sc.s) - active.at;
  const s = bounceIn(ll, 0, 7);
  const out = 1 - lerp(ll, end - 6, end);
  const dark = active.color === "#FF3B3B" || active.color === "#2ECC71" || active.color === "#FF8A1F";
  const chars = active.text.split("");
  let shown = 0;
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity: out }}>
      <div style={{ position: "absolute", top: 210, transform: `scale(${s}) rotate(${-3 + Math.sin(ll / 7) * 1.2}deg)`, background: active.color, border: `9px solid ${INK}`, borderRadius: 22, boxShadow: `12px 12px 0 ${INK}`, padding: "14px 40px", textAlign: "center", fontFamily: TITLE, fontSize: 90, lineHeight: 1.05, color: dark ? "#fff" : INK, whiteSpace: "pre-line" }}>
        {chars.map((ch, i) => {
          if (ch === "\n") return <br key={i} />;
          const idx = shown++;
          const t = ll - 3 - idx * 0.9;
          const o = t <= 0 ? 0 : 1;
          const sc2 = t <= 0 ? 1.6 : 1 + Math.max(0, 1 - t / 3) * 0.6;
          return <span key={i} style={{ display: "inline-block", opacity: o, transform: `scale(${sc2})`, whiteSpace: "pre" }}>{ch}</span>;
        })}
      </div>
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const sc = at(f);
  const words = useContext(TiempoCtx).cap(sc.id, sc.cap).trim().split(/\s+/);
  const per = (sc.e - sc.s) / words.length;
  const wi = Math.min(words.length - 1, Math.floor((f - sc.s) / per));
  const g0 = wi - (wi % 2);
  const group = words.slice(g0, g0 + 2);
  const next = words[g0 + 2];
  const local = f - sc.s - wi * per;
  const pop = lerp(local, 0, 4, 0.85, 1, Easing.out(Easing.back(3)));
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div style={{ position: "absolute", top: 1480, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
        <div style={{ display: "flex", gap: 20 }}>
          {group.map((w, i) => {
            const isCur = g0 + i === wi;
            const key = w.includes("*");
            const t = w.replace(/\*/g, "").toUpperCase();
            const box = isCur && key;
            return (
              <span key={i} style={{ display: "inline-block", transform: isCur ? `scale(${pop}) rotate(${box ? -2 : 0}deg)` : "none", background: box ? (wi % 4 < 2 ? "#FFD23F" : "#FF3B3B") : "transparent", color: box ? (wi % 4 < 2 ? INK : "#fff") : isCur ? "#FFD23F" : "#fff", fontFamily: BODY, fontWeight: 900, fontSize: 86, padding: box ? "0 18px" : 0, borderRadius: 12, border: box ? `6px solid ${INK}` : "none", boxShadow: box ? `6px 6px 0 ${INK}` : "none", WebkitTextStroke: box ? "0" : `14px ${INK}`, paintOrder: "stroke" }}>{t}</span>
            );
          })}
        </div>
        {next && <span style={{ fontFamily: BODY, fontWeight: 900, fontSize: 40, color: "#fff", WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke", opacity: 0.85 }}>{next.replace(/\*/g, "").toUpperCase()}</span>}
      </div>
    </AbsoluteFill>
  );
};

/* =========================================================
   REWIND overlay
   ========================================================= */
const Rewind: React.FC = () => {
  const f = useCurrentFrame();
  const l = f - S.weld.s;
  if (l < 0 || l > 24) return null;
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 14 }).map((_, i) => <rect key={i} x={((i * 233 - l * 90) % 1400) - 200} y={i * 140 + 40} width={260} height={6} fill="#fff" opacity={0.6} />)}
      </svg>
      <div style={{ position: "absolute", top: 700, left: 60, fontFamily: TITLE, fontSize: 64, color: "#fff", WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke" }}>◀◀ REBOBINA</div>
    </AbsoluteFill>
  );
};

/* =========================================================
   CAMERA
   ========================================================= */
type K = [number, number, number, number];
const CAM: K[] = [
  [0, 1.05, 540, 1000], [150, 1.2, 600, 1060],
  [168, 1.25, 700, 1080], [205, 1.32, 760, 1100], [215, 1.5, 580, 1120], [250, 1.45, 600, 1110], [270, 1.3, 700, 1080], [300, 1.3, 600, 1060],
  [306, 1.35, 400, 1040], [420, 1.28, 420, 1030],
  [426, 1.28, 420, 1030], [470, 1.55, 380, 1080], [570, 1.5, 380, 1060],
  [576, 1.5, 300, 980], [650, 1.45, 330, 990], [690, 1.35, 420, 1030],
  [696, 1.3, 640, 1080], [770, 1.35, 720, 1100], [800, 1.42, 800, 1110], [870, 1.48, 760, 1120],
  [876, 1.48, 760, 1120], [960, 1.4, 760, 1110], [990, 1.38, 760, 1110],
  [996, 1.3, 840, 1230], [1060, 1.4, 820, 1260], [1090, 1.35, 760, 1250], [1140, 1.42, 700, 1250], [1170, 1.35, 700, 1220],
  [1176, 1.55, 370, 1080], [1320, 1.5, 380, 1080],
  [1326, 1.55, 380, 1040], [1470, 1.55, 380, 1060],
  [1476, 1.5, 360, 1090], [1620, 1.5, 380, 1080],
  [1800, 1.1, 540, 1010], [1950, 1.22, 540, 1040],
  [1956, 1.12, 540, 1010], [2130, 1.12, 570, 1010],
  [2136, 1.12, 560, 1010], [2280, 1.15, 600, 1020],
  [2286, 1.18, 520, 1020], [2400, 1.3, 520, 1060],
];
const camAt = (f: number) => {
  let a = CAM[0], b = CAM[CAM.length - 1];
  for (let i = 0; i < CAM.length - 1; i++) if (f >= CAM[i][0] && f <= CAM[i + 1][0]) { a = CAM[i]; b = CAM[i + 1]; break; }
  const t = a[0] === b[0] ? 1 : interpolate(f, [a[0], b[0]], [0, 1], { ...CL, easing: EIO });
  return { s: a[1] + (b[1] - a[1]) * t, x: a[2] + (b[2] - a[2]) * t, y: a[3] + (b[3] - a[3]) * t };
};

/* =========================================================
   MAIN
   ========================================================= */
export const Gallinero: React.FC<GallineroProps> = (props) => {
  useFonts();
  const p = plan(props.duraciones);
  const ctx: Ctx = {
    warp: (F) => {
      const g = p.find((x) => F < x.o + x.d) || p[p.length - 1];
      return g.s + ((F - g.o) * (g.e - g.s)) / g.d;
    },
    cap: (id, d) => (props.guion && props.guion[id] ? props.guion[id] : d),
  };
  return (
    <TiempoCtx.Provider value={ctx}>
      <Escena />
      {props.voz && p.filter((x) => props.duraciones?.[x.id]).map((x) => (
        <Sequence key={x.id} from={x.o + 4} durationInFrames={x.d - 4}>
          <Audio src={staticFile(`voz/${x.id}.mp3`)} />
        </Sequence>
      ))}
    </TiempoCtx.Provider>
  );
};

const Escena: React.FC = () => {
  const f = useCurrentFrame();
  const sc = at(f);
  const l = f - sc.s;
  const c = camAt(f);
  const drift = Math.sin(f / 45) * 6;
  const whip = sc.id !== "hook" && sc.id !== "blue" && l < 7 ? 1 - l / 7 : 0;
  const shake = (sc.id === "night" && l > 64 && l < 100) || (sc.id === "hex" && l > 120 && l < 140) ? Math.sin(f * 2.7) * 10 : 0;
  const rewind = sc.id === "weld" && l < 24;
  const filter = [whip > 0 ? `blur(${whip * 14}px)` : "", rewind ? "grayscale(0.7) contrast(1.1)" : "", "saturate(1.15)"].join(" ");
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `translateX(${whip * whip * 260 + shake}px)`, filter }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <g transform={`translate(540 ${960 + drift}) scale(${c.s}) translate(${-c.x} ${-c.y})`}>
            <Background />
            <Coop />
            <Actors />
            <Recap />
          </g>
          <Party />
          <ScreenLenses />
        </svg>
        <Portrait />
      </AbsoluteFill>
      <Rewind />
      {sc.id === "blue" && <Blueprint />}
      <FinalButtons />
      <Stickers />
      <Captions />
    </AbsoluteFill>
  );
};
