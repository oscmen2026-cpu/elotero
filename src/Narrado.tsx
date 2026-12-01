import React, { useEffect, useState } from "react";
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
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

/* =========================================================
   NARRADO — composición dinámica para CUALQUIER tema.
   Recibe el guion por props (desde KukClips / Estudio) y arma
   escenas, letreros, subtítulos y voz sin crear composiciones nuevas.
   ========================================================= */

export type Escena = { id: string; texto: string };
export type NarradoProps = {
  titulo?: string;
  escenas?: Escena[];
  duraciones?: Record<string, number>;
  voz?: boolean;
};

const FPS = 30;
const TITLE = "Anton, Impact, sans-serif";
const BODY = "Montserrat, Arial, sans-serif";
const INK = "#14141C";
const CL = { extrapolateLeft: "clamp" as const, extrapolateRight: "clamp" as const };

const DEMO: Escena[] = [
  { id: "hook", texto: "Este es un video *automático*: el guion llega desde *KukClips*." },
  { id: "e2", texto: "Cada escena dura lo que tarda la *voz* en decirla." },
  { id: "cta", texto: "Escribe tu historia, elige la voz y dale *fabricar*." },
];

const PALETAS: [string, string, string][] = [
  ["#FF3D7F", "#7B2FF7", "#FFD23F"],
  ["#00C2FF", "#1436D9", "#FFE14D"],
  ["#FF8A1F", "#E0115F", "#FFFFFF"],
  ["#2EE59D", "#0B7A75", "#FFF35C"],
  ["#B26BFF", "#2D1B69", "#3DFFE0"],
  ["#FF5A1F", "#8C1EFF", "#FFD23F"],
];

export const escenasDe = (p: NarradoProps): Escena[] =>
  Array.isArray(p.escenas) && p.escenas.some((e) => e && String(e.texto || "").trim())
    ? p.escenas.filter((e) => e && String(e.texto || "").trim()).map((e, i) => ({ id: String(e.id || `e${i + 1}`), texto: String(e.texto) }))
    : DEMO;

const palabras = (t: string) => t.replace(/\s+/g, " ").trim().split(" ").filter(Boolean);

export const planNarrado = (p: NarradoProps) => {
  let o = 0;
  return escenasDe(p).map((e, i) => {
    const estimado = Math.round(palabras(e.texto).length * 0.4 * FPS) + 20;
    const d = Math.max(75, Math.round(Number(p.duraciones?.[e.id]) || estimado));
    const r = { ...e, i, o, d };
    o += d;
    return r;
  });
};
export const totalNarrado = (p: NarradoProps) => {
  const pl = planNarrado(p);
  return pl[pl.length - 1].o + pl[pl.length - 1].d;
};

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

const claves = (t: string) => (t.match(/\*([^*]+)\*/g) || []).map((x) => x.replace(/\*/g, "").trim()).filter(Boolean);

/* ---------- fondo animado ---------- */
const Fondo: React.FC<{ pal: [string, string, string]; l: number; i: number }> = ({ pal, l, i }) => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `linear-gradient(160deg, ${pal[0]} 0%, ${pal[1]} 100%)`, overflow: "hidden" }}>
      {[0, 1, 2].map((k) => {
        const a = f / (60 + k * 25) + k * 2 + i;
        return (
          <div
            key={k}
            style={{
              position: "absolute",
              width: 900 - k * 200,
              height: 900 - k * 200,
              borderRadius: "50%",
              left: 540 + Math.cos(a) * 380 - (450 - k * 100),
              top: 900 + Math.sin(a * 1.3) * 600 - (450 - k * 100),
              background: k === 1 ? pal[2] : "#ffffff",
              opacity: 0.12 + k * 0.04,
              filter: "blur(60px)",
            }}
          />
        );
      })}
      <svg width={1080} height={1920} style={{ position: "absolute" }}>
        {Array.from({ length: 60 }).map((_, k) => {
          const x = ((k * 173 + f * (0.6 + (k % 3) * 0.3)) % 1180) - 50;
          const y = ((k * 311 - f * (1 + (k % 4) * 0.5)) % 2000 + 2000) % 2000 - 40;
          return <circle key={k} cx={x} cy={y} r={3 + (k % 4) * 2} fill="#fff" opacity={0.25} />;
        })}
        {/* rayos detrás del letrero */}
        <g transform={`translate(540 520) rotate(${f * 0.4})`} opacity={0.18 * interpolate(l, [0, 12], [0, 1], CL)}>
          {Array.from({ length: 16 }).map((_, k) => (
            <path key={k} d="M0 0 L-60 -1100 L60 -1100 Z" fill="#fff" transform={`rotate(${k * 22.5})`} />
          ))}
        </g>
      </svg>
    </AbsoluteFill>
  );
};

/* ---------- letrero con efecto máquina de escribir ---------- */
const Letrero: React.FC<{ texto: string; color: string; l: number }> = ({ texto, color, l }) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame: l - 4, fps, config: { damping: 9, mass: 0.7 } });
  const chars = texto.split("");
  const oscuro = ["#FFFFFF", "#FFD23F", "#FFE14D", "#FFF35C", "#3DFFE0"].includes(color);
  let n = 0;
  return (
    <div
      style={{
        position: "absolute",
        top: 360,
        left: 70,
        right: 70,
        display: "flex",
        justifyContent: "center",
      }}
    >
      <div
        style={{
          transform: `scale(${s}) rotate(${-3 + Math.sin(l / 9) * 1.5}deg)`,
          background: color,
          border: `10px solid ${INK}`,
          borderRadius: 26,
          boxShadow: `14px 14px 0 ${INK}`,
          padding: "18px 40px",
          textAlign: "center",
          fontFamily: TITLE,
          fontSize: texto.length > 18 ? 92 : 118,
          lineHeight: 1.02,
          color: oscuro ? INK : "#fff",
          maxWidth: 940,
        }}
      >
        {chars.map((ch, k) => {
          const idx = n++;
          const t = l - 6 - idx * 0.8;
          return (
            <span key={k} style={{ display: "inline-block", whiteSpace: "pre", opacity: t > 0 ? 1 : 0, transform: `scale(${t > 0 ? 1 + Math.max(0, 1 - t / 3) * 0.5 : 1.5})` }}>
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ---------- subtítulos palabra por palabra ---------- */
const Subtitulos: React.FC<{ texto: string; l: number; d: number; acento: string }> = ({ texto, l, d, acento }) => {
  const ws = palabras(texto);
  const habla = Math.max(20, d - 16);
  const per = habla / Math.max(1, ws.length);
  const wi = Math.min(ws.length - 1, Math.max(0, Math.floor((l - 4) / per)));
  const g0 = wi - (wi % 3);
  const grupo = ws.slice(g0, g0 + 3);
  const local = l - 4 - wi * per;
  const pop = interpolate(local, [0, 4], [0.82, 1], { ...CL, easing: Easing.out(Easing.back(3)) });
  return (
    <div style={{ position: "absolute", top: 1330, left: 40, right: 40, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 34 }}>
      {grupo.map((w, k) => {
        const cur = g0 + k === wi;
        const clave = w.includes("*");
        const t = w.replace(/\*/g, "").toUpperCase();
        const caja = cur && clave;
        return (
          <span
            key={k}
            style={{
              display: "inline-block",
              fontFamily: BODY,
              fontWeight: 900,
              fontSize: 92,
              transform: cur ? `scale(${pop}) rotate(${caja ? -2 : 0}deg)` : "none",
              color: caja ? INK : cur ? acento : "#fff",
              background: caja ? acento : "transparent",
              padding: caja ? "0 18px" : 0,
              borderRadius: 14,
              border: caja ? `7px solid ${INK}` : "none",
              boxShadow: caja ? `7px 7px 0 ${INK}` : "none",
              WebkitTextStroke: caja ? "0" : `16px ${INK}`,
              paintOrder: "stroke",
            }}
          >
            {t}
          </span>
        );
      })}
    </div>
  );
};

/* ---------- una escena ---------- */
// Cada tema arranca con colores distintos (sale del título), así dos historias no se ven iguales.
const semilla = (t: string) => t.split("").reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 997, 0);

const EscenaVista: React.FC<{ e: Escena; i: number; d: number; n: number; titulo: string }> = ({ e, i, d, n, titulo }) => {
  const l = useCurrentFrame();
  const pal = PALETAS[(i + semilla(titulo)) % PALETAS.length];
  const ks = claves(e.texto);
  const letrero = (i === 0 && titulo ? titulo : ks.slice(0, 2).join(" ") || palabras(e.texto.replace(/\*/g, "")).slice(0, 3).join(" ")).toUpperCase();
  const whip = interpolate(l, [0, 8], [1, 0], CL);
  const zoom = interpolate(l, [0, d], [1.08, 1], CL);
  const salida = interpolate(l, [d - 6, d], [1, 0], CL);
  return (
    <AbsoluteFill style={{ transform: `translateX(${whip * whip * 300}px) scale(${zoom})`, filter: whip > 0.05 ? `blur(${whip * 16}px)` : undefined }}>
      <Fondo pal={pal} l={l} i={i} />
      <div style={{ opacity: salida }}>
        <Letrero texto={letrero} color={pal[2]} l={l} />
        {/* icono que late */}
        <svg width={1080} height={1920} style={{ position: "absolute" }}>
          <g transform={`translate(540 1000) scale(${0.9 + Math.sin(l / 6) * 0.06}) rotate(${l * (i % 2 ? 1 : -1)})`} opacity={interpolate(l, [6, 16], [0, 1], CL)}>
            {i % 3 === 0 && <path d="M0 -170 L48 -52 L172 -52 L72 22 L110 146 L0 72 L-110 146 L-72 22 L-172 -52 L-48 -52 Z" fill={pal[2]} stroke={INK} strokeWidth={12} strokeLinejoin="round" />}
            {i % 3 === 1 && <path d="M30 -190 L-110 30 L-10 30 L-40 190 L110 -40 L10 -40 Z" fill={pal[2]} stroke={INK} strokeWidth={12} strokeLinejoin="round" />}
            {i % 3 === 2 && (
              <g>
                <circle r={150} fill={pal[2]} stroke={INK} strokeWidth={12} />
                <text y={58} textAnchor="middle" fontFamily={TITLE} fontSize={190} fill={INK}>{i + 1}</text>
              </g>
            )}
          </g>
        </svg>
        <Subtitulos texto={e.texto} l={l} d={d} acento={pal[2] === "#FFFFFF" ? "#FFD23F" : pal[2]} />
      </div>
      {/* contador de escena */}
      <div style={{ position: "absolute", top: 230, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: BODY, fontWeight: 900, fontSize: 34, color: "#fff", background: "rgba(0,0,0,.35)", borderRadius: 40, padding: "8px 26px" }}>
          {i + 1} / {n}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const Narrado: React.FC<NarradoProps> = (props) => {
  useFonts();
  const f = useCurrentFrame();
  const pl = planNarrado(props);
  const total = pl[pl.length - 1].o + pl[pl.length - 1].d;
  const titulo = String(props.titulo || "").trim();
  return (
    <AbsoluteFill style={{ background: "#000" }}>
      {pl.map((x) => (
        <Sequence key={x.id + x.i} from={x.o} durationInFrames={x.d}>
          <EscenaVista e={x} i={x.i} d={x.d} n={pl.length} titulo={titulo} />
          {props.voz && props.duraciones?.[x.id] ? (
            <Sequence from={4}>
              <Audio src={staticFile(`voz/${x.id}.mp3`)} />
            </Sequence>
          ) : null}
        </Sequence>
      ))}
      {/* barra de avance */}
      <div style={{ position: "absolute", top: 0, left: 0, height: 14, width: `${(f / total) * 100}%`, background: interpolateColors(f / total, [0, 1], ["#FFD23F", "#3DFFE0"]) }} />
    </AbsoluteFill>
  );
};
