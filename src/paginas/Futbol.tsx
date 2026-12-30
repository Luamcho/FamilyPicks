import { useMemo, useState } from "react";
import { Casilla, Espera, Origen, Reparto, Tabla, llano, num, useDatos } from "../comunes";
import type { ClubElo, Footy } from "../tipos";

export function Futbol() {
  const { datos, error } = useDatos<ClubElo>("clubelo");
  const footy = useDatos<Footy>("footystats");
  const [liga, setLiga] = useState("");
  const [q, setQ] = useState("");
  const proximos = useMemo(() => datos?.partidos.filter((p) => new Date(p.fecha).getTime() > Date.now()) ?? [], [datos]);
  const ligas = [...new Set(proximos.map((p) => p.liga))].sort();
  const t = llano(q);
  const vistos = proximos.filter((p) => (!liga || p.liga === liga) && (!t || llano(`${p.local} ${p.visitante}`).includes(t)));
  const dias = new Map<string, typeof vistos>();
  for (const p of vistos) {
    const d = new Date(p.fecha).toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
    dias.set(d, [...(dias.get(d) ?? []), p]);
  }
  return (
    <>
      <h1>Cuánto debería pagar cada partido</h1>
      <p className="entrada">Cada casilla muestra la cuota justa, sin el margen de la casa. Marca una y compárala con la que te ofrecen: si te pagan más, hay valor.</p>
      {!datos ? <Espera error={error} /> : (
        <section aria-label="Próximos partidos">
          <div className="filtros">
            <label>Liga
              <select value={liga} onChange={(e) => setLiga(e.target.value)}>
                <option value="">Todas</option>{ligas.map((l) => <option key={l}>{l}</option>)}
              </select>
            </label>
            <label>Equipo<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Arsenal" /></label>
          </div>
          {[...dias].map(([d, ps]) => (
            <div key={d} className="dia">
              <h2>{d}</h2>
              {ps.map((p) => {
                const partido = `${p.local} – ${p.visitante}`;
                const base = { partido, fuente: "Club Elo" };
                return (
                  <article key={p.id} className="partido">
                    <div className="equipos"><strong>{p.local}</strong><strong>{p.visitante}</strong>
                      <span>{new Date(p.fecha).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })}, {p.liga}</span></div>
                    <div className="casillas">
                      <Casilla {...base} id={`${p.id}-1`} signo="1" seleccion={`Gana ${p.local}`} p={p.p[0]} />
                      <Casilla {...base} id={`${p.id}-x`} signo="X" seleccion="Empate" p={p.p[1]} />
                      <Casilla {...base} id={`${p.id}-2`} signo="2" seleccion={`Gana ${p.visitante}`} p={p.p[2]} />
                      <Reparto p={p.p} />
                    </div>
                  </article>
                );
              })}
            </div>
          ))}
          {vistos.length === 0 && <p className="aviso">{proximos.length ? "Ningún partido coincide con el filtro." : "No quedan partidos próximos en los datos guardados. Ejecuta «npm run datos» para traer los siguientes."}</p>}
          <Origen nombre="Club Elo" url="https://clubelo.com" actualizado={datos.actualizado}>No tienen en cuenta lesiones ni alineaciones.</Origen>
        </section>
      )}
      <section>
        <h2>Goles, ambos marcan, córners y tarjetas</h2>
        {!footy.datos ? <Espera error={footy.error} /> : (
          <>
            {footy.datos.prueba && <p className="aviso">Son los de la Premier League {footy.datos.temporada}, ya terminada: es lo que FootyStats da gratis. Para la temporada actual hace falta su clave de pago.</p>}
            <Tabla nombre="Goles por equipo" filas={footy.datos.equipos} orden="over25" limite={10} columnas={[
              { clave: "equipo", titulo: "Equipo" },
              { clave: "goles", titulo: "Goles por partido", ver: (e) => num(e.goles, 2) },
              { clave: "over25", titulo: "Más de 2,5", ver: (e) => `${e.over25} %` },
              { clave: "btts", titulo: "Ambos marcan", ver: (e) => `${e.btts} %` },
              { clave: "corners", titulo: "Córners del partido", ver: (e) => num(e.corners, 1) },
              { clave: "tarjetas", titulo: "Tarjetas del equipo", ver: (e) => num(e.tarjetas, 1) },
              { clave: "xgf", titulo: "xG a favor", ver: (e) => num(e.xgf, 2) },
              { clave: "xgc", titulo: "xG en contra", ver: (e) => num(e.xgc, 2), menorPrimero: true },
            ]} />
            <Origen nombre="FootyStats" url="https://footystats.org" actualizado={footy.datos.actualizado} />
          </>
        )}
      </section>
      {datos && <section>
        <h2>Los 200 clubes con más Elo</h2>
        <Tabla nombre="Ranking Elo de clubes" filas={datos.clubes} orden="elo" limite={15} buscar="Buscar club o país" columnas={[
          { clave: "club", titulo: "Club" }, { clave: "pais", titulo: "País" },
          { clave: "elo", titulo: "Elo" }, { clave: "puesto", titulo: "Puesto", menorPrimero: true },
        ]} />
      </section>}
    </>
  );
}
