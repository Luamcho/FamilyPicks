import { useState } from "react";
import { Espera, llano, pct } from "./comunes";
import { usePronosticos } from "./cuotas";
import { hora as horaDe, opcion } from "./juegos";
import { Fila, Nivel, PorDias } from "./Piezas";
import { Analizar, Cuota } from "./Tarjetas";
import type { DeportePick } from "./tipos";

const TOPE = 20;
/** Próximos partidos de un deporte con la cuota de cada resultado. Tocar uno abre su análisis. */
export function PartidosDe({ deporte, vacio, children }: { deporte: DeportePick; vacio: string; children?: React.ReactNode }) {
  const { datos, error, hora } = usePronosticos();
  const [liga, setLiga] = useState(""), [q, setQ] = useState(""), [todos, setTodos] = useState(false);
  if (!datos) return <Espera error={error} />;
  const proximos = datos.juegos.filter((j) => j.dep === deporte && new Date(j.fecha).getTime() > Date.now()), ligas = [...new Set(proximos.map((j) => j.liga))].sort(), t = llano(q);
  const vistos = proximos.filter((j) => (!liga || j.liga === liga) && (!t || llano(`${j.l} ${j.v}`).includes(t))), lista = todos ? vistos : vistos.slice(0, TOPE);
  return (
    <section aria-label="Próximos partidos">
      <p className="entrada">Lo que paga ahora cada resultado y qué probabilidad tiene. El equipo de casa va primero. {children}</p>
      {proximos.length > 8 && <div className="filtros">
        {ligas.length > 1 && <label>Liga<select value={liga} onChange={(e) => { setLiga(e.target.value); setTodos(false); }}><option value="">Todas</option>{ligas.map((l) => <option key={l}>{l}</option>)}</select></label>}
        <label>Equipo<input type="search" value={q} onChange={(e) => { setQ(e.target.value); setTodos(false); }} /></label></div>}
      <PorDias lista={lista}>{(j) => (
        <Fila key={j.id} fecha={j.fecha} detalle={j.detalle ?? (ligas.length > 1 ? j.liga : undefined)} tres={j.p.length === 3}>
          {(j.p.length === 3 ? ["1", "X", "2"] : ["1", "2"]).map((cod) => { const o = opcion(j, cod)!; return (
            <Analizar key={cod} j={j} clase="casilla"><span className="signo">{cod === "X" ? "Empate" : cod === "1" ? j.l : j.v}</span><Cuota j={j} o={o} /><span className="prob">{pct(o.p)}</span><Nivel p={o.p} /></Analizar>); })}
        </Fila>)}</PorDias>
      {vistos.length > lista.length && <button type="button" className="secundario ver-mas" onClick={() => setTodos(true)}>Ver los {vistos.length} partidos</button>}
      {vistos.length === 0 && <p className="aviso info">{proximos.length ? "Ningún partido coincide con el filtro." : vacio}</p>}
      <NotaCuotas hora={hora} />
    </section>
  );
}
export const NotaCuotas = ({ hora }: { hora: number | null }) => <p className="origen">Cuotas de DraftKings, que publica ESPN{hora && `, revisadas a las ${horaDe(new Date(hora).toISOString())}`}. Se actualizan solas mientras tengas la página abierta. En tu casa de apuestas pueden variar un poco.</p>;
