import { useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { justa, verCuota, type Opcion } from "./calculo";
import { pct, useFormato } from "./comunes";
import type { EnDirecto } from "./directo";
import { alternativas, dia, estadoDe, firme, hora, mismoDia, partidoDe, texto, veredicto, type Estado } from "./juegos";
import { Escudo, Icono, Veinte } from "./Piezas";
import type { Juego } from "./tipos";

/** Abre el análisis sobre la página en la que se está: la dirección se puede compartir y «atrás» lo cierra. */
export function Analizar({ j, children = "Analizar", clase = "secundario" }: { j: Pick<Juego, "id" | "l" | "v">; children?: React.ReactNode; clase?: string }) {
  const { pathname } = useLocation();
  return <Link className={clase} to={`${pathname}?partido=${j.id}`} preventScrollReset aria-label={clase === "secundario" ? `Analizar ${partidoDe(j)}` : undefined}>{children}</Link>;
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

/** Lo que paga ahora una apuesta y si ha subido o bajado desde que abrió. Con ≈, la estimada: esa apuesta no tiene cuota publicada. */
export function Cuota({ j, o }: { j: Juego; o: Opcion }) {
  const formato = useFormato(), c = o.cuota ?? o.aprox, abre = j.abre?.[o.cod], viva = !!j.abre, [antes, setAntes] = useState({ c, viva }), [cambios, setCambios] = useState(0);
  // Solo destella lo que se mueve con la página abierta, no la primera carga.
  if (c !== antes.c || viva !== antes.viva) { setAntes({ c, viva }); if (antes.viva) setCambios(cambios + 1); }
  if (!c) return <span className="cuota"><strong>–</strong><small>{j.q || j.dep === "tenis" ? "Mírala en tu casa" : "Aún sin cuota"}</small></span>;
  const movida = abre && Math.abs(c / abre - 1) >= 0.015 ? (c > abre ? "sube" : "baja") : null;
  return <span className="cuota"><strong key={cambios} className={cambios ? "cambia" : undefined}>{!o.cuota && <abbr title="Cuota aproximada">≈</abbr>}{verCuota(c, formato)}</strong>
    {movida ? <small><b className={movida}>{movida === "sube" ? "▲" : "▼"}<span className="oculto">{movida === "sube" ? "Ha subido" : "Ha bajado"},</span></b> abrió a {verCuota(abre!, formato)}</small> : !o.cuota && <small>aproximada</small>}</span>;
}

interface Props { j: Juego; o: Opcion; vivo?: EnDirecto }
/** Un partido con su pick, lo que paga ahora y a partir de qué cuota compensa. */
export function FilaJuego({ j, o, vivo }: Props) {
  const formato = useFormato(), e = estadoDe(j, o.cod, vivo), alt = alternativas(j, o.cod)[0], aviso = veredicto(j, o), claro = firme(o);
  return (
    <article className={claro ? "juego" : "juego flojo"}>
      <Fase e={e} fecha={j.fecha} />
      <div className="enfrentados"><Equipos j={j} g={e.g} /><span className="meta"><Icono de={j.dep} />{j.liga}</span></div>
      <div className="elegido"><strong>{pct(o.p)}</strong><div><h2>{texto(o.cod, j.l, j.v)}</h2>
        <span>{!claro && "Igualado, sin pick claro. "}{alt && <>También: {texto(alt.cod, j.l, j.v)}, {pct(alt.p)}</>}</span></div></div>
      <div className="dato"><span className="rotulo">Cuota</span><Cuota key={o.cod} j={j} o={o} /></div>
      <div className="dato minima"><span className="rotulo">Compensa desde</span><strong>{verCuota(justa(o.p), formato)}</strong>{e.ok != null ? <Sello ok={e.ok} /> : aviso && <span className={`sello ${aviso[0]}`}>{aviso[1]}</span>}</div>
      <div className="acciones"><Analizar j={j} /></div>
    </article>
  );
}
export function FichaJuego({ j, o, vivo }: Props) {
  const e = estadoDe(j, o.cod, vivo);
  return (
    <article className={firme(o) ? "ficha" : "ficha flojo"}>
      <div className="ficha-cab"><Fase e={e} fecha={j.fecha} /><span className="meta"><Icono de={j.dep} />{j.liga}</span></div>
      <Equipos j={j} g={e.g} />
      <div className="riesgo"><strong>{pct(o.p)}</strong><Veinte p={o.p} /></div>
      <h2>{texto(o.cod, j.l, j.v)}</h2>
      <div className="ficha-cuota"><Cuota key={o.cod} j={j} o={o} />{e.ok != null && <Sello ok={e.ok} />}</div>
      <div className="acciones"><Analizar j={j} /></div>
    </article>
  );
}
