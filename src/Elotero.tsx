import React, { useEffect, useState } from "react";
import {
  AbsoluteFill,
  Sequence,
  continueRender,
  delayRender,
  interpolate,
  interpolateColors,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";

/* =========================================================
   ¿CUÁNTO GANA DE VERDAD UN ELOTERO?  (1080x1920, 30 fps)
   ========================================================= */

export const TOTAL_FRAMES = 2010;

const TITLE = "Anton, Impact, sans-serif";
const BODY = "Montserrat, Arial, sans-serif";

const C = {
  yellow: "#FFD43B",
  corn: "#FFD000",
  cornDark: "#F29100",
  husk: "#2FC24A",
  huskDark: "#3E8636",
  red: "#FF2D2D",
  green: "#12B84E",
  white: "#FFFDF6",
  ink: "#1B1B1F",
  skin: "#E8A97E",
  skinDark: "#C98A62",
};

// ---------- Fonts ----------
const useFonts = () => {
  const [handle] = useState(() => delayRender("fonts"));
  useEffect(() => {
    const anton = new FontFace("Anton", `url(${staticFile("fonts/Anton.ttf")})`);
    const mont = new FontFace("Montserrat", `url(${staticFile("fonts/Montserrat.ttf")})`, {
      weight: "100 900",
    });
    Promise.all([anton.load(), mont.load()])
      .then((fonts) => {
        fonts.forEach((f) => (document as any).fonts.add(f));
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  }, [handle]);
};

const money = (n: number) => "$" + Math.round(n).toLocaleString("en-US");

// ---------- Scene timing ----------
type Scene = { start: number; end: number; captions: string[] };
const S = {
  hook: { start: 0, end: 150 },
  twist: { start: 150, end: 270 },
  corn: { start: 270, end: 405 },
  extras: { start: 405, end: 540 },
  gas: { start: 540, end: 675 },
  cups: { start: 675, end: 810 },
  helper: { start: 810, end: 945 },
  permit: { start: 945, end: 1080 },
  night: { start: 1080, end: 1200 },
  month: { start: 1200, end: 1380 },
  cart: { start: 1380, end: 1515 },
  clock: { start: 1515, end: 1680 },
  plan: { start: 1680, end: 1890 },
  cta: { start: 1890, end: 2010 },
};

const CAPTIONS: Scene[] = [
  { ...S.hook, captions: ["Un elotero vende", "$4,200 en una noche"] },
  { ...S.twist, captions: ["pero le quedan", "menos de $2,000", "¿por qué?"] },
  { ...S.corn, captions: ["Los elotes:", "130 a $8 cada uno", "y unos se echan a perder"] },
  { ...S.extras, captions: ["Mayonesa, queso,", "chile y limón:", "$600 por noche"] },
  { ...S.gas, captions: ["El gas", "para cocerlos:", "$150"] },
  { ...S.cups, captions: ["Vasos, palitos", "y servilletas:", "otros $150"] },
  { ...S.helper, captions: ["Al ayudante", "le pagas $350"] },
  { ...S.permit, captions: ["Y el permiso", "del lugar: $100"] },
  { ...S.night, captions: ["Te quedan $1,810", "por noche…", "suena bien"] },
  { ...S.month, captions: ["pero no vendes", "todos los días:", "con lluvia trabajas 22"] },
  { ...S.cart, captions: ["Y el carrito", "también se paga:", "$1,000 al mes"] },
  { ...S.clock, captions: ["Trabajas 10 horas", "al día:", "eso da $176 la hora"] },
  { ...S.plan, captions: ["Antes de poner", "un puesto,", "haz estas cuentas"] },
  { ...S.cta, captions: ["¿Tú pondrías", "un puesto de elotes?"] },
];

// ---------- Counter keyframes ----------
type Ev = { f: number; label: string; value: number; dur: number; tone: "yellow" | "red" | "green"; delta?: number; from?: number };
const EVENTS: Ev[] = [
  { f: 15, label: "VENDE EN UNA NOCHE", value: 4200, dur: 45, tone: "yellow" },
  { f: S.twist.start + 10, label: "LE QUEDAN MENOS DE", value: 2000, dur: 30, tone: "red" },
  { f: S.corn.start, label: "TE QUEDA", value: 4200, dur: 0, tone: "yellow" },
  { f: S.corn.start + 55, label: "TE QUEDA", value: 3160, dur: 20, tone: "yellow", delta: -1040 },
  { f: S.extras.start + 55, label: "TE QUEDA", value: 2560, dur: 20, tone: "yellow", delta: -600 },
  { f: S.gas.start + 45, label: "TE QUEDA", value: 2410, dur: 20, tone: "yellow", delta: -150 },
  { f: S.cups.start + 45, label: "TE QUEDA", value: 2260, dur: 20, tone: "yellow", delta: -150 },
  { f: S.helper.start + 45, label: "TE QUEDA", value: 1910, dur: 20, tone: "yellow", delta: -350 },
  { f: S.permit.start + 40, label: "TE QUEDA", value: 1810, dur: 20, tone: "yellow", delta: -100 },
  { f: S.night.start, label: "TE QUEDA POR NOCHE", value: 1810, dur: 0, tone: "green" },
  { f: S.month.start + 110, label: "TE QUEDA AL MES", value: 39820, dur: 40, tone: "yellow" },
  { f: S.cart.start + 50, label: "TE QUEDA AL MES", value: 38820, dur: 20, tone: "yellow", delta: -1000 },
  { f: S.clock.start + 100, label: "TE PAGAS POR HORA", value: 176, dur: 30, tone: "green", from: 0 },
];

const counterState = (frame: number) => {
  let prevValue = 0;
  let cur: Ev | null = null;
  for (const e of EVENTS) {
    if (frame >= e.f) {
      if (cur) prevValue = cur.value;
      cur = e;
    }
  }
  if (!cur) return { label: "VENDE EN UNA NOCHE", value: 0, tone: "yellow" as const, sinceChange: 999 };
  if (cur.from !== undefined) prevValue = cur.from;
  const t = cur.dur === 0 ? 1 : interpolate(frame, [cur.f, cur.f + cur.dur], [0, 1], {
    extrapolateRight: "clamp",
    easing: Easing.out(Easing.cubic),
  });
  return { label: cur.label, value: prevValue + (cur.value - prevValue) * t, tone: cur.tone, sinceChange: frame - cur.f };
};

/* =========================================================
   BACKGROUND
   ========================================================= */
const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const n = interpolate(frame, [0, 1000], [0, 1], { extrapolateRight: "clamp" });
  const skyTop = interpolateColors(n, [0, 0.6, 1], ["#FF5A1F", "#FF2E7E", "#1436D9"]);
  const skyBot = interpolateColors(n, [0, 0.6, 1], ["#FFC93C", "#FF8A3D", "#2F7BFF"]);
  const wall = interpolateColors(n, [0, 1], ["#FFAE5C", "#7B4FE0"]);
  const wallLine = interpolateColors(n, [0, 1], ["#F08A2E", "#5E36C4"]);
  const side = interpolateColors(n, [0, 1], ["#F2ECE0", "#B4AEE8"]);
  const street = interpolateColors(n, [0, 1], ["#3F3F4C", "#1A1F4D"]);
  const lamp = interpolate(n, [0.5, 1], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  const bricks = [];
  for (let r = 0; r < 12; r++) {
    for (let c = 0; c < 9; c++) {
      bricks.push(
        <rect key={`${r}-${c}`} x={c * 130 + (r % 2 ? 65 : 0) - 40} y={760 + r * 56} width={122} height={48} rx={6} fill="none" stroke={wallLine} strokeWidth={4} />
      );
    }
  }
  return (
    <AbsoluteFill>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={skyTop} />
            <stop offset="1" stopColor={skyBot} />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#FFE9A8" stopOpacity={0.85 * lamp} />
            <stop offset="1" stopColor="#FFE9A8" stopOpacity={0} />
          </radialGradient>
        </defs>
        <rect width={1080} height={1920} fill="url(#sky)" />
        {/* clouds */}
        {[0, 1, 2].map((i) => {
          const x = ((i * 420 + frame * 0.6) % 1500) - 250;
          return (
            <g key={i} opacity={0.8 - lamp * 0.45} transform={`translate(${x} ${180 + i * 140})`}>
              <ellipse cx={0} cy={0} rx={110} ry={38} fill="#fff" />
              <ellipse cx={60} cy={-22} rx={70} ry={40} fill="#fff" />
            </g>
          );
        })}
        {/* stars */}
        {Array.from({ length: 26 }).map((_, i) => (
          <circle key={i} cx={(i * 197) % 1080} cy={60 + ((i * 89) % 560)} r={i % 3 === 0 ? 4 : 2.5} fill="#fff" opacity={lamp * (0.5 + 0.5 * Math.sin(frame / 9 + i))} />
        ))}
        {/* wall */}
        <rect x={0} y={740} width={1080} height={720} fill={wall} />
        {bricks}
        <rect x={0} y={728} width={1080} height={24} fill={wallLine} />
        {/* lamp post */}
        <rect x={930} y={820} width={18} height={640} fill="#2B2B33" />
        <rect x={880} y={800} width={120} height={30} rx={10} fill="#2B2B33" />
        <circle cx={940} cy={845} r={260} fill="url(#glow)" />
        <circle cx={940} cy={840} r={22} fill={interpolateColors(lamp, [0, 1], ["#9A9AA6", "#FFF1B8"])} />
        {/* sidewalk + street */}
        <rect x={0} y={1460} width={1080} height={200} fill={side} />
        <rect x={0} y={1650} width={1080} height={22} fill={C.yellow} />
        <rect x={0} y={1672} width={1080} height={248} fill={street} />
        {Array.from({ length: 6 }).map((_, i) => (
          <rect key={i} x={i * 200 + 40} y={1790} width={110} height={16} rx={8} fill="#fff" opacity={0.6} />
        ))}
      </svg>
    </AbsoluteFill>
  );
};

/* =========================================================
   CHARACTERS & PROPS (SVG)
   ========================================================= */
const Corn: React.FC<{ x: number; y: number; s?: number; r?: number; gray?: boolean }> = ({ x, y, s = 1, r = 0, gray }) => {
  const body = gray ? "#9C9789" : C.corn;
  const dot = gray ? "#7E796D" : C.cornDark;
  const leaf = gray ? "#6F7768" : C.husk;
  return (
    <g transform={`translate(${x} ${y}) rotate(${r}) scale(${s})`}>
      <rect x={-22} y={-70} width={44} height={120} rx={22} fill={body} />
      {[-52, -34, -16, 2, 20].map((yy) => [-10, 0, 10].map((xx) => <circle key={`${xx}${yy}`} cx={xx} cy={yy} r={4.2} fill={dot} opacity={0.7} />))}
      <path d="M -24 20 Q -48 60 -6 74 Q -14 40 -2 22 Z" fill={leaf} />
      <path d="M 24 20 Q 48 60 6 74 Q 14 40 2 22 Z" fill={leaf} />
      <rect x={-3} y={50} width={6} height={44} rx={3} fill="#C89B5E" />
    </g>
  );
};

const Steam: React.FC<{ x: number; y: number }> = ({ x, y }) => {
  const frame = useCurrentFrame();
  return (
    <g>
      {[0, 1, 2].map((i) => {
        const t = ((frame + i * 20) % 60) / 60;
        return (
          <path
            key={i}
            d={`M ${x + i * 40 - 40} ${y} q -18 -30 0 -60 q 18 -30 0 -60`}
            stroke="#fff"
            strokeWidth={10}
            strokeLinecap="round"
            fill="none"
            opacity={(1 - t) * 0.7}
            transform={`translate(0 ${-t * 60})`}
          />
        );
      })}
    </g>
  );
};

const Cart: React.FC<{ x: number; y: number; s?: number }> = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    {/* umbrella */}
    <defs>
      <clipPath id="umb">
        <path d="M -270 -330 Q 0 -560 270 -330 Z" />
      </clipPath>
    </defs>
    <rect x={-8} y={-380} width={16} height={330} fill="#555" />
    <g clipPath="url(#umb)">
      {Array.from({ length: 9 }).map((_, i) => (
        <rect key={i} x={-270 + i * 60} y={-600} width={60} height={300} fill={i % 2 ? C.white : C.green} />
      ))}
    </g>
    <path d="M -270 -330 Q 0 -560 270 -330" fill="none" stroke="#1F6E40" strokeWidth={8} />
    {/* pot with corn */}
    <Corn x={-150} y={-120} s={1} r={-18} />
    <Corn x={-110} y={-130} s={1} r={4} />
    <Corn x={-70} y={-118} s={1} r={20} />
    <Steam x={-110} y={-210} />
    <rect x={-210} y={-90} width={190} height={110} rx={16} fill="#B9C2CC" />
    <rect x={-210} y={-90} width={190} height={22} rx={10} fill="#D8DEE5" />
    {/* condiments */}
    <rect x={30} y={-110} width={46} height={110} rx={12} fill="#FFF8E8" stroke="#E8DCC0" strokeWidth={4} />
    <rect x={38} y={-130} width={30} height={26} rx={6} fill="#3B7BD6" />
    <rect x={90} y={-100} width={42} height={100} rx={12} fill={C.red} />
    <rect x={98} y={-118} width={26} height={22} rx={6} fill="#B0261C" />
    <ellipse cx={190} cy={-10} rx={60} ry={24} fill="#F4F0E4" />
    <ellipse cx={190} cy={-22} rx={50} ry={16} fill="#FFF7D6" />
    {/* body */}
    <rect x={-250} y={0} width={500} height={250} rx={26} fill={C.white} />
    <rect x={-250} y={0} width={500} height={34} rx={14} fill="#E6DFCC" />
    <rect x={-210} y={60} width={420} height={140} rx={18} fill={C.green} />
    <text x={0} y={128} textAnchor="middle" fontFamily={TITLE} fontSize={70} fill={C.yellow}>ELOTES</text>
    <text x={0} y={185} textAnchor="middle" fontFamily={BODY} fontWeight={800} fontSize={40} fill="#fff">Y ESQUITES $35</text>
    {/* wheels */}
    {[-160, 160].map((wx) => (
      <g key={wx}>
        <circle cx={wx} cy={270} r={58} fill="#2A2A30" />
        <circle cx={wx} cy={270} r={22} fill="#9C9CA6" />
      </g>
    ))}
  </g>
);

const Person: React.FC<{ x: number; y: number; s?: number; color: string; seller?: boolean; flip?: boolean; bob?: number }> = ({
  x, y, s = 1, color, seller, flip, bob = 0,
}) => {
  const frame = useCurrentFrame();
  const dy = Math.sin((frame + bob * 13) / 7) * 4;
  return (
    <g transform={`translate(${x} ${y + dy}) scale(${flip ? -s : s} ${s})`}>
      <rect x={-34} y={-90} width={26} height={90} rx={12} fill="#2C2C3A" />
      <rect x={8} y={-90} width={26} height={90} rx={12} fill="#2C2C3A" />
      <rect x={-56} y={-250} width={112} height={180} rx={50} fill={color} />
      {seller && <rect x={-38} y={-210} width={76} height={130} rx={18} fill="#fff" opacity={0.92} />}
      <circle cx={0} cy={-300} r={52} fill={C.skin} />
      {seller ? (
        <>
          <path d="M -56 -318 Q 0 -380 56 -318 Z" fill={C.red} />
          <rect x={-10} y={-330} width={86} height={16} rx={8} fill={C.red} />
          <circle cx={-16} cy={-296} r={6} fill={C.ink} />
          <circle cx={18} cy={-296} r={6} fill={C.ink} />
          <path d="M -14 -272 Q 2 -260 18 -272" stroke={C.ink} strokeWidth={5} fill="none" strokeLinecap="round" />
        </>
      ) : (
        <path d="M -52 -310 Q 0 -372 52 -310 Q 30 -330 0 -332 Q -30 -330 -52 -310 Z" fill="#3A2A22" />
      )}
    </g>
  );
};

/* =========================================================
   UI: COUNTER BADGE, CAPTIONS, CARD
   ========================================================= */
const Badge: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const st = counterState(frame);
  const pop = spring({ frame: st.sinceChange, fps, config: { damping: 9, stiffness: 180 } });
  const scale = st.sinceChange < 40 ? 0.9 + 0.1 * pop : 1;
  const valueColor = st.tone === "red" ? "#FF6B5E" : st.tone === "green" ? "#6BE38F" : C.yellow;
  const delta = EVENTS.filter((e) => e.delta && frame >= e.f && frame < e.f + 45).pop();
  const opacity = interpolate(frame, [S.plan.start, S.plan.start + 15], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity }}>
      <div
        style={{
          marginTop: 120,
          background: "#141418",
          borderRadius: 34,
          padding: "18px 54px 10px",
          textAlign: "center",
          transform: `scale(${scale})`,
          boxShadow: "0 14px 0 rgba(0,0,0,0.25)",
        }}
      >
        <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 34, color: "#fff", letterSpacing: 2 }}>{st.label}</div>
        <div style={{ fontFamily: TITLE, fontSize: 150, lineHeight: 1.05, color: valueColor }}>{money(st.value)}</div>
      </div>
      {delta && (
        <div
          style={{
            position: "absolute",
            top: 372 - interpolate(frame - delta.f, [0, 45], [0, 24]),
            right: 70,
            fontFamily: TITLE,
            fontSize: 90,
            color: "#FF4D40",
            WebkitTextStroke: "8px #141418",
            paintOrder: "stroke",
            opacity: interpolate(frame - delta.f, [0, 8, 35, 45], [0, 1, 1, 0]),
          }}
        >
          -{money(Math.abs(delta.delta!))}
        </div>
      )}
    </AbsoluteFill>
  );
};

const Captions: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sc = CAPTIONS.find((c) => frame >= c.start && frame < c.end);
  if (!sc) return null;
  const len = (sc.end - sc.start) / sc.captions.length;
  const idx = Math.min(sc.captions.length - 1, Math.floor((frame - sc.start) / len));
  const local = frame - sc.start - idx * len;
  const text = sc.captions[idx];
  const pop = spring({ frame: local, fps, config: { damping: 12, stiffness: 200 } });
  const top = frame >= S.plan.start ? 150 : 520;
  return (
    <AbsoluteFill style={{ alignItems: "center" }}>
      <div
        style={{
          position: "absolute",
          top,
          width: 960,
          textAlign: "center",
          fontFamily: BODY,
          fontWeight: 900,
          fontSize: 72,
          lineHeight: 1.1,
          color: "#fff",
          WebkitTextStroke: "14px #141418",
          paintOrder: "stroke",
          transform: `scale(${0.7 + 0.3 * pop})`,
        }}
      >
        {text.split(" ").map((w, i) => (
          <span key={i} style={{ color: /\$|\d/.test(w) ? C.yellow : "#fff" }}>
            {w}{" "}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};

const useEnter = (dur: number) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const inn = spring({ frame, fps, config: { damping: 13, stiffness: 140 } });
  const out = interpolate(frame, [dur - 10, dur], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return { scale: 0.75 + 0.25 * inn, opacity: Math.min(inn * 1.4, 1) * out };
};

const Card: React.FC<{ dur: number; children: React.ReactNode; tag?: string; tagColor?: string; h?: number }> = ({
  dur, children, tag, tagColor = C.red, h = 640,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { scale, opacity } = useEnter(dur);
  const tagPop = spring({ frame: frame - 30, fps, config: { damping: 10, stiffness: 160 } });
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity }}>
      <div
        style={{
          position: "absolute",
          top: 700,
          width: 900,
          height: h,
          background: "#FFFFFF",
          borderRadius: 48,
          boxShadow: "0 24px 0 rgba(0,0,0,0.18)",
          transform: `scale(${scale})`,
          overflow: "hidden",
        }}
      >
        <svg width={900} height={h} viewBox={`0 0 900 ${h}`}>
          {children}
        </svg>
      </div>
      {tag && (
        <div
          style={{
            position: "absolute",
            top: 700 + h - 50,
            background: tagColor,
            color: "#fff",
            fontFamily: TITLE,
            fontSize: 64,
            padding: "6px 40px",
            borderRadius: 24,
            transform: `scale(${tagPop}) rotate(-3deg)`,
            border: "6px solid #141418",
          }}
        >
          {tag}
        </div>
      )}
    </AbsoluteFill>
  );
};

/* =========================================================
   SCENES
   ========================================================= */
const COLORS = ["#E86A4A", "#4A90D9", "#F2B33D", "#8E5BD0", "#3FB58A", "#E85A8C"];

const StreetScene: React.FC<{ dur: number; walkIn?: boolean }> = ({ dur, walkIn }) => {
  const frame = useCurrentFrame();
  const { opacity } = useEnter(dur);
  return (
    <AbsoluteFill style={{ opacity }}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920">
        <Person x={560} y={1330} s={1.05} color="#2E7D5B" seller />
        <Cart x={460} y={1280} s={1.05} />
        {COLORS.slice(0, 5).map((c, i) => {
          const tx = walkIn ? interpolate(frame, [0, 40 + i * 8], [500, 0], { extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) }) : 0;
          return <Person key={i} x={800 + i * 56 + tx} y={1640 + (i % 2) * 14} s={0.75} color={c} bob={i} />;
        })}
      </svg>
    </AbsoluteFill>
  );
};

const CornScene: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const items = [];
  for (let i = 0; i < 130; i++) {
    const col = i % 13;
    const row = Math.floor(i / 13);
    const appear = interpolate(frame, [i * 0.25, i * 0.25 + 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const gray = i >= 120 && frame > 70;
    items.push(<Corn key={i} x={78 + col * 62} y={70 + row * 50} s={0.4 * appear} r={-90} gray={gray} />);
  }
  const stamp = interpolate(frame, [70, 80], [2, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <Card dur={dur} tag="130 × $8 = $1,040">
      {items}
      {frame > 70 && (
        <g transform={`translate(690 500) scale(${stamp}) rotate(-8)`}>
          <rect x={-150} y={-42} width={300} height={84} rx={14} fill="none" stroke={C.red} strokeWidth={8} />
          <text x={0} y={24} textAnchor="middle" fontFamily={TITLE} fontSize={64} fill={C.red}>MERMA</text>
        </g>
      )}
    </Card>
  );
};

const Pop: React.FC<{ delay: number; x: number; y: number; children: React.ReactNode }> = ({ delay, x, y, children }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 9, stiffness: 170 } });
  return <g transform={`translate(${x} ${y}) scale(${s})`}>{children}</g>;
};

const Label: React.FC<{ x: number; y: number; text: string; size?: number }> = ({ x, y, text, size = 40 }) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={BODY} fontWeight={800} fontSize={size} fill={C.ink}>{text}</text>
);

const ExtrasScene: React.FC<{ dur: number }> = ({ dur }) => (
  <Card dur={dur} tag="-$600 POR NOCHE">
    <Pop delay={4} x={160} y={300}>
      <rect x={-70} y={-120} width={140} height={200} rx={34} fill="#FFF8E8" stroke="#E3D5B5" strokeWidth={6} />
      <rect x={-50} y={-160} width={100} height={50} rx={12} fill="#3B7BD6" />
      <rect x={-56} y={-50} width={112} height={60} rx={10} fill="#3B7BD6" />
      <text x={0} y={-8} textAnchor="middle" fontFamily={TITLE} fontSize={34} fill="#fff">MAYO</text>
    </Pop>
    <Pop delay={10} x={360} y={330}>
      <ellipse cx={0} cy={30} rx={100} ry={40} fill="#E9E2CF" />
      <ellipse cx={0} cy={0} rx={90} ry={36} fill="#FFF6CC" />
      {[-40, -10, 25, 50, -25, 10].map((dx, i) => (
        <rect key={i} x={dx} y={-20 + (i % 3) * 8} width={18} height={12} rx={3} fill="#F3E7A8" stroke="#D9C97A" strokeWidth={2} />
      ))}
    </Pop>
    <Pop delay={16} x={560} y={300}>
      <rect x={-50} y={-110} width={100} height={190} rx={28} fill={C.red} />
      <rect x={-30} y={-150} width={60} height={50} rx={12} fill="#9E2218" />
      <path d="M -26 -40 q 26 -40 52 0 q -26 60 -52 0 Z" fill="#FFD3C9" opacity={0.6} />
    </Pop>
    <Pop delay={22} x={750} y={320}>
      <circle cx={-30} cy={0} r={58} fill="#7BC043" />
      <circle cx={-30} cy={0} r={44} fill="#B6E07D" />
      <circle cx={40} cy={30} r={50} fill="#7BC043" />
      <circle cx={40} cy={30} r={36} fill="#B6E07D" />
    </Pop>
    <Label x={160} y={470} text="Mayonesa" />
    <Label x={360} y={470} text="Queso" />
    <Label x={560} y={470} text="Chile" />
    <Label x={750} y={470} text="Limón" />
  </Card>
);

const GasScene: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const flick = 1 + Math.sin(frame / 3) * 0.08;
  return (
    <Card dur={dur} tag="GAS -$150">
      <Pop delay={4} x={330} y={330}>
        <rect x={-110} y={-170} width={220} height={320} rx={90} fill="#3E7CC7" />
        <rect x={-50} y={-215} width={100} height={60} rx={14} fill="#2E5F9C" />
        <rect x={-110} y={-30} width={220} height={40} fill="#2E5F9C" />
        <text x={0} y={-60} textAnchor="middle" fontFamily={TITLE} fontSize={56} fill="#fff">GAS</text>
      </Pop>
      <Pop delay={12} x={630} y={330}>
        <rect x={-120} y={-150} width={240} height={150} rx={20} fill="#B9C2CC" />
        <rect x={-130} y={-160} width={260} height={30} rx={10} fill="#D8DEE5" />
        <g transform={`translate(0 40) scale(1 ${flick})`}>
          <path d="M -60 40 Q -40 -40 0 -10 Q 30 -70 60 40 Z" fill="#FF8A2B" />
          <path d="M -30 40 Q -15 -10 0 10 Q 15 -20 30 40 Z" fill="#FFD43B" />
        </g>
        <rect x={-100} y={80} width={200} height={20} rx={10} fill="#555" />
      </Pop>
    </Card>
  );
};

const CupsScene: React.FC<{ dur: number }> = ({ dur }) => (
  <Card dur={dur} tag="-$150 MÁS">
    {[0, 1, 2, 3].map((i) => (
      <Pop key={i} delay={4 + i * 5} x={220} y={470 - i * 70}>
        <path d="M -80 -60 L 80 -60 L 62 60 L -62 60 Z" fill="#FFFFFF" stroke="#D5CFC0" strokeWidth={5} />
        <rect x={-74} y={-30} width={148} height={26} fill={C.red} />
      </Pop>
    ))}
    {Array.from({ length: 9 }).map((_, i) => (
      <Pop key={i} delay={14 + i * 2} x={400 + i * 22} y={330}>
        <rect x={-6} y={-150} width={12} height={300} rx={6} fill="#D4A15E" transform={`rotate(${(i - 4) * 4})`} />
      </Pop>
    ))}
    <Pop delay={26} x={740} y={360}>
      <rect x={-90} y={-100} width={180} height={200} rx={16} fill="#FFFFFF" stroke="#D5CFC0" strokeWidth={5} />
      <rect x={-90} y={-60} width={180} height={12} fill="#E3DDCD" />
      <rect x={-90} y={-10} width={180} height={12} fill="#E3DDCD" />
    </Pop>
    <Label x={220} y={590} text="Vasos" />
    <Label x={488} y={590} text="Palitos" />
    <Label x={740} y={590} text="Servilletas" />
  </Card>
);

const HelperScene: React.FC<{ dur: number }> = ({ dur }) => (
  <Card dur={dur} tag="AYUDANTE -$350">
    <Pop delay={4} x={300} y={600}>
      <Person x={0} y={0} s={1.3} color="#2E7D5B" seller />
    </Pop>
    <Pop delay={14} x={600} y={600}>
      <Person x={0} y={0} s={1.3} color="#4A90D9" seller />
    </Pop>
    <Pop delay={26} x={600} y={110}>
      <rect x={-90} y={-46} width={180} height={92} rx={18} fill={C.green} />
      <text x={0} y={22} textAnchor="middle" fontFamily={TITLE} fontSize={64} fill="#fff">$350</text>
    </Pop>
  </Card>
);

const PermitScene: React.FC<{ dur: number }> = ({ dur }) => (
  <Card dur={dur} tag="PERMISO -$100" h={560}>
    <Pop delay={4} x={450} y={280}>
      <rect x={-260} y={-190} width={520} height={380} rx={24} fill="#FFF6D8" stroke="#C9B37A" strokeWidth={8} />
      <text x={0} y={-90} textAnchor="middle" fontFamily={TITLE} fontSize={78} fill={C.ink}>PERMISO</text>
      <rect x={-200} y={-50} width={400} height={16} rx={8} fill="#D9CBA0" />
      <rect x={-200} y={-10} width={340} height={16} rx={8} fill="#D9CBA0" />
      <rect x={-200} y={30} width={380} height={16} rx={8} fill="#D9CBA0" />
      <circle cx={150} cy={110} r={56} fill="none" stroke={C.red} strokeWidth={8} />
      <text x={150} y={124} textAnchor="middle" fontFamily={TITLE} fontSize={40} fill={C.red}>OK</text>
    </Pop>
  </Card>
);

const NightScene: React.FC<{ dur: number }> = ({ dur }) => <StreetScene dur={dur} />;

const MonthScene: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const rainy = [4, 11, 15, 22];
  const cells = [];
  for (let i = 0; i < 26; i++) {
    const col = i % 7;
    const row = Math.floor(i / 7);
    const appear = interpolate(frame, [i * 1.2, i * 1.2 + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
    const isRain = rainy.includes(i) && frame > 50;
    const x = 70 + col * 112;
    const y = 120 + row * 118;
    cells.push(
      <g key={i} opacity={appear}>
        <rect x={x} y={y} width={96} height={100} rx={14} fill={isRain ? "#D9DCE6" : "#FFE7A3"} stroke="#141418" strokeWidth={4} />
        <text x={x + 48} y={y + 62} textAnchor="middle" fontFamily={BODY} fontWeight={800} fontSize={36} fill={C.ink}>{i + 1}</text>
        {isRain && (
          <g>
            <ellipse cx={x + 48} cy={y + 40} rx={34} ry={18} fill="#7C8598" />
            <path d={`M ${x + 18} ${y + 18} L ${x + 78} ${y + 82} M ${x + 78} ${y + 18} L ${x + 18} ${y + 82}`} stroke={C.red} strokeWidth={10} strokeLinecap="round" />
          </g>
        )}
      </g>
    );
  }
  return (
    <Card dur={dur} tag="22 DÍAS DE VENTA" tagColor={C.green}>
      {cells}
    </Card>
  );
};

const CartScene: React.FC<{ dur: number }> = ({ dur }) => (
  <Card dur={dur} tag="$24,000 ÷ 24 MESES">
    <g transform="translate(450 420) scale(0.62)">
      <Cart x={0} y={0} />
    </g>
  </Card>
);

const ClockScene: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const angle = interpolate(frame, [0, 90], [0, 300], { extrapolateRight: "clamp", easing: Easing.inOut(Easing.cubic) });
  const tasks = ["Comprar elotes", "Cocerlos", "Vender"];
  return (
    <Card dur={dur} tag="10 HORAS AL DÍA" tagColor={C.green}>
      <g transform="translate(280 320)">
        <circle r={200} fill="#fff" stroke="#141418" strokeWidth={12} />
        {Array.from({ length: 12 }).map((_, i) => (
          <rect key={i} x={-5} y={-188} width={10} height={30} rx={4} fill="#141418" transform={`rotate(${i * 30})`} />
        ))}
        <path d={`M 0 0 L 0 -190 A 190 190 0 ${angle > 180 ? 1 : 0} 1 ${190 * Math.sin((angle * Math.PI) / 180)} ${-190 * Math.cos((angle * Math.PI) / 180)} Z`} fill={C.yellow} opacity={0.55} />
        <rect x={-8} y={-160} width={16} height={160} rx={8} fill={C.red} transform={`rotate(${angle})`} />
        <circle r={18} fill="#141418" />
      </g>
      {tasks.map((t, i) => (
        <Pop key={i} delay={20 + i * 18} x={680} y={170 + i * 150}>
          <rect x={-170} y={-50} width={340} height={100} rx={50} fill={[C.corn, "#B9C2CC", C.green][i]} stroke="#141418" strokeWidth={5} />
          <text x={0} y={14} textAnchor="middle" fontFamily={BODY} fontWeight={900} fontSize={38} fill={C.ink}>{t}</text>
        </Pop>
      ))}
    </Card>
  );
};

const PlanScene: React.FC<{ dur: number }> = ({ dur }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { scale, opacity } = useEnter(dur);
  const items = ["Lo que vendes", "Lo que gastas cada noche", "Lo que pagas aunque no abras", "Tu tiempo"];
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity }}>
      <div
        style={{
          position: "absolute",
          top: 420,
          width: 900,
          background: "#FFFDF6",
          borderRadius: 40,
          padding: "50px 60px",
          boxShadow: "0 24px 0 rgba(0,0,0,0.18)",
          transform: `scale(${scale})`,
        }}
      >
        <div style={{ fontFamily: TITLE, fontSize: 84, color: C.ink, marginBottom: 30 }}>TU PLAN EN UNA HOJA</div>
        {items.map((t, i) => {
          const on = frame > 30 + i * 30;
          const s = spring({ frame: frame - (30 + i * 30), fps, config: { damping: 9 } });
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", marginBottom: 30 }}>
              <div style={{ width: 70, height: 70, borderRadius: 14, border: "6px solid #141418", background: on ? C.green : "#fff", display: "flex", alignItems: "center", justifyContent: "center", marginRight: 30 }}>
                {on && <span style={{ color: "#fff", fontSize: 54, fontFamily: BODY, fontWeight: 900, transform: `scale(${s})` }}>✓</span>}
              </div>
              <div style={{ fontFamily: BODY, fontWeight: 800, fontSize: 48, color: C.ink }}>{t}</div>
            </div>
          );
        })}
        <div style={{ display: "flex", gap: 24, marginTop: 20, opacity: interpolate(frame, [150, 165], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" }) }}>
          <div style={{ flex: 1, background: C.yellow, borderRadius: 20, padding: "16px 10px", textAlign: "center", fontFamily: TITLE, fontSize: 48, color: C.ink, border: "5px solid #141418" }}>SOBRA → NEGOCIO</div>
          <div style={{ flex: 1, background: "#141418", borderRadius: 20, padding: "16px 10px", textAlign: "center", fontFamily: TITLE, fontSize: 48, color: "#fff" }}>NO → AUTOEMPLEO</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

const CtaScene: React.FC<{ dur: number }> = ({ dur }) => <StreetScene dur={dur} walkIn />;

/* =========================================================
   MAIN
   ========================================================= */

export const Elotero: React.FC = () => {
  useFonts();
  const d = (k: keyof typeof S) => S[k].end - S[k].start;
  return (
    <AbsoluteFill style={{ background: "#000", filter: "saturate(1.25) contrast(1.06)" }}>
      <Background />
      <Sequence from={S.hook.start} durationInFrames={d("hook") + d("twist")}><StreetScene dur={d("hook") + d("twist")} walkIn /></Sequence>
      <Sequence from={S.corn.start} durationInFrames={d("corn")}><CornScene dur={d("corn")} /></Sequence>
      <Sequence from={S.extras.start} durationInFrames={d("extras")}><ExtrasScene dur={d("extras")} /></Sequence>
      <Sequence from={S.gas.start} durationInFrames={d("gas")}><GasScene dur={d("gas")} /></Sequence>
      <Sequence from={S.cups.start} durationInFrames={d("cups")}><CupsScene dur={d("cups")} /></Sequence>
      <Sequence from={S.helper.start} durationInFrames={d("helper")}><HelperScene dur={d("helper")} /></Sequence>
      <Sequence from={S.permit.start} durationInFrames={d("permit")}><PermitScene dur={d("permit")} /></Sequence>
      <Sequence from={S.night.start} durationInFrames={d("night")}><NightScene dur={d("night")} /></Sequence>
      <Sequence from={S.month.start} durationInFrames={d("month")}><MonthScene dur={d("month")} /></Sequence>
      <Sequence from={S.cart.start} durationInFrames={d("cart")}><CartScene dur={d("cart")} /></Sequence>
      <Sequence from={S.clock.start} durationInFrames={d("clock")}><ClockScene dur={d("clock")} /></Sequence>
      <Sequence from={S.plan.start} durationInFrames={d("plan")}><PlanScene dur={d("plan")} /></Sequence>
      <Sequence from={S.cta.start} durationInFrames={d("cta")}><CtaScene dur={d("cta")} /></Sequence>
      <Badge />
      <Captions />
    </AbsoluteFill>
  );
};
