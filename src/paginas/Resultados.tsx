import { useState } from "react";
import { NavLink, Navigate, useParams } from "react-router-dom";
import { Espera, num, pct, signo, useDatos } from "../comunes";
import { MINIMO, UN_ANO, picksDe, porFecha, resumir, terminados, type Resumen } from "../historial";
import { Cabezal, DEPORTES, Icono, Luces, Segmentos } from "../Piezas";
import type { Deporte, Pasados, Picks } from "../tipos";
import { titulo } from "./Picks";

const TRAMOS = [MINIMO, 0.7, 0.75, 0.8, 1.01];
const LIGA = { nfl: "nfl", college: "college-football", nba: "nba", hockey: "nhl" };
type ConAno = keyof typeof LIGA;
const NOMBRE = Object.fromEntries(DEPORTES) as Record<Deporte, string>;

export function Resultados() {
  const { deporte = "nba" } = useParams();
  if (!(deporte in NOMBRE)) return <Navigate to="/resultados" replace />;
  return (
    <>
      <Cabezal><h1>¿Se cumplen las probabilidades?</h1>
      <p className="entrada">Lo que esta web habría dicho antes de cada partido, contra el resultado real de ESPN. Siempre los últimos 12 meses.</p></Cabezal>
      <Generales />
      <section>
        <h2>Detalle por deporte</h2>
        <nav className="pestanas" aria-label="Deporte del historial">
          {DEPORTES.map(([d, t]) => <NavLink key={d} to={`/resultados/${d}`} className={d === deporte ? "active" : undefined} aria-current={d === deporte ? "page" : undefined}><Icono de={d} />{t}</NavLink>)}
        </nav>
        {deporte === "futbol" ? <Futbol /> : <UltimoAno key={deporte} deporte={deporte as ConAno} />}
      </section>
    </>
  );
}

const izq = (v: number) => ({ left: `${Math.min(100, Math.max(0, (v - 0.5) * 200))}%` });
function Tabla({ filas, clase, nombre, primera }: { filas: Resumen[]; clase: string; nombre: string; primera: string }) {
  return (
    <div className="marco-tabla" tabIndex={0} role="region" aria-label={nombre}><table className={`acierto ${clase}`}>
      <thead><tr>
        <th><span className="cab">{primera}</span></th><th><span className="cab">Previsto</span></th><th><span className="cab">Acertó</span></th>
        <th><span className="cab"><i className="previsto" />Previsto<i className="real" />Real</span></th>
        <th><span className="cab">Picks</span></th><th><span className="cab">Saldo por 100</span></th></tr></thead>
      <tbody>{filas.map((f) => <tr key={f.nombre}><td>{f.nombre}</td><td>{pct(f.previsto, 1)}</td><td><strong>{pct(f.real, 1)}</strong></td>
        <td className="pista-celda"><span className="pista" aria-hidden><i className="previsto" style={izq(f.previsto)} /><i className="real" style={izq(f.real)} /></span></td>
        <td>{num(f.n)}</td><td>{signo(f.saldo)}</td></tr>)}</tbody>
    </table></div>
  );
}

function Generales() {
  const cargas = [useDatos<Pasados>("pasados-nfl"), useDatos<Pasados>("pasados-college"), useDatos<Pasados>("pasados-nba"), useDatos<Pasados>("pasados-hockey")];
  if (cargas.some((c) => !c.datos)) return <Espera error={cargas.some((c) => c.error)} />;
  const filas = cargas.map((c, i) => resumir(["NFL", "College", "NBA", "Hockey"][i], picksDe(terminados(c.datos!)))).filter((f) => f.n);
  return (
    <section aria-label="Resumen de los últimos 12 meses">
      <Tabla filas={filas} clase="resumen" nombre="Acierto por deporte" primera="Deporte" />
      <p className="nota">Cuentan los favoritos con un 65 % o más. El saldo es lo que habría dejado de media apostar 100 a cada uno: acertar mucho no basta para ganar dinero, porque los favoritos pagan poco.</p>
    </section>
  );
}

/** Club Elo no guarda pronósticos antiguos: en fútbol solo cuentan los picks apuntados aquí. */
function Futbol() {
  const { datos, error } = useDatos<Picks>("picks");
  if (!datos) return <Espera error={error} />;
  const cerrados = datos.historial.filter((k) => k.acierto != null && k.deporte === "futbol" && Date.now() - new Date(k.fecha).getTime() < UN_ANO).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const aciertos = cerrados.filter((k) => k.acierto).length;
  if (!cerrados.length) return <p className="aviso info">En fútbol la comparación empieza ahora: Club Elo no publica sus pronósticos antiguos. La web apunta cada pick antes de empezar y aquí verás cuántos aciertan, también los fallos.</p>;
  return (
    <>
      <p>De {cerrados.length} picks terminados han acertado <strong>{aciertos}</strong> ({pct(aciertos / cerrados.length)}). Lo previsto eran {num(cerrados.reduce((s, k) => s + k.p, 0), 1)}.{cerrados.length < 100 && " Son pocos para sacar conclusiones: espera a tener al menos 100."}</p>
      <div className="marco-tabla" tabIndex={0} role="region" aria-label="Últimos picks de fútbol terminados"><table>
        <thead><tr>{["Pick", "Previsto", "Resultado"].map((c) => <th key={c}><span className="cab">{c}</span></th>)}</tr></thead>
        <tbody>{cerrados.slice(0, 20).map((k) => <tr key={k.id}><td>{titulo(k)}</td><td>{pct(k.p)}</td><td><span className={`sello ${k.acierto ? "bien" : "mal"}`}>{k.acierto ? "Acertó" : "Falló"} {k.goles?.join("-")}</span></td></tr>)}</tbody>
      </table></div>
    </>
  );
}

function UltimoAno({ deporte }: { deporte: ConAno }) {
  const { datos, error } = useDatos<Pasados>(`pasados-${deporte}`);
  const [ver, setVer] = useState<"picks" | "todos">("picks");
  const [cuantos, setCuantos] = useState(10);
  if (!datos) return <Espera error={error} />;
  const todos = terminados(datos), picks = picksDe(todos);
  if (!picks.length) return <p className="aviso info">Todavía no hay partidos terminados que comparar.</p>;
  const filas = [
    ...TRAMOS.slice(0, -1).map((a, i) => resumir(TRAMOS[i + 2] ? `${num(a * 100)} a ${num(TRAMOS[i + 1] * 100)} %` : `${num(a * 100)} % o más`, picks.filter((x) => x.pf >= a && x.pf < TRAMOS[i + 1]))),
    resumir("Todos", picks),
  ].filter((f) => f.n);
  const apuntados = picks.filter((x) => x.d).length;
  const lista = ver === "picks" ? picks : todos;
  return (
    <>
      <figure className="tira"><Luces aciertos={[...picks].sort(porFecha).map((x) => x.ok)} />
        <figcaption><i className="luz si" />Acertó <i className="luz" />Falló <span>Una luz por pick, del más antiguo al más nuevo.</span></figcaption></figure>
      <h3>Según lo favorito que era</h3>
      <Tabla filas={filas} clase="cumplen" nombre={`Acierto del último año, ${NOMBRE[deporte]}`} primera="Favorito con" />
      <p className="nota">Fíjate sobre todo en la última fila: con menos de 100 partidos, varios puntos de diferencia pueden ser pura suerte.{" "}
        {apuntados ? `${num(apuntados)} se apuntaron antes de empezar; el resto se ha calculado hacia atrás,` : "Está calculado hacia atrás,"} solo con lo que se sabía antes de cada partido.</p>

      <div className="barra titulada"><h3>Partido a partido</h3>
        <Segmentos nombre="Partidos que se ven" valor={ver} elegir={(v) => { setVer(v); setCuantos(10); }} opciones={[["picks", "Solo picks"], ["todos", "Todos"]]} /></div>
      <div className="marco-tabla comparados" tabIndex={0} role="region" aria-label={`Partidos pasados, ${NOMBRE[deporte]}`}><table>
        <thead><tr>{["La web decía", "Probabilidad", "¿Acertó?", "Resultado en ESPN", "Fecha"].map((c) => <th key={c}><span className="cab">{c}</span></th>)}</tr></thead>
        <tbody>{lista.slice(0, cuantos).map((x) => <tr key={x.id}>
          <td>Gana {datos.nombres[x.fav] ?? x.fav}</td><td>{pct(x.pf)}</td>
          <td><span className={`sello ${x.ok ? "bien" : "mal"}`}>{x.ok ? "Acertó" : "Falló"}</span></td>
          <td><a href={`https://www.espn.com/${LIGA[deporte]}/game/_/gameId/${x.id}`} target="_blank" rel="noreferrer">{x.v} {x.g[1]} – {x.l} {x.g[0]}</a></td>
          <td>{new Date(x.f).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "2-digit" })}</td></tr>)}</tbody>
      </table></div>
      {cuantos < lista.length && <button type="button" className="secundario ver-mas" onClick={() => setCuantos(cuantos + 20)}>Ver 20 más de {num(lista.length)}</button>}
    </>
  );
}
