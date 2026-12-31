import { hockey } from "../calculo";
import { Espera, Origen, Tabla, num, useDatos } from "../comunes";
import { PartidosDe } from "../PartidosDe";
import type { Hockey } from "../tipos";
import { Enfrentar } from "./Enfrentar";

export function PaginaHockey({ vista }: { vista: string }) {
  const { datos, error } = useDatos<Hockey>("hockey");
  if (!datos) return <Espera error={error} />;
  const fuente = <Origen nombre="MoneyPuck.com" url="https://moneypuck.com" actualizado={datos.actualizado}>Uso no comercial.</Origen>;
  const media = datos.equipos.reduce((s, e) => s + e.xgf, 0) / datos.equipos.length;
  if (vista === "comparar") return (
    <section aria-label="Comparar equipos">
      <p className="entrada">Elige dos equipos para ver la cuota justa si jugaran hoy. No sabe qué portero juega.</p>
      <Enfrentar equipos={datos.equipos} calcular={(a, b) => {
        const r = hockey(a, b, media);
        return { p: r.p, detalle: `Goles esperados: ${a.equipo} ${num(r.gl, 1)}, ${b.equipo} ${num(r.gv, 1)}. Incluye prórroga y penaltis, y una pequeña ventaja por jugar en casa.` };
      }} />
      {fuente}
    </section>
  );
  if (vista === "equipos") return (
    <section aria-label="Equipos">
      <p className="entrada">Temporada {datos.temporada}, todo por partido. Un equipo con más xG (goles esperados) que goles puede estar teniendo mala suerte.</p>
      <Tabla nombre="Equipos de la NHL" filas={datos.equipos} orden="xgPct" columnas={[
        { clave: "equipo", titulo: "Equipo" }, { clave: "pj", titulo: "Partidos" },
        { clave: "xgPct", titulo: "% de xG", ver: (e) => num(e.xgPct, 1) },
        { clave: "xgf", titulo: "xG a favor", ver: (e) => num(e.xgf, 2) },
        { clave: "xgc", titulo: "xG en contra", ver: (e) => num(e.xgc, 2), menorPrimero: true },
        { clave: "gf", titulo: "Goles a favor", ver: (e) => num(e.gf, 2) },
        { clave: "gc", titulo: "Goles en contra", ver: (e) => num(e.gc, 2), menorPrimero: true },
      ]} />
      {fuente}
    </section>
  );
  return <><PartidosDe deporte="hockey" vacio="No hay partidos de liga regular en los próximos días.">Las cuotas suelen salir uno o dos días antes. La probabilidad no sabe qué portero juega, y eso en hockey pesa mucho.</PartidosDe>{fuente}</>;
}
