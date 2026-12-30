import { nba } from "../calculo";
import { Espera, Origen, Tabla, num, signo, useDatos } from "../comunes";
import type { Nba } from "../tipos";
import { Enfrentar } from "./Enfrentar";

export function PaginaNba() {
  const { datos, error } = useDatos<Nba>("nba");
  if (!datos) return <><h1>NBA</h1><Espera error={error} /></>;
  return (
    <>
      <h1>NBA: enfrenta a dos equipos</h1>
      <p className="entrada">Estimación propia y sencilla con los puntos por 100 posesiones de PBP Stats. No sabe quién descansa ni quién está lesionado: míralo antes.</p>
      <Enfrentar equipos={datos.equipos} fuente="estimación propia con datos de PBP Stats" calcular={(a, b) => {
        const r = nba(a, b);
        return { p: r.p, detalle: `Margen esperado: ${r.margen >= 0 ? a.equipo : b.equipo} por ${num(Math.abs(r.margen), 1)} puntos, contando 2,3 por jugar en casa.` };
      }} />
      <section>
        <h2>Equipos, temporada {datos.temporada}</h2>
        <Tabla nombre="Equipos de la NBA" filas={datos.equipos} orden="neto" limite={15} columnas={[
          { clave: "equipo", titulo: "Equipo" }, { clave: "pj", titulo: "Partidos" },
          { clave: "neto", titulo: "Diferencia", ver: (e) => signo(e.neto) },
          { clave: "ataque", titulo: "Ataque", ver: (e) => num(e.ataque, 1) },
          { clave: "defensa", titulo: "Defensa", ver: (e) => num(e.defensa, 1), menorPrimero: true },
          { clave: "ritmo", titulo: "Posesiones por partido", ver: (e) => num(e.ritmo, 1) },
        ]} />
        <p className="nota">Ataque y defensa son puntos anotados y recibidos por cada 100 posesiones. En defensa, menos es mejor.</p>
        <Origen nombre="PBP Stats" url="https://www.pbpstats.com" actualizado={datos.actualizado} />
      </section>
    </>
  );
}
