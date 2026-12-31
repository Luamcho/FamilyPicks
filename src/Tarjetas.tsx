import { Link, useLocation } from "react-router-dom";
import { justa, verCuota, type Opcion } from "./calculo";
import { TOPE, alternar, useCombinada } from "./combinada";
import { pct, useBoleto } from "./comunes";
import type { EnDirecto } from "./directo";
import { alternativas, dia, estadoDe, firme, hora, mismoDia, partidoDe, texto, veredicto, type Estado } from "./juegos";
import { Escudo, Icono, Veinte } from "./Piezas";
import type { Juego } from "./tipos";

/** Abre el análisis sobre la página en la que se está: la dirección se puede compartir y «atrás» lo cierra. */
export function Analizar({ j, children = "Analizar", clase = "secundario" }: { j: Juego; children?: React.ReactNode; clase?: string }) {
  const { pathname } = useLocation();
  return <Link className={clase} to={`${pathname}?partido=${j.id}`} preventScrollReset aria-label={clase === "secundario" ? `Analizar ${partidoDe(j)}` : undefined}>{children}</Link>;
}
/** Botón redondo que mete o saca la apuesta de la combinada. */
export function Sumar({ j, cod }: { j: Juego; cod: string }) {
  const lista = useCombinada(), puesta = lista.some((s) => s.id === j.id && s.cod === cod), llena = lista.length >= TOPE && !lista.some((s) => s.id === j.id);
  return <button type="button" className="sumar" aria-pressed={puesta} disabled={llena} title={llena ? `La combinada admite ${TOPE} partidos` : puesta ? "Quitar de la combinada" : "Añadir a la combinada"}
    aria-label={`${puesta ? "Quitar de" : "Añadir a"} la combinada: ${texto(cod, j.l, j.v)}, ${partidoDe(j)}`} onClick={() => alternar({ id: j.id, cod })}><Icono de={puesta ? "hecho" : "mas"} /></button>;
}
export function Fase({ e, fecha }: { e: Estado; fecha: string }) {
  if (e.fase === "vivo") return <p className="fase vivo"><strong>{e.reloj}</strong><span>En juego</span></p>;
  if (e.fase === "previo") return <p className="fase"><strong>{hora(fecha)}</strong><span>{mismoDia(fecha) ? "Hoy" : mismoDia(fecha, 1) ? "Mañana" : dia(fecha)}</span></p>;
  return <p className="fase"><strong>{hora(fecha)}</strong><span>{e.reloj}</span></p>;
}
export function Equipos({ j, g }: { j: Pick<Juego, "l" | "v" | "esc">; g?: [number, number] }) {
  return <div className="rivales">{[j.l, j.v].map((n, i) => <p key={i}><Escudo ruta={j.esc?.[i]} nombre={n} /><span>{n}</span>{g && <strong>{g[i]}</strong>}</p>)}</div>;
}
export const Sello = ({ ok }: { ok: boolean }) => <span className={`sello ${ok ? "bien" : "mal"}`}>{ok ? "Acertó" : "Falló"}</span>;

interface Props { j: Juego; o: Opcion; vivo?: EnDirecto }
/** Un partido con su pick, su alternativa, la cuota mínima y lo que paga el mercado. */
export function FilaJuego({ j, o, vivo }: Props) {
  const { formato } = useBoleto(), e = estadoDe(j, o.cod, vivo), alt = alternativas(j, o.cod)[0], [clase, aviso] = veredicto(j, o), claro = firme(o);
  return (
    <article className={claro ? "juego" : "juego flojo"}>
      <Fase e={e} fecha={j.fecha} />
      <div className="enfrentados"><Equipos j={j} g={e.g} /><span className="meta"><Icono de={j.dep} />{j.liga}</span></div>
      <div className="elegido"><strong>{pct(o.p)}</strong><div><h2>{texto(o.cod, j.l, j.v)}</h2>
        <span>{!claro && "Igualado, sin pick claro. "}{alt && <>También: {texto(alt.cod, j.l, j.v)}, {pct(alt.p)}</>}</span></div></div>
      <div className="dato"><span className="rotulo">Cuota mínima</span><strong>{verCuota(justa(o.p), formato)}</strong></div>
      <div className="dato"><span className="rotulo">Mercado</span>{o.cuota && <strong>{verCuota(o.cuota, formato)}</strong>}{e.ok != null ? <Sello ok={e.ok} /> : <span className={`sello ${clase}`}>{aviso}</span>}</div>
      <div className="acciones"><Analizar j={j} />{e.fase === "previo" && <Sumar j={j} cod={o.cod} />}</div>
    </article>
  );
}
export function FichaJuego({ j, o, vivo }: Props) {
  const { formato } = useBoleto(), e = estadoDe(j, o.cod, vivo);
  return (
    <article className={firme(o) ? "ficha" : "ficha flojo"}>
      <div className="ficha-cab"><Fase e={e} fecha={j.fecha} /><span className="meta"><Icono de={j.dep} />{j.liga}</span></div>
      <Equipos j={j} g={e.g} />
      <div className="riesgo"><strong>{pct(o.p)}</strong><Veinte p={o.p} /></div>
      <h2>{texto(o.cod, j.l, j.v)}</h2>
      <p>Mínima {verCuota(justa(o.p), formato)}{o.cuota && <>, mercado {verCuota(o.cuota, formato)}</>} {e.ok != null && <Sello ok={e.ok} />}</p>
      <div className="acciones"><Analizar j={j} />{e.fase === "previo" && <Sumar j={j} cod={o.cod} />}</div>
    </article>
  );
}
/** Lista corta para la combinada y el asistente. */
export function FilaCorta({ j, o }: Omit<Props, "vivo">) {
  const { formato } = useBoleto();
  return <article className="corta"><strong>{pct(o.p)}</strong><div><h3>{texto(o.cod, j.l, j.v)}</h3><Analizar j={j} clase="sutil">{partidoDe(j)}</Analizar><span className="meta"><Icono de={j.dep} />{mismoDia(j.fecha) ? "Hoy" : dia(j.fecha)}, {hora(j.fecha)}. Mínima {verCuota(justa(o.p), formato)}</span></div><Sumar j={j} cod={o.cod} /></article>;
}
