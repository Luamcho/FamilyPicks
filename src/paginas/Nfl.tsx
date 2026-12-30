import { deAmericana, sinMargen } from "../calculo";
import { Casilla, Espera, Origen, Reparto, Tabla, num, pct, signo, useDatos } from "../comunes";
import type { Nfl } from "../tipos";

const fecha = (d: string) => new Date(`${d}T12:00`).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });

export function PaginaNfl() {
  const { datos, error } = useDatos<Nfl>("nfl");
  if (!datos) return <><h1>NFL</h1><Espera error={error} /></>;
  const hoy = new Date().toLocaleDateString("sv-SE");
  const partidos = datos.partidos.filter((p) => p.dia >= hoy);
  return (
    <>
      <h1>NFL: el modelo contra el mercado</h1>
      <p className="entrada">El equipo de casa va primero. La casilla es la cuota justa según nfelo. Debajo está la probabilidad que da el mercado una vez quitado el margen. Al marcarla, el boleto ya trae la cuota del mercado.</p>
      <section aria-label="Próximos partidos">
        {partidos.length === 0 && <p className="aviso">No hay partidos próximos en los datos guardados. Ejecuta «npm run datos» para traer los siguientes.</p>}
        {partidos.map((p) => {
          const c = p.mercado?.map(deAmericana);
          const m = c && sinMargen(c);
          const base = { partido: `${p.visitante} en ${p.local}`, fuente: "nfelo" };
          return (
            <article key={p.id} className="partido">
              <div className="equipos"><strong>{p.local}</strong><strong>{p.visitante}</strong>
                <span>{fecha(p.dia)}, {p.hora} (hora del este). Semana {p.semana}{p.total ? `, total ${num(p.total, 1)}` : ""}</span></div>
              <div className="casillas dos">
                <Casilla {...base} id={`${p.id}-1`} signo="1" seleccion={`Gana ${p.local}`} p={p.p[0]} cuota={c?.[0]} />
                <Casilla {...base} id={`${p.id}-2`} signo="2" seleccion={`Gana ${p.visitante}`} p={p.p[1]} cuota={c?.[1]} />
                <Reparto p={p.p} />
                {m && <p className="mercado"><span>Mercado {pct(m[0])}</span><span>Mercado {pct(m[1])}</span></p>}
              </div>
            </article>
          );
        })}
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
