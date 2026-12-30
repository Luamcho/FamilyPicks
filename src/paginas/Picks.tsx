import { useState } from "react";
import { justa, valor, verCuota } from "../calculo";
import { Casilla, Espera, Origen, num, pct, signo, useBoleto, useDatos } from "../comunes";
import type { Nfl, Pick, Picks } from "../tipos";

const NFL: Record<string, string> = {
  ARI: "Arizona Cardinals", ATL: "Atlanta Falcons", BAL: "Baltimore Ravens", BUF: "Buffalo Bills", CAR: "Carolina Panthers", CHI: "Chicago Bears", CIN: "Cincinnati Bengals", CLE: "Cleveland Browns",
  DAL: "Dallas Cowboys", DEN: "Denver Broncos", DET: "Detroit Lions", GB: "Green Bay Packers", HOU: "Houston Texans", IND: "Indianapolis Colts", JAX: "Jacksonville Jaguars", KC: "Kansas City Chiefs",
  LAC: "Los Angeles Chargers", LAR: "Los Angeles Rams", LV: "Las Vegas Raiders", MIA: "Miami Dolphins", MIN: "Minnesota Vikings", NE: "New England Patriots", NO: "New Orleans Saints", NYG: "New York Giants",
  NYJ: "New York Jets", PHI: "Philadelphia Eagles", PIT: "Pittsburgh Steelers", SEA: "Seattle Seahawks", SF: "San Francisco 49ers", TB: "Tampa Bay Buccaneers", TEN: "Tennessee Titans", WAS: "Washington Commanders",
};
const nombre = (k: Pick, e: string) => (k.deporte === "nfl" ? NFL[e] ?? e : e);
/** Diferencias de menos del 2 % están dentro del error del modelo: no se venden como ventaja. */
const veredicto = (ev: number) => (ev > 0.02 ? "según nfelo, compensa" : ev >= -0.02 ? "más o menos lo justo, sin ventaja" : "no compensa");
const falla = (p: number) => (1 - p >= 0.15 ? `${Math.round((1 - p) * 10)} de cada 10` : `1 de cada ${Math.round(1 / (1 - p))}`);
const titulo = (k: Pick) => (k.tipo === "gana" ? `Gana ${nombre(k, k.equipo)}` : `${nombre(k, k.equipo)} gana o empata`);
const partido = (k: Pick) => (k.deporte === "nfl" ? `${nombre(k, k.visitante)} en casa de ${nombre(k, k.local)}` : `${k.local} – ${k.visitante}`);
const cuando = (f: string) => new Date(f).toLocaleString("es-ES", { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const TIPOS = [["gana", "Que gane"], ["doble", "Que gane o empate"]] as const;

export function PaginaPicks() {
  const { datos, error } = useDatos<Picks>("picks");
  const nfl = useDatos<Nfl>("nfl");
  const { formato, marcar } = useBoleto();
  const [tipo, setTipo] = useState<"gana" | "doble">("gana");
  const [dias, setDias] = useState("7");
  const [todos, setTodos] = useState(false);
  if (!datos) return <><h1>Los picks más probables</h1><Espera error={error} /></>;

  const ahora = Date.now();
  const vistos = datos.picks.filter((k) => k.tipo === tipo && new Date(k.fecha).getTime() > ahora && new Date(k.fecha).getTime() < ahora + Number(dias) * 864e5);
  const lista = todos ? vistos : vistos.slice(0, 10);
  const tres = vistos.slice(0, 3);
  const cerrados = datos.historial.filter((h) => h.acierto != null && h.tipo === tipo).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const aciertos = cerrados.filter((h) => h.acierto).length;
  const esperados = cerrados.reduce((s, h) => s + h.p, 0);
  return (
    <>
      <h1>Los picks más probables</h1>
      <p className="entrada">Ordenados de menos a más riesgo. Ninguno es seguro: mira cuántas veces falla y apuesta solo si tu casa paga más que la cuota mínima.</p>
      <div className="tipos" role="group" aria-label="Tipo de pick">
        {TIPOS.map(([v, t]) => <button key={v} type="button" aria-pressed={tipo === v} onClick={() => { setTipo(v); marcar(null); }}>{t}</button>)}
      </div>
      <div className="filtros"><label>Partidos
        <select value={dias} onChange={(e) => setDias(e.target.value)}>
          <option value="1">Próximas 24 horas</option><option value="3">Próximos 3 días</option><option value="7">Próximos 7 días</option><option value="30">Todos</option>
        </select></label></div>
      <section aria-label="Picks">
        {lista.map((k) => {
          const ev = k.cuota ? valor(k.p, k.cuota) : null;
          return (
            <article key={k.id} className="pick">
              <div className="riesgo"><strong>{pct(k.p)}</strong><span>Falla {falla(k.p)}</span></div>
              <div className="equipos"><strong>{titulo(k)}</strong><span>{partido(k)}. {k.competicion}, {cuando(k.fecha)}</span>
                <span className="compensa">{ev == null
                  ? `Solo compensa si te pagan más de ${verCuota(justa(k.p), formato)}`
                  : `El mercado paga ${verCuota(k.cuota!, formato)}: ${veredicto(ev)}`}</span></div>
              <Casilla id={k.id} signo="Cuota mínima" seleccion={titulo(k)} partido={partido(k)} p={k.p} cuota={k.cuota} fuente={k.fuente} />
            </article>
          );
        })}
        {vistos.length === 0 && <p className="aviso">Ningún partido de estas fechas llega al 65 % de probabilidad. Prueba con más días{tipo === "gana" ? " o con «Que gane o empate»" : ""}.</p>}
        {vistos.length > lista.length && <button type="button" className="secundario" style={{ marginTop: ".75rem" }} onClick={() => setTodos(true)}>Ver los {vistos.length}</button>}
        {tres.length === 3 && <p className="aviso" style={{ marginTop: "1rem" }}>Cuidado con las combinadas: la probabilidad de acertar juntos los tres primeros baja al {pct(tres.reduce((s, k) => s * k.p, 1))}.</p>}
        <Origen nombre="Club Elo" url="https://clubelo.com" actualizado={datos.actualizado}>
          La NFL viene de <a href="https://www.nfeloapp.com" target="_blank" rel="noreferrer">nfelo</a>. En fútbol no se tienen en cuenta lesiones ni alineaciones: míralas antes. Solo salen picks del 65 % o más.
        </Origen>
      </section>
      <section>
        <h2>¿Se cumplen estas probabilidades?</h2>
        {cerrados.length === 0
          ? <p className="aviso">Todavía no hay partidos terminados. Desde el 30 de diciembre de 2026 esta web apunta cada pick antes de empezar y aquí verás cuántos aciertan, también los fallos.</p>
          : <>
              <p>De {cerrados.length} picks terminados de este tipo han acertado <strong>{aciertos}</strong> ({pct(aciertos / cerrados.length)}). Lo previsto eran {num(esperados, 1)}.{cerrados.length < 100 && " Son pocos para sacar conclusiones: espera a tener al menos 100."}</p>
              <div className="marco-tabla" tabIndex={0} role="region" aria-label="Últimos picks terminados"><table>
                <thead><tr>{["Pick", "Previsto", "Resultado"].map((c) => <th key={c}><span className="cab">{c}</span></th>)}</tr></thead>
                <tbody>{cerrados.slice(0, 20).map((h) => <tr key={h.id}><td>{titulo(h)}</td><td>{pct(h.p)}</td><td className={h.acierto ? "ganado" : "perdido"}>{h.acierto ? "Acertó" : "Falló"} {h.goles?.join("-")}</td></tr>)}</tbody>
              </table></div>
            </>}
        {nfl.datos?.acierto && <>
          <h2 style={{ margin: "2rem 0 1rem" }}>Lo que pasó en la NFL desde {nfl.datos.acierto.desde}</h2>
          <div className="marco-tabla" tabIndex={0} role="region" aria-label="Acierto de nfelo"><table>
            <thead><tr>{["Favorito con", "Previsto", "Ganó de verdad", "Partidos"].map((t) => <th key={t}><span className="cab">{t}</span></th>)}</tr></thead>
            <tbody>{nfl.datos.acierto.tramos.map((t, i, a) => <tr key={t.desde}><td>{a[i + 1] ? `${t.desde * 100} a ${a[i + 1].desde * 100} %` : `${t.desde * 100} % o más`}</td><td>{pct(t.prev, 1)}</td><td>{pct(t.real, 1)}</td><td>{num(t.n)}</td></tr>)}</tbody>
          </table></div>
          <p className="nota">Acertar mucho no es ganar dinero: apostar siempre 100 a estos favoritos habría dejado de media {signo(nfl.datos.acierto.saldo)} por apuesta{Math.abs(nfl.datos.acierto.saldo) < 2 ? ", casi nada" : ""}. Es un cálculo hacia atrás con las cuotas de cierre de nflverse y las probabilidades publicadas por nfelo.</p>
        </>}
      </section>
    </>
  );
}
