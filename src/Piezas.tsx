import { useState, useSyncExternalStore, type ReactNode } from "react";
import { deAmericana, sinMargen } from "./calculo";
import { Casilla } from "./comunes";
import type { DeportePick, Partido } from "./tipos";

const TRAZOS = {
  futbol: <><circle cx="12" cy="12" r="9" /><path d="m12 8 3.8 2.8-1.4 4.4H9.6l-1.4-4.4zM12 8V3.2M15.8 10.8l4.6-1.4M14.4 15.2l2.7 3.9M9.6 15.2l-2.7 3.9M8.2 10.8 3.6 9.4" /></>,
  nfl: <><path d="M3.5 20.5C2 12 5 4 20.5 3.5 22 12 19 20 3.5 20.5z" /><path d="m8.5 15.5 7-7M10 11.5l2.5 2.5M12 9.5l2.5 2.5" /></>,
  college: <><path d="M12 5 2.5 9.5 12 14l9.5-4.5z" /><path d="M6.5 11.5V16c0 1.4 2.5 2.5 5.5 2.5s5.5-1.1 5.5-2.5v-4.5M21.5 9.5V15" /></>,
  nba: <><circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18M5.6 5.6c3.6 3.6 3.6 9.2 0 12.8M18.4 5.6c-3.6 3.6-3.6 9.2 0 12.8" /></>,
  hockey: <><path d="M6 3.5 13 17c.5 1 1.3 1.5 2.4 1.5H20a1.5 1.5 0 0 0 1.5-1.5v0a1.5 1.5 0 0 0-1.5-1.5h-4" /><ellipse cx="6" cy="17" rx="3.5" ry="1.5" /><path d="M2.5 17v2c0 .8 1.6 1.5 3.5 1.5s3.5-.7 3.5-1.5v-2" /></>,
  beisbol: <><circle cx="12" cy="12" r="9" /><path d="M6 5.3c2.7 4 2.7 9.4 0 13.4M18 5.3c-2.7 4-2.7 9.4 0 13.4M9.6 9.6l-2 .5M9.6 14.4l-2-.5M14.4 9.6l2 .5M14.4 14.4l2-.5" /></>,
  criquet: <><path d="m13.5 6.5 4 4L8 20a2.6 2.6 0 0 1-3.7 0l-.3-.3A2.6 2.6 0 0 1 4 16zM15.5 8.5 20.5 3.5" /><circle cx="18" cy="17.5" r="2.5" /></>,
  tenis: <><circle cx="12" cy="12" r="9" /><path d="M4.6 6.9c4.4.6 7.6 3.9 7.4 8.3-.1 2-.9 4-2.2 5.5M19.4 17.1c-4.4-.6-7.6-3.9-7.4-8.3.1-2 .9-4 2.2-5.5" /></>,
  combinada: <><path d="M3.5 7h17v3.2a1.9 1.9 0 0 0 0 3.6V17h-17v-3.2a1.9 1.9 0 0 0 0-3.6zM14.5 7v2M14.5 11v2M14.5 15v2" /></>,
  directo: <><circle cx="12" cy="12" r="2.2" /><path d="M7.8 16.2a6 6 0 0 1 0-8.4M16.2 7.8a6 6 0 0 1 0 8.4M5 19a10 10 0 0 1 0-14M19 5a10 10 0 0 1 0 14" /></>,
  asistente: <path d="M20.5 11.5c0 4.1-3.8 7.5-8.5 7.5-1.2 0-2.4-.2-3.4-.6L4 20l1.2-3.7a6.9 6.9 0 0 1-1.7-4.8C3.5 7.4 7.3 4 12 4s8.5 3.4 8.5 7.5zM8.5 11.5v.1M12 11.5v.1M15.5 11.5v.1" />,
  picks: <path d="M4 6.5 6 8.5 9.5 5M4 16l2 2 3.5-3.5M13 7h7.5M13 16.5h7.5" />,
  resultados: <path d="M4 20.5h16.5M7 17v-5M12 17V5M17 17V9" />,
  ayuda: <><circle cx="12" cy="12" r="9" /><path d="M9.4 9.4a2.7 2.7 0 1 1 3.9 2.7c-.8.4-1.3 1-1.3 1.9M12 17v.1" /></>,
  cerrar: <path d="m6 6 12 12M18 6 6 18" />,
  mas: <path d="M12 5v14M5 12h14" />,
  hecho: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};
export const DEPORTES: [DeportePick, string][] = [["futbol", "Fútbol"], ["tenis", "Tenis"], ["nfl", "NFL"], ["college", "College"], ["nba", "NBA"], ["hockey", "Hockey"]];
export const Icono = ({ de }: { de: keyof typeof TRAZOS }) => <svg className="icono" viewBox="0 0 24 24" aria-hidden>{TRAZOS[de]}</svg>;

/** Escudo o bandera de ESPN; sin imagen, la inicial. */
export function Escudo({ ruta, nombre }: { ruta?: string | null; nombre: string }) {
  const [roto, setRoto] = useState(false);
  return !ruta || roto ? <span className="escudo" aria-hidden>{nombre[0]}</span>
    : <img className="escudo" src={`https://a.espncdn.com/combiner/i?img=/i/teamlogos/${ruta}&w=56&h=56`} alt="" width="28" height="28" loading="lazy" onError={() => setRoto(true)} />;
}

/** Grupo de botones donde solo hay uno activo. */
export function Segmentos<V extends string>({ nombre, opciones, valor, elegir, clase = "segmentos" }: { nombre: string; opciones: [V, ReactNode][]; valor: V; elegir: (v: V) => void; clase?: string }) {
  return <div className={clase} role="group" aria-label={nombre}>{opciones.map(([v, t]) => <button key={v} type="button" aria-pressed={valor === v} onClick={() => elegir(v)}>{t}</button>)}</div>;
}

/** La F de un marcador de luces: las apagadas también forman parte de la marca. */
export const Logo = () => <svg className="logo" viewBox="0 0 17 28" aria-hidden>{["111", "100", "110", "100", "100"].flatMap((fila, y) => [...fila].map((c, x) => <circle key={`${x}${y}`} className={c === "1" ? "si" : undefined} cx={2.8 + x * 5.6} cy={2.8 + y * 5.6} r="2.45" />))}</svg>;

/** Franja de color a todo el ancho con el título de la página. */
export const Cabezal = ({ children }: { children: ReactNode }) => <div className="cabezal">{children}</div>;

const MOVIL = "(max-width: 44rem)";
const seguir = (f: () => void) => { const m = window.matchMedia(MOVIL); m.addEventListener("change", f); return () => m.removeEventListener("change", f); };
/** Tablón: una luz por pick, del más antiguo (izquierda) al más nuevo. Encendida acertó, apagada falló. */
export function Luces({ aciertos }: { aciertos: boolean[] }) {
  // Más picks, más filas: así las luces no encogen.
  const movil = useSyncExternalStore(seguir, () => window.matchMedia(MOVIL).matches);
  const filas = movil ? Math.max(14, Math.ceil(aciertos.length / 58)) : Math.max(8, Math.ceil(aciertos.length / 106));
  const columnas = Math.ceil(aciertos.length / filas), si = aciertos.filter(Boolean).length;
  const trazo = (cual: boolean) => aciertos.map((a, i) => (a === cual ? `M${Math.floor(i / filas) + 0.5} ${(i % filas) + 0.5}h.001` : "")).join("");
  return (
    <svg className="luces" role="img" aria-label={`${si} aciertos y ${aciertos.length - si} fallos`} viewBox={`0 0 ${columnas} ${filas}`} style={{ maxWidth: `${columnas * 0.7}rem` }}>
      <path className="apagadas" d={trazo(false)} /><path className="encendidas" d={trazo(true)} />
    </svg>
  );
}

/** Veinte partidos iguales a este: los llenos se aciertan, los vacíos se fallan. */
export function Veinte({ p }: { p: number }) {
  const aciertos = Math.round(p * 20);
  return <span className="veinte" aria-hidden>{Array.from({ length: 20 }, (_, i) => <i key={i} className={i < aciertos ? "si" : undefined} />)}</span>;
}

/** Agrupa por día una lista ya ordenada por fecha. */
export function PorDias<T extends { id: string; fecha: string }>({ lista, children }: { lista: T[]; children: (x: T) => ReactNode }) {
  const dias = new Map<string, T[]>();
  for (const x of lista) {
    const d = new Date(x.fecha).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
    dias.set(d, [...(dias.get(d) ?? []), x]);
  }
  return <>{[...dias].map(([d, xs]) => <div key={d} className="dia"><h2>{d}</h2><div className="partidos">{xs.map(children)}</div></div>)}</>;
}

export function Fila({ fecha, detalle, tres, children }: { fecha: string; detalle?: string; tres?: boolean; children: ReactNode }) {
  return (
    <article className="partido">
      <p className="hora"><strong>{new Date(fecha).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}</strong>{detalle && <span>{detalle}</span>}</p>
      <div className={tres ? "casillas tres" : "casillas"}>{children}</div>
    </article>
  );
}

/** Partidos con dos resultados posibles: cuota justa de cada equipo y lo que dice el mercado. */
export function Partidos<P extends Partido>({ lista, fuente, casa, detalle }: { lista: P[]; fuente: string; casa?: string; detalle?: (p: P) => string }) {
  return <PorDias lista={lista}>{(p) => {
    const c = p.mercado?.map(deAmericana), m = c && sinMargen(c);
    const base = { partido: p.neutral ? `${p.nombres[0]} contra ${p.nombres[1]}, en campo neutral` : `${p.nombres[1]} en casa de ${p.nombres[0]}`, fuente, casa: p.casa ?? casa };
    return (
      <Fila key={p.id} fecha={p.fecha} detalle={detalle?.(p)}>
        {p.nombres.map((n, i) => <Casilla key={i} {...base} id={`${p.id}-${i + 1}`} signo={n} seleccion={`Gana ${n}`} p={p.p[i]} cuota={c?.[i]} mercado={m?.[i]} />)}
      </Fila>
    );
  }}</PorDias>;
}
