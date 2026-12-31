import { Link } from "react-router-dom";
import { usePronosticos } from "./cuotas";
import { useDirecto, type EnDirecto } from "./directo";
import { DEPORTES, Icono } from "./Piezas";
import { Analizar, Equipos, Fase } from "./Tarjetas";
import type { DeportePick } from "./tipos";

const TOPE = 8, NOMBRE = Object.fromEntries(DEPORTES) as Record<DeportePick, string>;
/** Partidos en juego de unos deportes, con su marcador. Primero los que tienen pronóstico. En la portada solo salen los deportes con algo en juego. */
export function Marcadores({ deportes, directo, portada }: { portada?: boolean; deportes: DeportePick[]; directo: ReturnType<typeof useDirecto> }) {
  const { datos } = usePronosticos(), juegos = new Map(datos?.juegos.map((j) => [j.id, j]));
  if (!directo.hora) return <p className="nota en-juego" role="status">{directo.error ? "ESPN no responde ahora: los marcadores volverán en cuanto conteste." : "Buscando partidos en juego…"}</p>;
  const vivos = (d: DeportePick) => [...directo.partidos.values()].filter((x) => x.dep === d && x.estado === "vivo").sort((a, b) => Number(juegos.has(b.id)) - Number(juegos.has(a.id)) || a.fecha.localeCompare(b.fecha));
  const todos = deportes.map((d) => ({ d, xs: vivos(d) })), grupos = portada ? todos.filter((g) => g.xs.length > 0) : todos;
  if (!grupos.length) return <p className="nota en-juego">Ahora mismo no se juega ningún partido.</p>;
  const tarjeta = (x: EnDirecto) => {
    const j = juegos.get(x.id), dentro = <><div className="ficha-cab"><Fase e={{ fase: "vivo", reloj: x.reloj }} fecha={x.fecha} />{x.dep === "futbol" && <span className="meta">{j?.liga || x.liga}</span>}</div><Equipos j={{ l: x.l, v: x.v, esc: x.esc.map((e) => e ?? null) }} g={x.g} /></>;
    return <li key={x.id}><Analizar j={x} clase="marcador">{dentro}</Analizar></li>;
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
