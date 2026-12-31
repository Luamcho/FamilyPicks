import { Link } from "react-router-dom";
import { useDatos } from "./comunes";
import { enlaceEspn, useDirecto, type EnDirecto } from "./directo";
import { DEPORTES, Icono } from "./Piezas";
import { Analizar, Equipos, Fase } from "./Tarjetas";
import type { DeportePick, Pronosticos } from "./tipos";

const TOPE = 8, NOMBRE = Object.fromEntries(DEPORTES) as Record<DeportePick, string>;
/** Partidos en juego de unos deportes, con su marcador. Primero los que tienen pronóstico. */
export function Marcadores({ deportes, directo }: { deportes: DeportePick[]; directo: ReturnType<typeof useDirecto> }) {
  const { datos } = useDatos<Pronosticos>("pronosticos"), juegos = new Map(datos?.juegos.map((j) => [j.id, j]));
  if (!directo.hora) return <p className="nota en-juego" role="status">{directo.error ? "ESPN no responde ahora: los marcadores volverán en cuanto conteste." : "Buscando partidos en juego…"}</p>;
  const vivos = (d: DeportePick) => [...directo.partidos.values()].filter((x) => x.dep === d && x.estado === "vivo").sort((a, b) => Number(juegos.has(b.id)) - Number(juegos.has(a.id)) || a.fecha.localeCompare(b.fecha));
  const grupos = deportes.map((d) => ({ d, xs: vivos(d) }));
  const tarjeta = (x: EnDirecto) => {
    const j = juegos.get(x.id), dentro = <><div className="ficha-cab"><Fase e={{ fase: "vivo", reloj: x.reloj }} fecha={x.fecha} />{x.dep === "futbol" && <span className="meta">{j?.liga || x.liga}</span>}</div><Equipos j={{ l: x.l, v: x.v, esc: x.esc.map((e) => e ?? null) }} g={x.g} /></>;
    return <li key={x.id}>{j ? <Analizar j={j} clase="marcador">{dentro}</Analizar> : <a className="marcador" href={x.enlace ?? enlaceEspn(x.dep, x.espn)} target="_blank" rel="noreferrer">{dentro}</a>}</li>;
  };
  return (
    <section className="en-juego" aria-label="Partidos en juego">
      {grupos.map(({ d, xs }) => <div key={d}>
        <h2><Icono de={d} />{NOMBRE[d]} en vivo</h2>
        {xs.length ? <ul>{xs.slice(0, TOPE).map(tarjeta)}</ul> : <p className="nota">Ahora mismo no se juega ningún partido.</p>}
        {xs.length > TOPE && <p><Link to={`/en-vivo?deporte=${d}`}>Ver los {xs.length} en juego</Link></p>}
      </div>)}
    </section>
  );
}
/** Lo mismo para la página de un deporte, que no pide marcadores por su cuenta. */
export const MarcadoresDe = ({ deporte }: { deporte: DeportePick }) => <Marcadores deportes={[deporte]} directo={useDirecto([deporte])} />;
