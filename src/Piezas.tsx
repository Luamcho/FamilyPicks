import type { ReactNode } from "react";
import { deAmericana, sinMargen } from "./calculo";
import { Casilla, Reparto, pct } from "./comunes";
import type { Deporte, Partido } from "./tipos";

const TRAZOS: Record<Deporte, ReactNode> = {
  futbol: <><circle cx="12" cy="12" r="9" /><path d="m12 8 3.8 2.8-1.4 4.4H9.6l-1.4-4.4zM12 8V3.2M15.8 10.8l4.6-1.4M14.4 15.2l2.7 3.9M9.6 15.2l-2.7 3.9M8.2 10.8 3.6 9.4" /></>,
  nfl: <><path d="M3.5 20.5C2 12 5 4 20.5 3.5 22 12 19 20 3.5 20.5z" /><path d="m8.5 15.5 7-7M10 11.5l2.5 2.5M12 9.5l2.5 2.5" /></>,
  nba: <><circle cx="12" cy="12" r="9" /><path d="M12 3v18M3 12h18M5.6 5.6c3.6 3.6 3.6 9.2 0 12.8M18.4 5.6c-3.6 3.6-3.6 9.2 0 12.8" /></>,
  hockey: <><path d="M6 3.5 13 17c.5 1 1.3 1.5 2.4 1.5H20a1.5 1.5 0 0 0 1.5-1.5v0a1.5 1.5 0 0 0-1.5-1.5h-4" /><ellipse cx="6" cy="17" rx="3.5" ry="1.5" /><path d="M2.5 17v2c0 .8 1.6 1.5 3.5 1.5s3.5-.7 3.5-1.5v-2" /></>,
};
export const DEPORTES: [Deporte, string][] = [["futbol", "Fútbol"], ["nfl", "NFL"], ["nba", "NBA"], ["hockey", "Hockey"]];
export const Icono = ({ de }: { de: Deporte }) => <svg className="icono" viewBox="0 0 24 24" aria-hidden>{TRAZOS[de]}</svg>;

/** Grupo de botones donde solo hay uno activo. */
export function Segmentos<V extends string>({ nombre, opciones, valor, elegir, clase = "segmentos" }: { nombre: string; opciones: [V, ReactNode][]; valor: V; elegir: (v: V) => void; clase?: string }) {
  return <div className={clase} role="group" aria-label={nombre}>{opciones.map(([v, t]) => <button key={v} type="button" aria-pressed={valor === v} onClick={() => elegir(v)}>{t}</button>)}</div>;
}

/** Veinte partidos iguales a este: los llenos se aciertan, los vacíos se fallan. */
export function Veinte({ p }: { p: number }) {
  const aciertos = Math.round(p * 20);
  return <span className="veinte" aria-hidden>{Array.from({ length: 20 }, (_, i) => <i key={i} className={i < aciertos ? "si" : undefined} />)}</span>;
}

/** Lista de partidos con dos resultados posibles: cuota justa de cada equipo y lo que dice el mercado. */
export function Partidos({ lista, fuente, casa, detalle }: { lista: Partido[]; fuente: string; casa?: string; detalle?: (p: Partido) => string }) {
  return <>{lista.map((p) => {
    const [local, visitante] = p.nombres;
    const c = p.mercado?.map(deAmericana), m = c && sinMargen(c);
    const base = { partido: `${visitante} en casa de ${local}`, fuente, casa: p.casa ?? casa };
    return (
      <article key={p.id} className="partido">
        <div className="equipos"><strong>{local}</strong><strong>{visitante}</strong>
          <span>{new Date(p.fecha).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}{detalle?.(p)}</span></div>
        <div className="casillas dos">
          <Casilla {...base} id={`${p.id}-1`} signo={p.local} seleccion={`Gana ${local}`} p={p.p[0]} cuota={c?.[0]} />
          <Casilla {...base} id={`${p.id}-2`} signo={p.visitante} seleccion={`Gana ${visitante}`} p={p.p[1]} cuota={c?.[1]} />
          <Reparto p={p.p} />
          {m && <p className="mercado"><span>Mercado {pct(m[0])}</span><span>Mercado {pct(m[1])}</span></p>}
        </div>
      </article>
    );
  })}</>;
}
