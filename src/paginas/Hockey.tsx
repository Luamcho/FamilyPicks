import { hockey } from "../calculo";
import { Espera, Origen, Tabla, num, useDatos } from "../comunes";
import type { Hockey } from "../tipos";
import { Enfrentar } from "./Enfrentar";

export function PaginaHockey() {
  const { datos, error } = useDatos<Hockey>("hockey");
  if (!datos) return <><h1>Hockey</h1><Espera error={error} /></>;
  const media = datos.equipos.reduce((s, e) => s + e.xgf, 0) / datos.equipos.length;
  return (
    <>
      <h1>NHL: enfrenta a dos equipos</h1>
      <p className="entrada">Estimación propia y sencilla con los goles esperados (xG) de MoneyPuck. No sabe qué portero juega ni quién está lesionado, y eso en hockey pesa mucho.</p>
      <Enfrentar equipos={datos.equipos} fuente="estimación propia con xG de MoneyPuck" calcular={(a, b) => {
        const r = hockey(a, b, media);
        return { p: r.p, detalle: `Goles esperados: ${a.equipo} ${num(r.gl, 1)}, ${b.equipo} ${num(r.gv, 1)}. Incluye prórroga y penaltis, y una pequeña ventaja por jugar en casa.` };
      }} />
      <section>
        <h2>Equipos, temporada {datos.temporada}</h2>
        <Tabla nombre="Equipos de la NHL" filas={datos.equipos} orden="xgPct" limite={16} columnas={[
          { clave: "equipo", titulo: "Equipo" }, { clave: "pj", titulo: "Partidos" },
          { clave: "xgPct", titulo: "% de xG", ver: (e) => num(e.xgPct, 1) },
          { clave: "xgf", titulo: "xG a favor", ver: (e) => num(e.xgf, 2) },
          { clave: "xgc", titulo: "xG en contra", ver: (e) => num(e.xgc, 2), menorPrimero: true },
          { clave: "gf", titulo: "Goles a favor", ver: (e) => num(e.gf, 2) },
          { clave: "gc", titulo: "Goles en contra", ver: (e) => num(e.gc, 2), menorPrimero: true },
        ]} />
        <p className="nota">Todo por partido. Un equipo con más xG que goles puede estar teniendo mala suerte.</p>
        <Origen nombre="MoneyPuck.com" url="https://moneypuck.com" actualizado={datos.actualizado}>Uso no comercial.</Origen>
      </section>
    </>
  );
}
