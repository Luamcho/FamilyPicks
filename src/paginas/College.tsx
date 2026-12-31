import { Espera, Origen, Tabla, num, signo, useDatos } from "../comunes";
import { PartidosDe } from "../PartidosDe";
import type { College } from "../tipos";

export function PaginaCollege({ vista }: { vista: string }) {
  const { datos, error } = useDatos<College>("college");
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
  return <><PartidosDe deporte="college" vacio="No hay partidos en los próximos diez días. La temporada va de finales de agosto a enero.">En las finales muchos jugadores descansan o cambian de equipo: míralo antes.</PartidosDe>{fuente}</>;
}
