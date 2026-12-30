import { elo } from "../calculo";
import { Espera, Origen, Tabla, num, signo, useDatos } from "../comunes";
import type { Beisbol, Criquet } from "../tipos";
import { Enfrentar } from "./Enfrentar";

export function PaginaBeisbol() {
  const { datos, error } = useDatos<Beisbol>("beisbol");
  if (!datos) return <><h1>Béisbol</h1><Espera error={error} /></>;
  return (
    <>
      <h1>MLB: quién mereció más de lo que logró</h1>
      <p className="entrada">El xwOBA mide la calidad del contacto, sin la suerte. Si está por encima del wOBA real, el equipo mereció mejores resultados. Datos de {datos.temporada}.</p>
      <Tabla nombre="Equipos de la MLB" filas={datos.equipos} orden="dif" columnas={[
        { clave: "equipo", titulo: "Equipo" },
        { clave: "dif", titulo: "Diferencia de xwOBA", ver: (e) => signo(e.dif, 3) },
        { clave: "xwoba", titulo: "xwOBA al bate", ver: (e) => num(e.xwoba, 3) },
        { clave: "woba", titulo: "wOBA al bate", ver: (e) => num(e.woba, 3) },
        { clave: "xwobaC", titulo: "xwOBA permitido", ver: (e) => num(e.xwobaC, 3), menorPrimero: true },
        { clave: "wobaC", titulo: "wOBA permitido", ver: (e) => num(e.wobaC, 3), menorPrimero: true },
      ]} />
      <Origen nombre="Baseball Savant" url="https://baseballsavant.mlb.com" actualizado={datos.actualizado} />
    </>
  );
}

export function PaginaCriquet() {
  const { datos, error } = useDatos<Criquet>("criquet");
  if (!datos) return <><h1>Críquet</h1><Espera error={error} /></>;
  return (
    <>
      <h1>Críquet T20: enfrenta a dos selecciones</h1>
      <p className="entrada">Ranking Elo propio, calculado con {num(datos.partidos)} partidos masculinos de Cricsheet hasta el {new Date(`${datos.hasta}T12:00`).toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" })}. No cuenta el campo ni las alineaciones.</p>
      <Enfrentar neutral equipos={datos.equipos} fuente="Elo propio con datos de Cricsheet" calcular={(a, b) => ({
        p: elo(a.elo, b.elo), detalle: `Entre estas selecciones, el favorito de este Elo ganó el ${num(datos.acierto, 1)} % de ${num(datos.medidos)} partidos.`,
      })} />
      <section>
        <h2>Selecciones principales</h2>
        <Tabla nombre="Selecciones de críquet" filas={datos.equipos} orden="elo" columnas={[
          { clave: "equipo", titulo: "Selección" }, { clave: "elo", titulo: "Elo" },
          { clave: "pj", titulo: "Partidos" }, { clave: "victorias", titulo: "Victorias", ver: (e) => `${e.victorias} %` },
        ]} />
        <Origen nombre="Cricsheet" url="https://cricsheet.org" actualizado={datos.actualizado}>
          Licencia <a href="https://opendatacommons.org/licenses/by/1-0/" target="_blank" rel="noreferrer">ODC-By</a>.
        </Origen>
      </section>
    </>
  );
}
