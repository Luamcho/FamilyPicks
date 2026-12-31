import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Espera, pct, useDatos } from "../comunes";
import { DEPORTES_VIVO, enlaceEspn, useDirecto, type EnDirecto } from "../directo";
import { firme, mismoDia, opcion, pickDe, texto } from "../juegos";
import { acierta } from "../calculo";
import { Cabezal, DEPORTES, Icono, Segmentos } from "../Piezas";
import { Analizar, Equipos, Fase, Sello } from "../Tarjetas";
import type { DeportePick, Pronosticos } from "../tipos";

const FASES = [["vivo", "En juego"], ["previo", "Próximos"], ["fin", "Terminados"]] as const;
export function PaginaEnVivo() {
  const { datos } = useDatos<Pronosticos>("pronosticos"), { partidos, hora, error } = useDirecto(DEPORTES_VIVO);
  const pedido = useSearchParams()[0].get("deporte"), [deporte, setDeporte] = useState<DeportePick | "todos">(DEPORTES_VIVO.find((d) => d === pedido) ?? "todos");
  const [elegida, setElegida] = useState<EnDirecto["estado"] | null>(null);
  const [cuantos, setCuantos] = useState(30);
  const cabecera = <Cabezal><h1>En vivo</h1><p className="entrada">Marcadores de hoy y cómo van los pronósticos. Se renuevan solos cada 45 segundos.</p></Cabezal>;
  if (!hora) return <>{cabecera}<Espera error={error} /></>;
  const juegos = new Map(datos?.juegos.map((j) => [j.id, j])), todos = [...partidos.values()].filter((x) => x.estado === "vivo" || mismoDia(x.fecha));
  // Se abre por lo que esté pasando: si no hay nada en juego, por lo siguiente.
  const fase = elegida ?? (todos.some((x) => x.estado === "vivo") ? "vivo" : todos.some((x) => x.estado === "previo") ? "previo" : "fin");
  const enFase = todos.filter((x) => x.estado === fase), xs = enFase.filter((x) => deporte === "todos" || x.dep === deporte)
    .sort((a, b) => Number(juegos.has(b.id)) - Number(juegos.has(a.id)) || (fase === "fin" ? b.fecha.localeCompare(a.fecha) : a.fecha.localeCompare(b.fecha)));
  return (
    <>
      {cabecera}
      <Segmentos nombre="Deporte" clase="pestanas" valor={deporte} elegir={(d) => { setDeporte(d); setCuantos(30); }} opciones={[["todos", <>Todos <small>{enFase.length}</small></>], ...DEPORTES.map(([d, t]): [DeportePick, React.ReactNode] => [d, <>{t} <small>{enFase.filter((x) => x.dep === d).length}</small></>])]} />
      <div className="barra"><Segmentos nombre="Fase" valor={fase} elegir={(f) => { setElegida(f); setCuantos(30); }} opciones={FASES.map(([f, t]) => [f, <>{t} <small>{todos.filter((x) => x.estado === f).length}</small></>])} /></div>
      {error && <p className="aviso">ESPN no responde. Estos son los últimos marcadores que llegaron.</p>}
      <section aria-label="Marcadores" className="fichas">{xs.slice(0, cuantos).map((x) => {
        const j = juegos.get(x.id), pick = j && pickDe(j), o = pick && firme(pick) ? opcion(j, pick.cod) : null, espn = x.enlace ?? enlaceEspn(x.dep, x.espn);
        return <article key={x.id} className="ficha">
          <div className="ficha-cab"><Fase e={{ fase: x.estado, reloj: x.reloj }} fecha={x.fecha} /><span className="meta"><Icono de={x.dep} />{j?.liga || x.liga}</span></div>
          <Equipos j={{ l: x.l, v: x.v, esc: x.esc.map((e) => e ?? null) }} g={x.estado === "previo" ? undefined : x.g} />
          {j && o && <p>Pick: <Analizar j={j} clase="sutil">{texto(o.cod, j.l, j.v)}</Analizar>, {pct(o.p)} {x.vale && <Sello ok={acierta(o.cod, x.g)} />}</p>}
          {x.tv.length > 0 && x.estado !== "fin" && <p className="nota">En EE. UU. por {x.tv.slice(0, 4).join(", ")}</p>}
          <div className="acciones">{j && <Analizar j={j} />}{espn && <a className="secundario" href={espn} target="_blank" rel="noreferrer">ESPN</a>}</div>
        </article>; })}</section>
      {xs.length === 0 && <p className="aviso info">{fase === "vivo" ? "No hay nada en juego ahora mismo." : fase === "previo" ? "No quedan partidos por empezar hoy." : "Todavía no ha terminado ningún partido hoy."}</p>}
      {xs.length > cuantos && <button type="button" className="secundario ver-mas" onClick={() => setCuantos(cuantos + 30)}>Ver más ({xs.length - cuantos})</button>}
      <p className="origen">Datos de ESPN, última consulta a las {new Date(hora).toLocaleTimeString("es-ES")}. Aquí no se emiten partidos: la cadena es la que anuncia ESPN.</p>
    </>
  );
}
