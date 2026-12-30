import { Espera, Origen, Tabla, num, signo, useDatos } from "../comunes";
import { NFL } from "../nombres";
import { Partidos } from "../Piezas";
import type { Nfl } from "../tipos";

export function PaginaNfl({ vista }: { vista: string }) {
  const { datos, error } = useDatos<Nfl>("nfl");
  if (!datos) return <Espera error={error} />;
  const fuente = <Origen nombre="nfelo" url="https://www.nfeloapp.com" actualizado={datos.actualizado}>
    Cuotas, calendario y estadísticas de <a href="https://github.com/nflverse/nflverse-data" target="_blank" rel="noreferrer">nflverse</a> (CC BY 4.0). nfelo ya mira las cuotas del mercado, así que no es una opinión del todo independiente.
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
  const partidos = datos.partidos.filter((p) => new Date(p.fecha).getTime() > Date.now())
    .map((p) => ({ ...p, nombres: [NFL[p.local] ?? p.local, NFL[p.visitante] ?? p.visitante] as [string, string] }));
  return (
    <section aria-label="Próximos partidos">
      <p className="entrada">Cuota justa de cada equipo según nfelo; el de casa va primero. Al lado, la probabilidad que da el mercado sin su margen.</p>
      {partidos.length === 0 && <p className="aviso info">Ahora mismo no hay partidos próximos. Los datos se renuevan cada día.</p>}
      <Partidos lista={partidos} fuente="nfelo" casa="nflverse" detalle={({ semana, total }) => `Semana ${semana}${total ? `, total ${num(total, 1)}` : ""}`} />
      {fuente}
    </section>
  );
}
