import { Espera, Origen, Tabla, num, signo, useDatos } from "../comunes";
import { NFL } from "../nombres";
import { Partidos } from "../Piezas";
import type { Nfl } from "../tipos";


export function PaginaNfl() {
  const { datos, error } = useDatos<Nfl>("nfl");
  if (!datos) return <><h1>NFL</h1><Espera error={error} /></>;
  const partidos = datos.partidos.filter((p) => new Date(p.fecha).getTime() > Date.now())
    .map((p) => ({ ...p, nombres: [NFL[p.local] ?? p.local, NFL[p.visitante] ?? p.visitante] as [string, string] }));
  return (
    <>
      <h1>NFL: el modelo contra el mercado</h1>
      <p className="entrada">El equipo de casa va primero. La casilla es la cuota justa según nfelo. Debajo está la probabilidad que da el mercado una vez quitado el margen. Al marcarla, el boleto ya trae la cuota del mercado.</p>
      <section aria-label="Próximos partidos">
        {partidos.length === 0 && <p className="aviso">No hay partidos próximos en los datos guardados. Ejecuta «npm run datos» para traer los siguientes.</p>}
        <Partidos lista={partidos} fuente="nfelo" casa="nflverse" detalle={(p) => { const { semana, total } = p as (typeof partidos)[number]; return `. Semana ${semana}${total ? `, total ${num(total, 1)}` : ""}`; }} />
        <Origen nombre="nfelo" url="https://www.nfeloapp.com" actualizado={datos.actualizado}>
          Cuotas, calendario y estadísticas de <a href="https://github.com/nflverse/nflverse-data" target="_blank" rel="noreferrer">nflverse</a> (CC BY 4.0). nfelo ya mira las cuotas del mercado, así que no es una opinión del todo independiente.
        </Origen>
      </section>
      <section>
        <h2>Fuerza de cada equipo</h2>
        <Tabla nombre="Equipos de la NFL" filas={datos.equipos} orden="puntos" limite={16} columnas={[
          { clave: "equipo", titulo: "Equipo" }, { clave: "elo", titulo: "nfelo" },
          { clave: "puntos", titulo: "Puntos sobre la media", ver: (e) => signo(e.puntos) },
          { clave: "pase", titulo: "EPA de pase por partido", ver: (e) => signo(e.pase) },
          { clave: "carrera", titulo: "EPA de carrera por partido", ver: (e) => signo(e.carrera) },
        ]} />
        <p className="nota">EPA son los puntos esperados que añade el ataque. Positivo es mejor que la media.</p>
      </section>
    </>
  );
}
