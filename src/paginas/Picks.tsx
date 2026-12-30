import { useState } from "react";
import { justa, valor, verCuota } from "../calculo";
import { Casilla, Espera, num, pct, signo, useBoleto, useDatos } from "../comunes";
import { NFL } from "../nombres";
import { DEPORTES, Icono, Segmentos, Veinte } from "../Piezas";
import type { Deporte, Pasados, Pick, Picks } from "../tipos";

const nombre = (k: Pick, e: string) => (k.deporte === "nfl" ? NFL[e] ?? e : e);
const falla = (p: number) => (1 - p >= 0.15 ? `${Math.round((1 - p) * 10)} de cada 10` : `1 de cada ${Math.round(1 / (1 - p))}`);
const titulo = (k: Pick) => (k.tipo === "gana" ? `Gana ${nombre(k, k.equipo)}` : `${nombre(k, k.equipo)} gana o empata`);
const partido = (k: Pick) => (k.deporte === "futbol" ? `${k.local} – ${k.visitante}` : `${nombre(k, k.visitante)} en casa de ${nombre(k, k.local)}`);
const cuando = (f: string) => new Date(f).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** Menos de un 2 % arriba o abajo está dentro del error del cálculo: no se vende como ventaja. */
function veredicto(k: Pick): [clase: string, texto: string] {
  if (!k.cuota) return ["neutro", k.deporte === "futbol" ? "Mírala en tu casa" : "Sin cuota todavía"];
  const ev = valor(k.p, k.cuota);
  if (ev < -0.02) return ["mal", "No compensa"];
  if (ev <= 0.02) return ["neutro", "Sin ventaja"];
  // Los cálculos propios no saben de bajas: si la casa paga de más, suele ser por eso.
  return k.deporte === "nfl" ? ["bien", "Compensa"] : ["ojo", "Mira las bajas"];
}

type Tipo = "gana" | "doble";
export function PaginaPicks() {
  const { datos, error } = useDatos<Picks>("picks");
  const { formato, marcar } = useBoleto();
  const [deporte, setDeporte] = useState<Deporte | "todos">("todos");
  const [tipo, setTipo] = useState<Tipo>("gana");
  const [dias, setDias] = useState("7");
  const [todos, setTodos] = useState(false);
  if (!datos) return <><h1>Los picks más probables</h1><Espera error={error} /></>;

  const ahora = Date.now();
  const enFecha = datos.picks.filter((k) => k.tipo === tipo && new Date(k.fecha).getTime() > ahora && new Date(k.fecha).getTime() < ahora + Number(dias) * 864e5);
  const vistos = deporte === "todos" ? enFecha : enFecha.filter((k) => k.deporte === deporte);
  const lista = todos ? vistos : vistos.slice(0, 10);
  const tres = vistos.slice(0, 3);
  const conEmpate = deporte === "todos" || deporte === "futbol";
  const cambiar = (f: () => void) => { f(); setTodos(false); marcar(null); };
  const cuenta = (d: Deporte) => enFecha.filter((k) => k.deporte === d).length;
  return (
    <>
      <h1>Los picks más probables</h1>
      <p className="entrada">Ordenados de menos a más riesgo. Ninguno es seguro: mira cuántas veces falla y apuesta solo si tu casa paga más que la cuota mínima.</p>

      <Segmentos nombre="Deporte" clase="pestanas" valor={deporte}
        elegir={(d) => cambiar(() => { setDeporte(d); if (d !== "todos" && d !== "futbol") setTipo("gana"); })}
        opciones={[["todos", <>Todos <small>{enFecha.length}</small></>], ...DEPORTES.map(([d, t]): [Deporte, React.ReactNode] => [d, <><Icono de={d} />{t} <small>{cuenta(d)}</small></>])]} />
      <div className="barra">
        {conEmpate && <Segmentos nombre="Tipo de pick" valor={tipo} elegir={(t) => cambiar(() => setTipo(t))} opciones={[["gana", "Que gane"], ["doble", "Que gane o empate"]]} />}
        <label className="en-linea">Partidos
          <select value={dias} onChange={(e) => cambiar(() => setDias(e.target.value))}>
            <option value="1">Próximas 24 horas</option><option value="3">Próximos 3 días</option><option value="7">Próximos 7 días</option><option value="30">Todos</option>
          </select></label>
      </div>

      <section aria-label="Picks">
        {lista.length > 0 && <div className="tablero">
          <div className="tablero-cab" aria-hidden><span>Probabilidad</span><span>Pick</span><span>El mercado paga</span><span>Cuota mínima</span></div>
          {lista.map((k) => {
            const [clase, texto] = veredicto(k);
            return (
              <article key={k.id} className="pick">
                <div className="riesgo"><strong>{pct(k.p)}</strong><Veinte p={k.p} /><span>Falla {falla(k.p)}</span></div>
                <div className="equipos"><strong>{titulo(k)}</strong><span>{partido(k)}</span><span className="meta"><Icono de={k.deporte} />{k.competicion}, {cuando(k.fecha)}</span></div>
                <div className="paga"><span className="rotulo">El mercado paga</span><strong>{k.cuota ? verCuota(k.cuota, formato) : "–"}</strong><span className={`sello ${clase}`}>{texto}</span></div>
                <Casilla id={k.id} signo="Cuota mínima" accion seleccion={titulo(k)} partido={partido(k)} p={k.p} cuota={k.cuota} casa={k.casa} fuente={k.fuente} />
              </article>
            );
          })}
        </div>}
        {vistos.length === 0 && <p className="aviso">Ningún partido de estas fechas llega al 65 % de probabilidad. Prueba con más días{tipo === "gana" && conEmpate ? " o con «Que gane o empate»" : " o con otro deporte"}.</p>}
        {vistos.length > lista.length && <button type="button" className="secundario ver-mas" onClick={() => setTodos(true)}>Ver los {vistos.length}</button>}
        {tres.length === 3 && <p className="aviso">Cuidado con las combinadas: la probabilidad de acertar juntos los tres primeros baja al {pct(tres.reduce((s, k) => s * k.p, 1))}. Ahí, para compensar, tendrían que pagarte más de {verCuota(justa(tres.reduce((s, k) => s * k.p, 1)), formato)}.</p>}
        <p className="origen">Actualizado el {new Date(datos.actualizado).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}. Fútbol de <a href="https://clubelo.com" target="_blank" rel="noreferrer">Club Elo</a> y NFL de <a href="https://www.nfeloapp.com" target="_blank" rel="noreferrer">nfelo</a>. NBA y hockey son un cálculo propio con datos de <a href="https://www.pbpstats.com" target="_blank" rel="noreferrer">PBP Stats</a> y <a href="https://moneypuck.com" target="_blank" rel="noreferrer">MoneyPuck</a>, con partidos y cuotas de <a href="https://www.espn.com" target="_blank" rel="noreferrer">ESPN</a>. Salvo en la NFL, no se tienen en cuenta lesiones ni descansos: míralos antes.</p>
      </section>
      <Cumplen datos={datos} />
    </>
  );
}

const UN_ANO = 365 * 864e5;
const TRAMOS = [0.65, 0.7, 0.75, 0.8, 1.01];
const LIGA = { nfl: "nfl", nba: "nba", hockey: "nhl" };

function Cumplen({ datos }: { datos: Picks }) {
  const [deporte, setDeporte] = useState<Deporte>("nba");
  return (
    <section>
      <h2>¿Se cumplen estas probabilidades?</h2>
      <p className="entrada">Lo que esta web habría dicho de cada partido en los últimos 12 meses, contra el resultado real de ESPN.</p>
      <Segmentos nombre="Deporte del historial" valor={deporte} elegir={setDeporte} opciones={DEPORTES} />
      {deporte === "futbol" ? <Futbol datos={datos} /> : <UltimoAno key={deporte} deporte={deporte} />}
    </section>
  );
}

/** Club Elo no guarda pronósticos antiguos: en fútbol solo cuentan los picks apuntados aquí. */
function Futbol({ datos }: { datos: Picks }) {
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

function UltimoAno({ deporte }: { deporte: "nfl" | "nba" | "hockey" }) {
  const { datos, error } = useDatos<Pasados>(`pasados-${deporte}`);
  const [ver, setVer] = useState<"picks" | "todos">("picks");
  const [cuantos, setCuantos] = useState(10);
  if (!datos) return <Espera error={error} />;
  const texto = DEPORTES.find(([d]) => d === deporte)![1];
  const todos = datos.partidos.flatMap((x) => {
    if (!x.g || Date.now() - new Date(x.f).getTime() > UN_ANO) return [];
    const casa = x.p >= 0.5, dif = casa ? x.g[0] - x.g[1] : x.g[1] - x.g[0];
    return [{ ...x, g: x.g, pf: casa ? x.p : 1 - x.p, fav: casa ? x.l : x.v, ok: dif > 0, saldo: x.c ? (dif > 0 ? x.c - 1 : dif < 0 ? -1 : 0) : null }];
  }).reverse();
  const picks = todos.filter((x) => x.pf >= TRAMOS[0]);
  if (!picks.length) return <p className="aviso info">Todavía no hay partidos terminados que comparar.</p>;
  const fila = (nombre: string, xs: typeof picks) => ({ nombre, n: xs.length, prev: xs.reduce((s, x) => s + x.pf, 0) / xs.length, real: xs.filter((x) => x.ok).length / xs.length });
  const filas = [
    ...TRAMOS.slice(0, -1).map((a, i) => fila(TRAMOS[i + 2] ? `${num(a * 100)} a ${num(TRAMOS[i + 1] * 100)} %` : `${num(a * 100)} % o más`, picks.filter((x) => x.pf >= a && x.pf < TRAMOS[i + 1]))),
    fila("Todos", picks),
  ].filter((f) => f.n);
  const conCuota = picks.filter((x) => x.saldo != null), saldo = (100 * conCuota.reduce((s, x) => s + x.saldo!, 0)) / conCuota.length;
  const apuntados = picks.filter((x) => x.d).length;
  const lista = ver === "picks" ? picks : todos;
  const izq = (v: number) => ({ left: `${Math.min(100, Math.max(0, (v - 0.5) * 200))}%` });
  return (
    <>
      <h3>{texto}: último año</h3>
      <div className="marco-tabla" tabIndex={0} role="region" aria-label={`Acierto del último año, ${texto}`}><table className="cumplen">
        <thead><tr><th><span className="cab">Favorito con</span></th><th><span className="cab">Previsto</span></th><th><span className="cab">Ganó de verdad</span></th><th><span className="cab"><i className="previsto" />Previsto<i className="real" />Real</span></th><th><span className="cab">Partidos</span></th></tr></thead>
        <tbody>{filas.map((f) => <tr key={f.nombre}><td>{f.nombre}</td><td>{pct(f.prev, 1)}</td><td><strong>{pct(f.real, 1)}</strong></td>
          <td className="pista-celda"><span className="pista" aria-hidden><i className="previsto" style={izq(f.prev)} /><i className="real" style={izq(f.real)} /></span></td>
          <td>{num(f.n)}</td></tr>)}</tbody>
      </table></div>
      <p className="nota">Fíjate sobre todo en la última fila: con menos de 100 partidos, varios puntos de diferencia pueden ser pura suerte.{" "}
        {conCuota.length > 0 && <>Acertar no es ganar dinero: apostar 100 a cada uno de los {num(conCuota.length)} picks con cuota habría dejado de media {signo(saldo)} por apuesta. </>}
        {apuntados ? `${num(apuntados)} se apuntaron antes de empezar; el resto se ha calculado hacia atrás,` : "Está calculado hacia atrás,"} solo con lo que se sabía antes de cada partido.</p>

      <h3>{texto}: partido a partido</h3>
      <Segmentos nombre="Partidos que se ven" valor={ver} elegir={(v) => { setVer(v); setCuantos(10); }} opciones={[["picks", "Solo picks (65 % o más)"], ["todos", "Todos"]]} />
      <div className="marco-tabla comparados" tabIndex={0} role="region" aria-label={`Partidos pasados, ${texto}`}><table>
        <thead><tr>{["La web decía", "Probabilidad", "¿Acertó?", "Resultado en ESPN", "Fecha"].map((c) => <th key={c}><span className="cab">{c}</span></th>)}</tr></thead>
        <tbody>{lista.slice(0, cuantos).map((x) => <tr key={x.id}>
          <td>Gana {datos.nombres[x.fav] ?? x.fav}</td><td>{pct(x.pf)}</td>
          <td><span className={`sello ${x.ok ? "bien" : "mal"}`}>{x.ok ? "Acertó" : "Falló"}</span></td>
          <td><a href={`https://www.espn.com/${LIGA[deporte]}/game/_/gameId/${x.id}`} target="_blank" rel="noreferrer">{x.v} {x.g[1]} – {x.l} {x.g[0]}</a></td>
          <td>{new Date(x.f).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "2-digit" })}</td></tr>)}</tbody>
      </table></div>
      {cuantos < lista.length && <button type="button" className="secundario" onClick={() => setCuantos(cuantos + 20)}>Ver 20 más de {num(lista.length)}</button>}
    </>
  );
}
