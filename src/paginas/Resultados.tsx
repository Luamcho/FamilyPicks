import { useState } from "react";
import { NavLink, Navigate, useParams, useSearchParams } from "react-router-dom";
import { acierta } from "../calculo";
import { Espera, llano, num, pct, signo, useDatos, useVarios } from "../comunes";
import { enlaceEspn } from "../directo";
import { filasDe, nombreMercado, partidoDe, texto } from "../juegos";
import { Cabezal, DEPORTES, Icono, Luces, Segmentos } from "../Piezas";
import { Sello } from "../Tarjetas";
import type { DeportePick, FilaHistorial, Medida, Pasados, Resumen, ResumenDeporte } from "../tipos";

const NOMBRE = Object.fromEntries(DEPORTES) as Record<DeportePick, string>;
const LIGA = { nfl: "NFL", college: "NCAA", nba: "NBA", hockey: "NHL" };
type Cual = DeportePick | "todos";
const mes = (m: string) => { const t = new Date(`${m}-15T12:00`).toLocaleDateString("es-ES", { month: "long", year: "numeric" }); return t[0].toUpperCase() + t.slice(1); };

export function Resultados() {
  const { deporte = "todos" } = useParams(), [params, setParams] = useSearchParams();
  const { datos, error } = useDatos<Resumen>("resumen"), ver = params.get("ver") === "historial" ? "historial" : "estadisticas";
  if (deporte !== "todos" && !(deporte in NOMBRE)) return <Navigate to="/resultados" replace />;
  const cual = deporte as Cual, r = datos?.deportes[cual];
  return (
    <>
      <Cabezal><h1>¿Se cumplen las probabilidades?</h1>
      <p className="entrada">Lo que esta web habría dicho antes de cada partido, contra el resultado real de ESPN. Siempre los últimos 12 meses, con los fallos.</p></Cabezal>
      <nav className="pestanas" aria-label="Deporte">{[["todos", "Todos"], ...DEPORTES].map(([d, t]) => <NavLink key={d} to={{ pathname: d === "todos" ? "/resultados" : `/resultados/${d}`, search: ver === "historial" ? "?ver=historial" : "" }} end>{d !== "todos" && <Icono de={d as DeportePick} />}{t}</NavLink>)}</nav>
      <div className="barra"><Segmentos nombre="Qué ver" valor={ver} elegir={(v) => setParams(v === "historial" ? { ver: v } : {}, { replace: true })} opciones={[["estadisticas", "Estadísticas"], ["historial", "Partido a partido"]]} /></div>
      {!datos ? <Espera error={error} /> : !r ? <p className="aviso info">Todavía no hay partidos terminados que comparar.</p>
        : ver === "historial" ? <Historial key={cual} cual={cual} meses={datos.meses} /> : <Estadisticas cual={cual} r={r} datos={datos} />}
    </>
  );
}

const izq = (v: number) => ({ left: `${Math.min(100, Math.max(0, (v - 0.5) * 200))}%` });
function Tabla({ filas, clase = "", nombre, primera }: { filas: Medida[]; clase?: string; nombre: string; primera: string }) {
  return (
    <div className="marco-tabla" tabIndex={0} role="region" aria-label={nombre}><table className={`acierto ${clase}`}>
      <thead><tr>
        <th><span className="cab">{primera}</span></th><th><span className="cab">Previsto</span></th><th><span className="cab">Acertó</span></th>
        <th><span className="cab"><i className="previsto" />Previsto<i className="real" />Real</span></th>
        <th><span className="cab">Picks</span></th><th><span className="cab">Saldo por 100</span></th></tr></thead>
      <tbody>{filas.map((f) => <tr key={f.nombre}><td>{f.nombre}</td><td>{pct(f.prev, 1)}</td><td><strong>{pct(f.ok / f.n, 1)}</strong></td>
        <td className="pista-celda"><span className="pista" aria-hidden><i className="previsto" style={izq(f.prev)} /><i className="real" style={izq(f.ok / f.n)} /></span></td>
        <td>{num(f.n)}</td><td>{signo(f.saldo)}</td></tr>)}</tbody>
    </table></div>
  );
}

function Estadisticas({ cual, r, datos }: { cual: Cual; r: ResumenDeporte; datos: Resumen }) {
  const tramo = (n: string) => (Number(n) >= 0.85 ? "85 % o más" : `${num(Number(n) * 100)} a ${num(Number(n) * 100 + 5)} %`);
  const ligas = r.ligas.filter((l) => l.n >= 40).sort((a, b) => b.ok / b.n - a.ok / a.n), total = { ...r, nombre: "Todos" };
  return (
    <>
      <dl className="cifras claras">
        <div><dt>Acertó</dt><dd>{pct(r.ok / r.n, 1)}</dd></div><div><dt>Previsto</dt><dd>{pct(r.prev, 1)}</dd></div><div><dt>Picks</dt><dd>{num(r.n)}</dd></div>
        <div><dt>Saldo por 100</dt><dd>{signo(r.saldo)}</dd></div>
        <div><dt>Racha actual</dt><dd>{r.racha.n} {r.racha.ok ? (r.racha.n === 1 ? "acierto" : "aciertos") : r.racha.n === 1 ? "fallo" : "fallos"}</dd></div><div><dt>Mejor racha</dt><dd>{r.racha.mejor}</dd></div>
      </dl>
      <p className="nota">Cuentan los pronósticos con un 65 % o más. {r.nq ? `El saldo es lo que habría dejado de media apostar 100 a cada uno, solo en los ${num(r.nq)} con cuota real: acertar mucho no basta para ganar dinero.` : "No hay saldo porque ESPN no publica cuotas antiguas de este deporte."}</p>
      <figure className="tira"><Luces aciertos={[...r.luces].map((x) => x === "1")} /><figcaption><i className="luz si" />Acertó <i className="luz" />Falló <span>Los últimos {r.luces.length}, del más antiguo al más nuevo.</span></figcaption></figure>
      {cual === "todos" && <section><h2>Por deporte</h2><Tabla nombre="Acierto por deporte" primera="Deporte" filas={DEPORTES.flatMap(([d, t]) => { const x = datos.deportes[d]; return x ? [{ ...x, nombre: t }] : []; })} /></section>}
      <section><h2>Según la probabilidad</h2><Tabla clase="cumplen" nombre="Acierto según la probabilidad" primera="Probabilidad" filas={[...r.tramos.map((t) => ({ ...t, nombre: tramo(t.nombre) })), total]} />
        <p className="nota">Si las dos columnas se parecen, las probabilidades son de fiar. Con menos de 100 partidos, varios puntos de diferencia pueden ser pura suerte. Error medio (Brier): {num(r.brier, 3)}; decir siempre 50 % daría 0,250.</p></section>
      {r.mercados.length > 2 && <section><h2>Por tipo de apuesta</h2><Tabla nombre="Acierto por tipo de apuesta" primera="Apuesta" filas={r.mercados.map((m) => ({ ...m, nombre: nombreMercado(m.nombre) }))} /></section>}
      {ligas.length > 1 && <section><h2>{cual === "tenis" ? "Por torneo" : "Por liga"}</h2><Ligas key={cual} ligas={ligas} /></section>}
      {r.equipos.length > 0 && <section><h2>Equipos que más cumplen</h2><p className="texto">Los que más veces acertó la web al decir que ganaban o no perdían, con ocho picks o más. Es el pasado: no promete nada del próximo.</p>
        <Tabla nombre="Equipos con más acierto" primera="Equipo" filas={r.equipos.slice(0, 10).map((e) => ({ ...e, nombre: cual === "todos" || cual === "futbol" ? `${e.nombre} (${e.liga})` : e.nombre }))} /></section>}
      <section><h2>Mes a mes</h2><Tabla nombre="Acierto por mes" primera="Mes" filas={[...r.meses].reverse().map((m) => ({ ...m, nombre: mes(m.nombre) }))} /></section>
      <p className="nota">Está calculado hacia atrás, solo con lo que se sabía antes de cada partido. Desde diciembre de 2026, además, cada pick se apunta antes de empezar.</p>
    </>
  );
}
function Ligas({ ligas }: { ligas: Medida[] }) {
  const [todas, setTodas] = useState(false);
  return <><Tabla nombre="Acierto por liga" primera="Liga" filas={todas ? ligas : ligas.slice(0, 10)} />{ligas.length > 10 && !todas && <button type="button" className="secundario ver-mas" onClick={() => setTodas(true)}>Ver las {ligas.length}</button>}</>;
}

function Historial({ cual, meses }: { cual: Cual; meses: Resumen["meses"] }) {
  const deportes = (cual === "todos" ? DEPORTES.map(([d]) => d) : [cual]).filter((d) => d in LIGA || meses[d]);
  const ahora = new Date().toISOString().slice(0, 7), americano = cual in LIGA;
  const opciones = [...new Set([...(meses.futbol ?? []), ...(meses.tenis ?? [])])].filter((m) => m <= ahora).sort().reverse().slice(0, 13);
  const [cuando, setCuando] = useState(americano ? "todos" : ahora), [filtro, setFiltro] = useState<"todos" | "si" | "no">("todos");
  const [igualados, setIgualados] = useState(false), [busca, setBusca] = useState(""), [cuantos, setCuantos] = useState(30);
  const pedidos = deportes.flatMap((d) => (d in LIGA ? [{ d, a: `pasados-${d}` }] : meses[d]!.includes(cuando) ? [{ d, a: `historial/${d}-${cuando}` }] : []));
  const { datos, error } = useVarios(pedidos.map((x) => x.a));
  const cambiar = (f: () => void) => { f(); setCuantos(30); };
  const q = llano(busca), corte = new Date(Date.now() - 365 * 864e5).toISOString();
  const filas = (datos ?? []).flatMap((x, i) => { const { d } = pedidos[i]; return (d in LIGA ? filasDe(x as Pasados, LIGA[d as keyof typeof LIGA], igualados) : (x as FilaHistorial[])).map((f) => ({ ...f, dep: d })); })
    .flatMap((f) => (f.g && f.f > corte && (cuando === "todos" || f.f.startsWith(cuando)) && (!q || llano(`${f.l} ${f.v} ${f.lg}`).includes(q)) ? [{ ...f, g: f.g, ok: acierta(f.c, f.g) }] : [])).sort((a, b) => b.f.localeCompare(a.f));
  const ok = filas.filter((f) => f.ok).length, vistas = filas.filter((f) => filtro === "todos" || f.ok === (filtro === "si"));
  return (
    <>
      <div className="barra buscador">
        <input type="search" value={busca} onChange={(e) => cambiar(() => setBusca(e.target.value))} placeholder="Busca un equipo o una liga" aria-label="Busca un equipo o una liga" />
        <select aria-label="Mes" value={cuando} onChange={(e) => cambiar(() => setCuando(e.target.value))}>{americano && <option value="todos">Últimos 12 meses</option>}{opciones.map((m) => <option key={m} value={m}>{mes(m)}</option>)}</select>
        <Segmentos nombre="Resultado" valor={filtro} elegir={(f) => cambiar(() => setFiltro(f))} opciones={[["todos", <>Todos <small>{num(filas.length)}</small></>], ["si", <>Aciertos <small>{num(ok)}</small></>], ["no", <>Fallos <small>{num(filas.length - ok)}</small></>]]} />
      </div>
      {americano && <label className="marcable"><input type="checkbox" checked={igualados} onChange={(e) => cambiar(() => setIgualados(e.target.checked))} />Incluir partidos igualados, con menos de un 65 %</label>}
      {!datos ? <Espera error={error} /> : vistas.length === 0 ? <p className="aviso info">No hay partidos terminados con estos filtros.</p> : <>
        <div className="marco-tabla comparados" tabIndex={0} role="region" aria-label="Partidos pasados"><table>
          <thead><tr>{["La web decía", "Probabilidad", "¿Acertó?", "Resultado", "Cuándo"].map((c) => <th key={c}><span className="cab">{c}</span></th>)}</tr></thead>
          <tbody>{vistas.slice(0, cuantos).map((f) => { const url = enlaceEspn(f.dep, f.id), m = <>{partidoDe(f)} {f.g.join("-")}</>; return <tr key={f.dep + f.id}><td>{texto(f.c, f.l, f.v)}</td><td>{pct(f.p)}</td><td><Sello ok={f.ok} /></td>
            <td>{url ? <a href={url} target="_blank" rel="noreferrer">{m}</a> : m}</td><td>{new Date(f.f).toLocaleDateString("es-ES", { day: "numeric", month: "short" })}, {f.lg}</td></tr>; })}</tbody>
        </table></div>
        {vistas.length > cuantos && <button type="button" className="secundario ver-mas" onClick={() => setCuantos(cuantos + 30)}>Ver 30 más de {num(vistas.length)}</button>}</>}
    </>
  );
}
