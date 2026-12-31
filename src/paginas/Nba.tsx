import { nba } from "../calculo";
import { Espera, Origen, Tabla, num, signo, useDatos } from "../comunes";
import { PartidosDe } from "../PartidosDe";
import type { Nba } from "../tipos";
import { Enfrentar } from "./Enfrentar";

export function PaginaNba({ vista }: { vista: string }) {
  const { datos, error } = useDatos<Nba>("nba");
  if (!datos) return <Espera error={error} />;
  const fuente = <Origen nombre="PBP Stats" url="https://www.pbpstats.com" actualizado={datos.actualizado} />;
  if (vista === "comparar") return (
    <section aria-label="Comparar equipos">
      <p className="entrada">Elige dos equipos para ver la cuota justa si jugaran hoy. No cuenta descansos ni lesiones.</p>
      <Enfrentar equipos={datos.equipos} calcular={(a, b) => {
        const r = nba(a, b);
        return { p: r.p, detalle: `Margen esperado: ${r.margen >= 0 ? a.equipo : b.equipo} por ${num(Math.abs(r.margen), 1)} puntos, contando 2,3 por jugar en casa.` };
      }} />
      {fuente}
    </section>
  );
  if (vista === "equipos") return (
    <section aria-label="Equipos">
      <p className="entrada">Temporada {datos.temporada}. Ataque y defensa son puntos anotados y recibidos por cada 100 posesiones; en defensa, menos es mejor.</p>
      <Tabla nombre="Equipos de la NBA" filas={datos.equipos} orden="neto" columnas={[
        { clave: "equipo", titulo: "Equipo" }, { clave: "pj", titulo: "Partidos" },
        { clave: "neto", titulo: "Diferencia", ver: (e) => signo(e.neto) },
        { clave: "ataque", titulo: "Ataque", ver: (e) => num(e.ataque, 1) },
        { clave: "defensa", titulo: "Defensa", ver: (e) => num(e.defensa, 1), menorPrimero: true },
        { clave: "ritmo", titulo: "Posesiones por partido", ver: (e) => num(e.ritmo, 1) },
      ]} />
      {fuente}
    </section>
  );
  return <><PartidosDe deporte="nba" vacio="No hay partidos de liga regular en los próximos días.">Las cuotas suelen salir uno o dos días antes. La probabilidad no sabe quién descansa ni quién está lesionado.</PartidosDe>{fuente}</>;
}
