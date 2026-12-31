import { Espera, Origen, Tabla, num, useDatos } from "../comunes";
import { PartidosDe } from "../PartidosDe";
import type { ClubElo, Footy } from "../tipos";

export const Futbol = ({ vista }: { vista: string }) => (vista === "goles" ? <Goles /> : vista === "ranking" ? <Ranking /> : <Proximos />);

const Proximos = () => <PartidosDe deporte="futbol" vacio="Ahora mismo no hay partidos próximos. Los datos se renuevan cada día." />;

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
