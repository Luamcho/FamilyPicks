import { useMemo, useState } from "react";
import { Casilla, Espera, Origen, Tabla, llano, num, useDatos } from "../comunes";
import { Fila, PorDias } from "../Piezas";
import type { ClubElo, Footy } from "../tipos";

export const Futbol = ({ vista }: { vista: string }) => (vista === "goles" ? <Goles /> : vista === "ranking" ? <Ranking /> : <Proximos />);

function Proximos() {
  const { datos, error } = useDatos<ClubElo>("clubelo");
  const [liga, setLiga] = useState("");
  const [q, setQ] = useState("");
  const [todos, setTodos] = useState(false);
  const proximos = useMemo(() => datos?.partidos.filter((p) => new Date(p.fecha).getTime() > Date.now()) ?? [], [datos]);
  const ligas = [...new Set(proximos.map((p) => p.liga))].sort();
  const t = llano(q);
  const vistos = proximos.filter((p) => (!liga || p.liga === liga) && (!t || llano(`${p.local} ${p.visitante}`).includes(t)));
  const lista = todos ? vistos : vistos.slice(0, 15);
  return (
    <>
      <p className="entrada">Cuánto debería pagar cada resultado, sin el margen de la casa. Si a ti te pagan más, hay valor. El equipo de casa va primero.</p>
      {!datos ? <Espera error={error} /> : (
        <section aria-label="Próximos partidos">
          <div className="filtros">
            <label>Liga
              <select value={liga} onChange={(e) => { setLiga(e.target.value); setTodos(false); }}>
                <option value="">Todas</option>{ligas.map((l) => <option key={l}>{l}</option>)}
              </select>
            </label>
            <label>Equipo<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Arsenal" /></label>
          </div>
          <PorDias lista={lista}>{(p) => {
            const base = { partido: `${p.local} – ${p.visitante}`, fuente: "Club Elo" };
            return (
              <Fila key={p.id} fecha={p.fecha} detalle={p.liga} tres>
                <Casilla {...base} id={`${p.id}-1`} signo={p.local} seleccion={`Gana ${p.local}`} p={p.p[0]} />
                <Casilla {...base} id={`${p.id}-x`} signo="Empate" seleccion="Empate" p={p.p[1]} />
                <Casilla {...base} id={`${p.id}-2`} signo={p.visitante} seleccion={`Gana ${p.visitante}`} p={p.p[2]} />
              </Fila>
            );
          }}</PorDias>
          {vistos.length > lista.length && <button type="button" className="secundario ver-mas" onClick={() => setTodos(true)}>Ver los {vistos.length} partidos</button>}
          {vistos.length === 0 && <p className="aviso info">{proximos.length ? "Ningún partido coincide con el filtro." : "Ahora mismo no hay partidos próximos. Los datos se renuevan cada día."}</p>}
          <Origen nombre="Club Elo" url="https://clubelo.com" actualizado={datos.actualizado}>No tienen en cuenta lesiones ni alineaciones.</Origen>
        </section>
      )}
    </>
  );
}

function Goles() {
  const { datos, error } = useDatos<Footy>("footystats");
  if (!datos) return <Espera error={error} />;
  return (
    <section aria-label="Goles, ambos marcan, córners y tarjetas">
      <p className="entrada">Goles, ambos marcan, córners y tarjetas de cada equipo. Toca una columna para ordenar.</p>
      {datos.prueba && <p className="aviso">Son los de la Premier League {datos.temporada}, ya terminada: es lo que FootyStats da gratis. Para la temporada actual hace falta su clave de pago.</p>}
      <Tabla nombre="Goles por equipo" filas={datos.equipos} orden="over25" columnas={[
        { clave: "equipo", titulo: "Equipo" },
        { clave: "goles", titulo: "Goles por partido", ver: (e) => num(e.goles, 2) },
        { clave: "over25", titulo: "Más de 2,5", ver: (e) => `${e.over25} %` },
        { clave: "btts", titulo: "Ambos marcan", ver: (e) => `${e.btts} %` },
        { clave: "corners", titulo: "Córners del partido", ver: (e) => num(e.corners, 1) },
        { clave: "tarjetas", titulo: "Tarjetas del equipo", ver: (e) => num(e.tarjetas, 1) },
        { clave: "xgf", titulo: "xG a favor", ver: (e) => num(e.xgf, 2) },
        { clave: "xgc", titulo: "xG en contra", ver: (e) => num(e.xgc, 2), menorPrimero: true },
      ]} />
      <Origen nombre="FootyStats" url="https://footystats.org" actualizado={datos.actualizado} />
    </section>
  );
}

function Ranking() {
  const { datos, error } = useDatos<ClubElo>("clubelo");
  if (!datos) return <Espera error={error} />;
  return (
    <section aria-label="Ranking de clubes">
      <p className="entrada">Los 200 clubes con más Elo, la nota de fuerza que usa Club Elo para sus probabilidades.</p>
      <Tabla nombre="Ranking Elo de clubes" filas={datos.clubes} orden="elo" limite={25} buscar="Buscar club o país" columnas={[
        { clave: "club", titulo: "Club" }, { clave: "pais", titulo: "País" },
        { clave: "elo", titulo: "Elo" }, { clave: "puesto", titulo: "Puesto", menorPrimero: true },
      ]} />
      <Origen nombre="Club Elo" url="https://clubelo.com" actualizado={datos.actualizado} />
    </section>
  );
}
