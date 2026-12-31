import { useState } from "react";
import { Espera, Origen, Tabla, llano, num, signo, useDatos } from "../comunes";
import { Partidos } from "../Piezas";
import type { College } from "../tipos";

export function PaginaCollege({ vista }: { vista: string }) {
  const { datos, error } = useDatos<College>("college");
  const [q, setQ] = useState("");
  const [todos, setTodos] = useState(false);
  if (!datos) return <Espera error={error} />;
  const fuente = <Origen nombre="ESPN" url="https://www.espn.com/college-football/fpi" actualizado={datos.actualizado}>Pronóstico FPI, calendario y cuotas del mercado.</Origen>;
  if (vista === "equipos") return (
    <section aria-label="Equipos">
      <p className="entrada">Fuerza de cada equipo de primera división (FBS), temporada {datos.temporada}. El FPI son los puntos por los que ganaría a un equipo medio. Ataque, defensa y equipos especiales van de 0 a 100, y 50 es lo normal.</p>
      <Tabla nombre="Equipos de fútbol americano universitario" filas={datos.equipos} orden="fpi" limite={25} buscar="Buscar equipo" columnas={[
        { clave: "equipo", titulo: "Equipo" },
        { clave: "fpi", titulo: "FPI", ver: (e) => signo(e.fpi) },
        { clave: "ganados", titulo: "Ganados" }, { clave: "perdidos", titulo: "Perdidos", menorPrimero: true },
        { clave: "ataque", titulo: "Ataque", ver: (e) => num(e.ataque, 1) },
        { clave: "defensa", titulo: "Defensa", ver: (e) => num(e.defensa, 1) },
        { clave: "especiales", titulo: "Equipos especiales", ver: (e) => num(e.especiales, 1) },
      ]} />
      {fuente}
    </section>
  );
  const proximos = datos.partidos.filter((p) => new Date(p.fecha).getTime() > Date.now());
  const t = llano(q), vistos = proximos.filter((p) => !t || llano(p.nombres.join(" ")).includes(t));
  const lista = todos ? vistos : vistos.slice(0, 20);
  return (
    <section aria-label="Próximos partidos">
      <p className="entrada">Fútbol americano universitario. Cuota justa de cada equipo: el pronóstico de ESPN corregido con las cuotas del mercado, que aciertan más. En las finales muchos jugadores descansan o cambian de equipo: míralo antes.</p>
      {proximos.length > 8 && <div className="filtros"><label>Equipo<input type="search" value={q} onChange={(e) => { setQ(e.target.value); setTodos(false); }} placeholder="Georgia" /></label></div>}
      {vistos.length === 0 && <p className="aviso info">{proximos.length ? "Ningún partido coincide con el filtro." : "No hay partidos en los próximos diez días. La temporada va de finales de agosto a enero."}</p>}
      <Partidos lista={lista} fuente="ESPN (FPI) y cuotas del mercado" detalle={(p) => p.detalle} />
      {vistos.length > lista.length && <button type="button" className="secundario ver-mas" onClick={() => setTodos(true)}>Ver los {vistos.length} partidos</button>}
      {fuente}
    </section>
  );
}
