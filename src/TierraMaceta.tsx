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

export type TierraMacetaProps = {
  guion?: Record<string, string>;
  duraciones?: Record<string, number>;
  voz?: boolean;
};

type Ctx = { warp: (f: number) => number; cap: (id: string, def: string) => string };
const TiempoCtx = createContext<Ctx>({ warp: (f) => f, cap: (_id, d) => d });
const useCurrentFrame = () => useContext(TiempoCtx).warp(useRawFrame());

export const TOTAL_FRAMES = 2100;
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
      .then((fs) => {
        fs.forEach((x) => (document as any).fonts.add(x));
        continueRender(h);
      })
      .catch(() => continueRender(h));
  }, [h]);
};

const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };
const EIO = Easing.inOut(Easing.cubic);
const lerp = (f: number, a: number, b: number, from = 0, to = 1, ease = EIO) =>
  interpolate(f, [a, b], [from, to], { ...CL, easing: ease });
const bounceIn = (l: number, start: number, dur = 10) =>
  lerp(l, start, start + dur, 0, 1, Easing.out(Easing.back(2.2)));

/* ---------------- TIMELINE ---------------- */
type Stk = { at: number; text: string; color: string; dur?: number };
type Sc = { id: string; s: number; e: number; cap: string; stickers: Stk[] };

const SC: Sc[] = [
  { id: "hook", s: 0, e: 150, cap: "¿Agarraste tierra del *patio* para tu maceta... y ya te sientes *botánico*?", stickers: [{ at: 14, text: "¿TIERRA DE PATIO\nEN MACETA?", color: "#FFD23F" }] },
  { id: "cement", s: 150, e: 300, cap: "¡Error! Al primer riego esa tierra se *compacta*... ¡y queda dura como *cemento*!", stickers: [{ at: 10, text: "¡DURA COMO\nCEMENTO!", color: "#FF3B3B" }] },
  { id: "miners", s: 300, e: 450, cap: "Pobres raíces: intentan crecer con *casco* y pico... pero ni *respirar* pueden.", stickers: [{ at: 12, text: "¡NO PUEDEN\nRESPIRAR!", color: "#FF8A1F" }] },
  { id: "drown", s: 450, e: 600, cap: "Y luego le echas *agua*... como no drena, se hace un *pantano* y se pudren.", stickers: [{ at: 12, text: "¡SE AHOGAN\nY SE PUDREN!", color: "#4FC3F7" }] },
  { id: "bugs", s: 600, e: 750, cap: "¡Pero aguas! Además metiste *plagas*, hongos y hasta *lombrices* de contrabando.", stickers: [{ at: 12, text: "¡PLAGAS DE\nCONTRABANDO!", color: "#9BE15D" }] },
  { id: "rewind", s: 750, e: 870, cap: "¡Rebobina! En maceta no usas tierra... usas *sustrato*.", stickers: [{ at: 26, text: "USA\nSUSTRATO", color: "#FFD23F" }] },
  { id: "base", s: 870, e: 1020, cap: "Primero: una base *ligera*, como fibra de *coco* o tierra preparada.", stickers: [{ at: 10, text: "1. BASE\nLIGERA", color: "#FFFFFF" }] },
  { id: "drain", s: 1020, e: 1170, cap: "Segundo: algo que dé *aire*, como *perlita* o tezontle molido.", stickers: [{ at: 10, text: "2. PERLITA O\nTEZONTLE", color: "#4FC3F7" }] },
  { id: "food", s: 1170, e: 1320, cap: "Y tercero: *comida* de verdad... ponle humus de *lombriz*.", stickers: [{ at: 10, text: "3. HUMUS DE\nLOMBRIZ", color: "#9BE15D" }] },
  { id: "holes", s: 1320, e: 1470, cap: "Y ojo, lo que nadie checa: ¡que la maceta tenga *hoyos* abajo!", stickers: [{ at: 10, text: "¡HOYOS DE\nDRENAJE!", color: "#FFD23F" }] },
  { id: "party", s: 1470, e: 1620, cap: "¡*Felicidades*! Ahora el agua *drena* y tus raíces respiran felices.", stickers: [{ at: 8, text: "¡FELICIDADES!", color: "#2ECC71" }] },
  { id: "recap", s: 1620, e: 1800, cap: "Base *ligera*, perlita o *tezontle*, humus y buen *drenaje*.", stickers: [{ at: 6, text: "TU SUSTRATO\nPERFECTO", color: "#FFFFFF" }] },
  { id: "final", s: 1800, e: 1950, cap: "Y tú... ¿tienes una *maceta*, o un bloque de *concreto*?", stickers: [] },
  { id: "cta", s: 1950, e: 2100, cap: "¡Dime en los *comentarios* cuántas plantas se te han *muerto* así!", stickers: [{ at: 6, text: "¿CUÁNTAS SE\nTE MURIERON?", color: "#FFD23F" }] },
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

/* ---------------- VISUAL HELPERS ---------------- */
const Bubble: React.FC<{ x: number; y: number; text: string; l: number; c?: string }> = ({ x, y, text, l, c = "#fff" }) => {
  if (l < 0) return null;
  const s = bounceIn(l, 0, 8);
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-4)`}>
      <rect x={-text.length * 13 - 22} y={-36} width={text.length * 26 + 44} height={64} rx={20} fill={c} stroke={INK} strokeWidth={5} />
      <text x={0} y={12} textAnchor="middle" fontFamily={TITLE} fontSize={36} fill={INK}>{text}</text>
    </g>
  );
};

/* ---------------- BACKGROUND ---------------- */
const Background: React.FC = () => {
  const f = useCurrentFrame();
  const id = at(f).id;
  const bad = ["cement", "miners", "drown", "bugs"].includes(id);
  const top = bad ? "#7C8AA6" : "#45B4FF";
  const low = bad ? "#CBD5E1" : "#BDE8FF";

  return (
    <g>
      <defs>
        <linearGradient id="skyM" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={top} />
          <stop offset="1" stopColor={low} />
        </linearGradient>
      </defs>
      <rect x={-300} y={-300} width={1680} height={2400} fill="url(#skyM)" />
      {/* Sol */}
      <g transform={`translate(150 180) rotate(${f * 0.7})`} opacity={bad ? 0.35 : 1}>
        {Array.from({ length: 10 }).map((_, i) => (
          <rect key={i} x={-8} y={-92} width={16} height={28} rx={6} fill="#FFC107" stroke={INK} strokeWidth={4} transform={`rotate(${i * 36})`} />
        ))}
        <circle r={54} fill="#FFD23F" stroke={INK} strokeWidth={SW} />
      </g>
      {/* Nubes */}
      {[0, 1].map((i) => {
        const x = ((i * 580 + f * 0.8) % 1500) - 250;
        return (
          <g key={i} transform={`translate(${x} ${120 + i * 110})`}>
            <path d="M0 40 Q 10 0 60 10 Q 90 -25 140 5 Q 190 0 190 40 Z" fill="#fff" stroke={INK} strokeWidth={5} />
          </g>
        );
      })}
      {/* Mesa de madera / patio */}
      <rect x={-300} y={1220} width={1680} height={800} fill="#C98B4E" stroke={INK} strokeWidth={SW} />
      <rect x={-300} y={1220} width={1680} height={36} fill="#A86C35" stroke={INK} strokeWidth={5} />
    </g>
  );
};

/* ---------------- MACETA + PLANTA + CHISTES ---------------- */
const PotWorld: React.FC = () => {
  const f = useCurrentFrame();
  const sc = at(f);
  const id = sc.id;
  const l = f - sc.s;

  const isBad = ["cement", "miners", "drown", "bugs"].includes(id);
  const isCement = id === "cement" || id === "miners" || id === "drown" || id === "bugs";
  const isGood = ["base", "drain", "food", "holes", "party", "recap", "final", "cta"].includes(id);

  // Color del suelo dentro de la maceta
  const soilColor = isCement
    ? interpolateColors(id === "cement" ? lerp(l, 25, 55) : 1, [0, 1], ["#8B5A2B", "#8E969E"])
    : isGood
    ? "#4E342E"
    : "#8B5A2B";

  // Elevación de la maceta para ver los hoyos en "holes"
  const liftY = id === "holes" ? -lerp(l, 15, 35, 0, 130) : 0;

  // Marchitez de la planta
  const droop = isBad ? 28 + Math.sin(f / 8) * 4 : 0;
  const plantColor = isBad ? "#9E9D24" : "#2ECC71";
  const happyBounce = ["party", "cta"].includes(id) ? -Math.abs(Math.sin(f / 5)) * 18 : 0;

  return (
    <g transform={`translate(540 ${1230 + liftY})`}>
      {/* Planta arriba de la maceta */}
      <g transform={`translate(0 ${-360 + happyBounce})`}>
        {/* Tallo */}
        <path
          d={`M 0 0 Q ${droop} -110 ${droop * 1.4} -210`}
          stroke="#27AE60"
          strokeWidth={18}
          strokeLinecap="round"
          fill="none"
        />
        <path
          d={`M 0 0 Q ${droop} -110 ${droop * 1.4} -210`}
          stroke={INK}
          strokeWidth={24}
          strokeLinecap="round"
          fill="none"
          opacity={0.18}
        />
        {/* Hojas */}
        <g transform={`translate(${droop * 0.7} -100) rotate(${droop * 1.3})`}>
          <ellipse cx={-65} cy={0} rx={65} ry={28} fill={plantColor} stroke={INK} strokeWidth={SW} transform="rotate(-20 -65 0)" />
          <ellipse cx={65} cy={-10} rx={65} ry={28} fill={plantColor} stroke={INK} strokeWidth={SW} transform="rotate(20 65 -10)" />
        </g>
        {/* Flor / Carita */}
        <g transform={`translate(${droop * 1.4} -220)`}>
          {["party", "recap", "final", "cta"].includes(id) &&
            Array.from({ length: 8 }).map((_, i) => (
              <circle
                key={i}
                cx={Math.cos((i * Math.PI) / 4) * 58}
                cy={Math.sin((i * Math.PI) / 4) * 58}
                r={26}
                fill="#FFD23F"
                stroke={INK}
                strokeWidth={5}
              />
            ))}
          <circle r={46} fill={isBad ? "#C5E1A5" : "#43D16A"} stroke={INK} strokeWidth={SW} />
          {/* Ojos / Lentes */}
          {["hook", "party", "recap", "cta"].includes(id) ? (
            <g>
              <rect x={-36} y={-16} width={30} height={20} rx={5} fill="#1A1A22" />
              <rect x={6} y={-16} width={30} height={20} rx={5} fill="#1A1A22" />
              <line x1={-6} y1={-8} x2={6} y2={-8} stroke="#1A1A22" strokeWidth={5} />
              <path d="M -16 14 Q 0 28 16 14" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
            </g>
          ) : isBad ? (
            <g>
              <path d="M -24 -14 l 12 12 M -12 -14 l -12 12" stroke={INK} strokeWidth={5} />
              <path d="M 12 -14 l 12 12 M 24 -14 l -12 12" stroke={INK} strokeWidth={5} />
              <path d="M -16 20 Q 0 6 16 20" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <circle cx={-16} cy={-8} r={6} fill={INK} />
              <circle cx={16} cy={-8} r={6} fill={INK} />
              <path d="M -14 14 Q 0 26 14 14" stroke={INK} strokeWidth={5} fill="none" strokeLinecap="round" />
            </g>
          )}
        </g>
      </g>

      {/* Cuerpo de la maceta (corte transversal para ver el interior) */}
      <path d="M -220 -360 L 220 -360 L 165 0 L -165 0 Z" fill="#D96B38" stroke={INK} strokeWidth={SW} strokeLinejoin="round" />
      {/* Interior (tierra / sustrato) */}
      <path d="M -195 -340 L 195 -340 L 145 -22 L -145 -22 Z" fill={soilColor} stroke={INK} strokeWidth={5} />

      {/* Grietas de cemento en "cement" */}
      {isCement && (
        <g stroke="#4B5563" strokeWidth={5} fill="none" opacity={id === "cement" ? lerp(l, 35, 60) : 0.8}>
          <path d="M -120 -330 L -90 -240 L -130 -180" />
          <path d="M 110 -320 L 80 -210 L 115 -140" />
          <path d="M -20 -260 L 30 -220 L 0 -150" />
        </g>
      )}

      {/* Raíces */}
      <g stroke="#E6C9A2" strokeWidth={11} fill="none" strokeLinecap="round">
        <path d="M 0 -340 Q -40 -260 -80 -200" />
        <path d="M 0 -340 Q 10 -240 -10 -150" />
        <path d="M 0 -340 Q 50 -250 85 -190" />
      </g>

      {/* CHISTE 1: Raíces con casco de minero y pico en "miners" */}
      {id === "miners" && (
        <g>
          {[-80, 85].map((rx, i) => {
            const swing = Math.sin(f / 2.5 + i * 2) * 28;
            return (
              <g key={i} transform={`translate(${rx} -195)`}>
                {/* Casco amarillo */}
                <path d="M -26 0 A 26 24 0 0 1 26 0 Z" fill="#FFD23F" stroke={INK} strokeWidth={4} />
                <rect x={-32} y={-2} width={64} height={8} rx={4} fill="#FFC107" stroke={INK} strokeWidth={3} />
                {/* Pico */}
                <g transform={`translate(24 10) rotate(${swing})`}>
                  <line x1={0} y1={0} x2={0} y2={42} stroke="#8B5A2B" strokeWidth={6} />
                  <path d="M -22 4 Q 0 -10 22 4" stroke="#94A3B8" strokeWidth={8} fill="none" strokeLinecap="round" />
                </g>
              </g>
            );
          })}
          <Bubble x={0} y={-90} text="¡TINK! ¡TINK!" l={l - 25} c="#FFD23F" />
        </g>
      )}

      {/* CHISTE 2: Pantano + Snorkel en "drown" */}
      {id === "drown" && (
        <g>
          <path
            d={`M -185 ${-100 - lerp(l, 15, 70, 0, 210)} L 185 ${-100 - lerp(l, 15, 70, 0, 210)} L 145 -22 L -145 -22 Z`}
            fill="#38BDF8"
            opacity={0.75}
          />
          {/* Snorkel saliendo del agua */}
          <g transform="translate(55 -320)">
            <path d="M 0 80 L 0 -35 Q 0 -55 20 -55 L 35 -55" stroke="#FF8A1F" strokeWidth={12} fill="none" strokeLinecap="round" />
            <circle cx={-10} cy={-10 - ((f * 3) % 60)} r={8} fill="#E0F2FE" stroke={INK} strokeWidth={2} />
            <circle cx={12} cy={-25 - ((f * 4) % 70)} r={6} fill="#E0F2FE" stroke={INK} strokeWidth={2} />
          </g>
          <Bubble x={-95} y={-290} text="¡AUXILIO!" l={l - 35} c="#FFFFFF" />
        </g>
      )}

      {/* CHISTE 3: Bichitos con maletas en "bugs" */}
      {id === "bugs" && (
        <g>
          {[-90, 0, 85].map((bx, i) => {
            const hop = -Math.abs(Math.sin(f / 4 + i)) * 18;
            return (
              <g key={i} transform={`translate(${bx} ${-220 + i * 35 + hop})`}>
                <ellipse rx={26} ry={18} fill="#9BE15D" stroke={INK} strokeWidth={4} />
                <circle cx={-8} cy={-4} r={4} fill={INK} />
                <circle cx={8} cy={-4} r={4} fill={INK} />
                {/* Maletita */}
                <rect x={24} y={-4} width={22} height={18} rx={3} fill="#FF3B3B" stroke={INK} strokeWidth={3} />
              </g>
            );
          })}
          <Bubble x={0} y={-100} text="¡MUDANZA!" l={l - 25} c="#9BE15D" />
        </g>
      )}

      {/* INGREDIENTES DEL SUSTRATO BUENO */}
      {isGood && (
        <g>
          {/* Perlita (bolitas blancas) desde "drain" */}
          {["drain", "food", "holes", "party", "recap", "final", "cta"].includes(id) &&
            Array.from({ length: 24 }).map((_, i) => (
              <circle
                key={`p${i}`}
                cx={-130 + ((i * 53) % 260)}
                cy={-310 + ((i * 37) % 260)}
                r={7 + (i % 3) * 2}
                fill="#FFFFFF"
                stroke={INK}
                strokeWidth={2}
              />
            ))}
          {/* Humus (capa rica arriba) desde "food" */}
          {["food", "holes", "party", "recap", "final", "cta"].includes(id) && (
            <path d="M -190 -340 L 190 -340 L 175 -265 L -175 -265 Z" fill="#261712" opacity={0.85} />
          )}
        </g>
      )}

      {/* HOYOS DE DRENAJE + AGUA SALIENDO */}
      {["holes", "party", "recap"].includes(id) && (
        <g>
          {[-75, 0, 75].map((hx, i) => (
            <g key={i}>
              <ellipse cx={hx} cy={0} rx={18} ry={8} fill={INK} />
              <line
                x1={hx}
                y1={10}
                x2={hx}
                y2={10 + ((f * 8 + i * 25) % 90)}
                stroke="#38BDF8"
                strokeWidth={10}
                strokeLinecap="round"
              />
            </g>
          ))}
        </g>
      )}

      {/* Borde superior de la maceta */}
      <rect x={-245} y={-392} width={490} height={46} rx={12} fill="#E67E45" stroke={INK} strokeWidth={SW} />

      {/* ¡CLANK! en cement */}
      {id === "cement" && <Bubble x={0} y={-210} text="¡CLANK!" l={l - 35} c="#FFD23F" />}
    </g>
  );
};

/* ---------------- RECAP / PARTY / FINAL ---------------- */
const Party: React.FC = () => {
  const f = useCurrentFrame();
  const id = at(f).id;
  if (id !== "party" && id !== "cta") return null;
  const l = f - at(f).s;
  const flags = ["#FF3B3B", "#FFD23F", "#2ECC71", "#4FC3F7", "#B18CFF", "#FF8FB1"];
  return (
    <g>
      {Array.from({ length: 40 }).map((_, i) => {
        const y = ((i * 71 + l * (9 + (i % 4))) % 1500) - 200;
        const x = (i * 113) % 1080;
        return <rect key={i} x={x} y={y} width={16} height={26} fill={flags[i % 6]} transform={`rotate(${l * 8 + i * 30} ${x} ${y})`} />;
      })}
    </g>
  );
};

const Recap: React.FC = () => {
  const f = useCurrentFrame();
  if (at(f).id !== "recap") return null;
  const l = f - S.recap.s;
  const items: [string, number, number][] = [
    ["BASE LIGERA", 230, 760],
    ["PERLITA", 850, 760],
    ["HUMUS", 230, 1080],
    ["DRENAJE", 850, 1080],
  ];
  return (
    <g>
      {items.map(([t, lx, ly], i) => {
        const st = 10 + i * 24;
        if (l < st) return null;
        const s = bounceIn(l, st, 9);
        return (
          <g key={t} transform={`translate(${lx} ${ly}) scale(${s})`}>
            <rect x={-t.length * 13 - 22} y={-32} width={t.length * 26 + 44} height={62} rx={14} fill="#fff" stroke={INK} strokeWidth={5} />
            <text x={0} y={12} textAnchor="middle" fontFamily={TITLE} fontSize={38} fill={INK}>{t}</text>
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
    return (
      <div style={{ position: "absolute", top: y, left: 110, width: 860, transform: `scale(${s}) rotate(${d > 20 ? 2 : -2}deg)`, background: c, border: `8px solid ${INK}`, borderRadius: 26, boxShadow: `10px 10px 0 ${INK}`, padding: "18px 0", textAlign: "center", fontFamily: TITLE, fontSize: 74, color: "#fff" }}>
        {txt}
      </div>
    );
  };
  return (
    <AbsoluteFill>
      {b("¿UNA MACETA…", 240, "#2ECC71", 6)}
      {b("…O BLOQUE DE CONCRETO?", 410, "#FF3B3B", 32)}
    </AbsoluteFill>
  );
};

/* ---------------- STICKERS & CAPTIONS ---------------- */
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
  return (
    <AbsoluteFill style={{ alignItems: "center", opacity: out }}>
      <div style={{ position: "absolute", top: 200, transform: `scale(${s}) rotate(${-3 + Math.sin(ll / 7) * 1.2}deg)`, background: active.color, border: `9px solid ${INK}`, borderRadius: 22, boxShadow: `12px 12px 0 ${INK}`, padding: "14px 40px", textAlign: "center", fontFamily: TITLE, fontSize: 88, lineHeight: 1.05, color: dark ? "#fff" : INK, whiteSpace: "pre-line" }}>
        {active.text}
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
              <span key={i} style={{ display: "inline-block", transform: isCur ? `scale(${pop}) rotate(${box ? -2 : 0}deg)` : "none", background: box ? (wi % 4 < 2 ? "#FFD23F" : "#FF3B3B") : "transparent", color: box ? (wi % 4 < 2 ? INK : "#fff") : isCur ? "#FFD23F" : "#fff", fontFamily: BODY, fontWeight: 900, fontSize: 84, padding: box ? "0 18px" : 0, borderRadius: 12, border: box ? `6px solid ${INK}` : "none", boxShadow: box ? `6px 6px 0 ${INK}` : "none", WebkitTextStroke: box ? "0" : `14px ${INK}`, paintOrder: "stroke" }}>
                {t}
              </span>
            );
          })}
        </div>
        {next && <span style={{ fontFamily: BODY, fontWeight: 900, fontSize: 40, color: "#fff", WebkitTextStroke: `8px ${INK}`, paintOrder: "stroke", opacity: 0.85 }}>{next.replace(/\*/g, "").toUpperCase()}</span>}
      </div>
    </AbsoluteFill>
  );
};

const Rewind: React.FC = () => {
  const f = useCurrentFrame();
  const l = f - S.rewind.s;
  if (l < 0 || l > 24) return null;
  return (
    <AbsoluteFill>
      <div style={{ position: "absolute", top: 700, left: 60, fontFamily: TITLE, fontSize: 64, color: "#fff", WebkitTextStroke: `10px ${INK}`, paintOrder: "stroke" }}>
        ◀◀ REBOBINA
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- MAIN ---------------- */
export const TierraMaceta: React.FC<TierraMacetaProps> = (props) => {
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
      {props.voz &&
        p
          .filter((x) => props.duraciones?.[x.id])
          .map((x) => (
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
  const zoom = sc.id === "miners" || sc.id === "drown" ? 1.25 : 1.05;
  const shake = sc.id === "cement" && l > 30 && l < 55 ? Math.sin(f * 3) * 10 : 0;
  const rewind = sc.id === "rewind" && l < 24;
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      <AbsoluteFill style={{ transform: `translateX(${shake}px)`, filter: rewind ? "grayscale(0.75)" : "saturate(1.15)" }}>
        <svg width={1080} height={1920} viewBox="0 0 1080 1920">
          <g transform={`translate(540 960) scale(${zoom}) translate(-540 -960)`}>
            <Background />
            <PotWorld />
            <Recap />
          </g>
          <Party />
        </svg>
      </AbsoluteFill>
      <Rewind />
      <FinalButtons />
      <Stickers />
      <Captions />
    </AbsoluteFill>
  );
};
