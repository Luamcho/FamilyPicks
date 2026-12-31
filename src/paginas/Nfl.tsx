import { Espera, Origen, Tabla, signo, useDatos } from "../comunes";
import { PartidosDe } from "../PartidosDe";
import type { Nfl } from "../tipos";

export function PaginaNfl({ vista }: { vista: string }) {
  const { datos, error } = useDatos<Nfl>("nfl");
  if (!datos) return <Espera error={error} />;
  const fuente = <Origen nombre="nfelo" url="https://www.nfeloapp.com" actualizado={datos.actualizado}>
    Calendario y estadísticas de <a href="https://github.com/nflverse/nflverse-data" target="_blank" rel="noreferrer">nflverse</a> (CC BY 4.0). nfelo ya mira las cuotas del mercado, así que no es una opinión del todo independiente.
  </Origen>;
  if (vista === "equipos") return (
    <section aria-label="Equipos">
      <p className="entrada">Fuerza de cada equipo. EPA son los puntos esperados que añade el ataque: positivo es mejor que la media.</p>
      <Tabla nombre="Equipos de la NFL" filas={datos.equipos} orden="puntos" columnas={[
        { clave: "equipo", titulo: "Equipo" }, { clave: "elo", titulo: "nfelo" },
        { clave: "puntos", titulo: "Puntos sobre la media", ver: (e) => signo(e.puntos) },
        { clave: "pase", titulo: "EPA de pase por partido", ver: (e) => signo(e.pase) },
        { clave: "carrera", titulo: "EPA de carrera por partido", ver: (e) => signo(e.carrera) },
      ]} />
      {fuente}
    </section>
  );
  return <><PartidosDe deporte="nfl" vacio="Ahora mismo no hay partidos próximos. Los datos se renuevan cada día.">La probabilidad es la de nfelo.</PartidosDe>{fuente}</>;
}
