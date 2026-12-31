import { useState } from "react";
import { Espera } from "../comunes";
import { DEPORTES_VIVO, useDirecto, type Canal, type EnDirecto } from "../directo";
import { hora as horaDe, mismoDia } from "../juegos";
import { Cabezal, DEPORTES, Icono, Segmentos } from "../Piezas";
import { Analizar, Equipos, Fase } from "../Tarjetas";
import type { DeportePick } from "../tipos";

/** Web oficial de cada canal, por el nombre que le da ESPN. Los que no están aquí se nombran sin enlace. */
const WEBS: [RegExp, string][] = [
  [/^(ESPN|SECN|ACCN|SEC Net|ACC Net)/i, "https://www.espn.com/watch/"], [/^ABC$/, "https://abc.com/watch-live"], [/^Paramount\+/, "https://www.paramountplus.com/"], [/^CBS$/, "https://www.cbs.com/live-tv/"], [/^CBSSN/, "https://www.cbssports.com/cbs-sports-network/"],
  [/^Peacock/, "https://www.peacocktv.com/"], [/^NBC$/, "https://www.nbc.com/live"], [/^(Tele|Telemundo|Universo)$/, "https://www.telemundo.com/"], [/^Prime Video/, "https://www.primevideo.com/"], [/^(Fox|FOX|FS1|FS2|Fox Deportes)$/, "https://www.foxsports.com/live"],
  [/^beIN/i, "https://www.beinsports.com/"], [/^NBA TV/, "https://www.nba.com/watch"], [/^NHL Net/, "https://www.nhl.com/"], [/^NFL Net/, "https://www.nfl.com/network/"], [/^TNT/, "https://www.tntdrama.com/"], [/^truTV/i, "https://www.trutv.com/"], [/^USA Net/, "https://www.usanetwork.com/"],
  [/^(The )?CW/, "https://www.cwtv.com/"], [/^Apple TV/, "https://tv.apple.com/"], [/^DAZN/, "https://www.dazn.com/"], [/^(Univision|UniM[aá]s|TUDN|ViX)/, "https://www.univision.com/"],
];
const ESPANOL = /Deportes|^Tele$|Telemundo|Universo|Univision|UniM|TUDN|ViX|Español/, TOPE = 12;

function Boton({ c }: { c: Canal }) {
  const web = WEBS.find(([r]) => r.test(c.n))?.[1], dentro = <>{c.n === "Tele" ? "Telemundo" : c.n}{ESPANOL.test(c.n) && <small>Español</small>}</>;
  return web ? <a className="canal" href={web} target="_blank" rel="noreferrer"><Icono de="ver" />{dentro}</a> : <span className="canal">{dentro}</span>;
}
function Emision({ x }: { x: EnDirecto }) {
  const nacionales = x.tv.filter((c) => !c.local), locales = x.tv.filter((c) => c.local);
  return (
    <article className="ficha">
      <div className="ficha-cab"><Fase e={{ fase: x.estado, reloj: x.reloj }} fecha={x.fecha} /><span className="meta"><Icono de={x.dep} />{x.liga}</span></div>
      <Analizar j={x} clase="abrir"><Equipos j={{ l: x.l, v: x.v, esc: x.esc.map((e) => e ?? null) }} g={x.estado === "vivo" ? x.g : undefined} /></Analizar>
      <div className="canales">{nacionales.map((c) => <Boton key={c.n} c={c} />)}
        {locales.length > 0 && <p className="nota">{nacionales.length ? "También en canales locales" : "Solo en canales locales"}: {locales.map((c) => c.n).join(", ")}</p>}
        {!x.tv.length && <p className="nota">ESPN no indica ningún canal.</p>}</div>
    </article>
  );
}

/** Los partidos que se juegan ahora y los que quedan hoy, con el canal oficial de cada uno. */
export function PaginaDirectos() {
  const { partidos, hora, error } = useDirecto(DEPORTES_VIVO), [deporte, setDeporte] = useState<DeportePick | "todos">("todos"), [abiertos, setAbiertos] = useState<string[]>([]);
  const cabecera = <Cabezal><h1>Directos</h1><p className="entrada">Dónde ver los partidos de hoy. Toca un canal para abrir su web oficial, o el partido para analizarlo. Se actualiza solo.</p></Cabezal>;
  if (!hora) return <>{cabecera}<Espera error={error} /></>;
  // Si pasa una hora y ESPN sigue sin darlo por empezado, es que no se juega o no lo sigue.
  const xs = [...partidos.values()].filter((x) => x.estado === "vivo" || (x.estado === "previo" && mismoDia(x.fecha) && new Date(x.fecha).getTime() > Date.now() - 36e5))
    .sort((a, b) => Number(b.estado === "vivo") - Number(a.estado === "vivo") || a.fecha.localeCompare(b.fecha));
  const grupos = DEPORTES.map(([d, t]) => ({ d, t, ys: xs.filter((x) => x.dep === d) })).filter((g) => g.ys.length && (deporte === "todos" || deporte === g.d));
  return (
    <>
      {cabecera}
      <Segmentos nombre="Deporte" clase="pestanas" valor={deporte} elegir={setDeporte} opciones={[["todos", <>Todos <small>{xs.length}</small></>], ...DEPORTES.map(([d, t]): [DeportePick, React.ReactNode] => [d, <>{t} <small>{xs.filter((x) => x.dep === d).length}</small></>])]} />
      {grupos.map(({ d, t, ys }) => <section key={d} className="emisiones"><h2><Icono de={d} />{t} <small>{ys.length}</small></h2>
        <div className="fichas">{(abiertos.includes(d) ? ys : ys.slice(0, TOPE)).map((x) => <Emision key={x.id} x={x} />)}</div>
        {ys.length > TOPE && !abiertos.includes(d) && <button type="button" className="secundario ver-mas" onClick={() => setAbiertos([...abiertos, d])}>Ver los {ys.length}</button>}</section>)}
      {grupos.length === 0 && <p className="aviso info">Hoy ya no queda ningún partido{deporte !== "todos" && " de este deporte"}.</p>}
      <p className="origen">Canales de EE. UU. según ESPN, revisados a las {horaDe(new Date(hora).toISOString())}. Algunos piden suscripción. FamilyPicks no emite partidos.</p>
    </>
  );
}
