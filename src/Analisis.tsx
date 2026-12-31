import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MINIMO, acierta, decimalDe, marcadores, verCuota, type Familia, type Opcion } from "./calculo";
import { Espera, num, pct, useFormato, useDatos } from "./comunes";
import { juegoDeCuotas, usePronosticos } from "./cuotas";
import { RUTA, enlaceEspn, ficha, useDirecto, type EnDirecto, type Ficha } from "./directo";
import { enMarcha, estadoDe, firme, lectura, nombreMercado, opcionesDe, partidoDe, pickDe, texto } from "./juegos";
import { Icono, Segmentos } from "./Piezas";
import { Cuota, Equipos, Fase, Sello } from "./Tarjetas";
import type { DeportePick, Juego, Resumen } from "./tipos";

/** Comparte con el menú del sistema o, si no lo hay, copia el texto. */
export function Compartir({ titulo, cuerpo, ruta }: { titulo: string; cuerpo: string; ruta: string }) {
  const [aviso, setAviso] = useState("");
  const compartir = async () => {
    const url = `${window.location.origin}${ruta}`;
    try {
      if (navigator.share) await navigator.share({ title: titulo, text: cuerpo, url });
      else { await navigator.clipboard.writeText(`${cuerpo}\n${url}`); setAviso("Copiado"); setTimeout(() => setAviso(""), 2500); }
    } catch (e) { if ((e as Error).name !== "AbortError") setAviso("No se ha podido copiar"); }
  };
  return <button type="button" className="secundario" onClick={compartir}><span role="status">{aviso || "Compartir"}</span></button>;
}

/** Análisis de un partido. Se abre con ?partido=… desde cualquier página. */
export function Analisis() {
  const [params, setParams] = useSearchParams(), id = params.get("partido"), navegar = useNavigate();
  const dialogo = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = dialogo.current; if (id && d && !d.open) d.showModal(); }, [id]);
  if (!id) return null;
  // Si se llegó por un enlace compartido no hay página anterior a la que volver.
  const cerrar = () => { if ((window.history.state as { idx?: number } | null)?.idx) navegar(-1); else { params.delete("partido"); setParams(params, { replace: true, preventScrollReset: true }); } };
  return (
    <dialog ref={dialogo} className="analisis" aria-label="Análisis del partido" onCancel={(e) => { e.preventDefault(); cerrar(); }} onClick={(e) => { if (e.target === e.currentTarget) cerrar(); }}>
      <div className="analisis-dentro"><button type="button" className="cerrar" aria-label="Cerrar" onClick={cerrar}><Icono de="cerrar" /></button><Partido key={id} id={id} /></div>
    </dialog>
  );
}

/** Lo que cuenta ESPN del partido, renovado cada 25 segundos si se está jugando. */
function useFicha(dep: DeportePick, espn: string, vivo: boolean) {
  const [f, setF] = useState<Ficha | null>(null), [error, setError] = useState(false);
  useEffect(() => {
    if (!RUTA[dep] || dep === "tenis") return;
    let sigue = true;
    const pedir = () => ficha(dep, espn).then((x) => { if (sigue) { setF(x); setError(false); } }).catch(() => sigue && setError(true));
    void pedir();
    const cada = setInterval(() => { if (!document.hidden) void pedir(); }, vivo ? 25e3 : 120e3);
    return () => { sigue = false; clearInterval(cada); };
  }, [dep, espn, vivo]);
  return { f, error };
}

type Vista = "directo" | "pronostico" | "estadisticas" | "fuentes";
/** Sirve para cualquier partido de ESPN: si no estaba en los pronósticos, se monta con sus cuotas de antes de empezar. */
function Partido({ id }: { id: string }) {
  const { datos, error } = usePronosticos(), corte = id.indexOf("-"), dep = id.slice(0, corte) as DeportePick, espn = id.slice(corte + 1);
  const propio = datos?.juegos.find((x) => x.id === id), vivo = useDirecto(RUTA[dep] && (!propio || enMarcha([propio]).length) ? [dep] : []).partidos.get(id);
  const { f, error: fallo } = useFicha(dep, espn, vivo?.estado === "vivo"), [elegida, setVista] = useState<Vista | null>(null);
  const x = vivo ?? f?.partido, j = propio ?? juegoDeCuotas(id, dep, espn, f);
  if (!datos && !x) return <Espera error={error} />;
  if (!x && !j) return RUTA[dep] && dep !== "tenis" && !fallo ? <Espera error={false} /> : <><h2>No encuentro este partido</h2><p className="texto">ESPN no responde o ya no guarda sus datos.</p></>;
  const { l, v } = j ?? x!, fecha = x?.fecha ?? j!.fecha, pick = j && pickDe(j), paga = pick && (pick.cuota ?? pick.aprox);
  const fase = x?.estado ?? (new Date(fecha).getTime() > Date.now() ? "previo" : "otro"), jugado = fase === "vivo" || fase === "fin", ok = propio && pick && vivo ? estadoDe(propio, pick.cod, vivo).ok : undefined;
  const vistas: [Vista, string][] = [...(jugado ? [["directo", fase === "vivo" ? "En directo" : "El partido"] as [Vista, string], ["estadisticas", fase === "vivo" ? "Telemetría" : "Estadísticas"] as [Vista, string]] : []), ...(j ? [["pronostico", propio ? "Pronóstico" : "Antes de empezar"] as [Vista, string]] : []), ...(jugado ? [] : [["estadisticas", "Estadísticas"] as [Vista, string]]), ...(j ? [["fuentes", "De dónde sale"] as [Vista, string]] : [])];
  const vista = elegida && vistas.some(([w]) => w === elegida) ? elegida : vistas[0][0], nombre = partidoDe({ l, v });
  return (
    <>
      <header className="analisis-cab"><Fase e={{ fase, reloj: x?.reloj ?? "Ya ha empezado" }} fecha={fecha} /><div><h2 className="oculto">{nombre}</h2><Equipos j={{ l, v, esc: j?.esc ?? x?.esc.map((e) => e ?? null) }} g={jugado ? x!.g : undefined} /><p className="meta"><Icono de={dep} />{j?.liga || x?.liga}{j?.neutral && ", campo neutral"}{j?.detalle && `, ${j.detalle}`}</p></div></header>
      <Segmentos nombre="Parte del análisis" clase="segmentos deslizar" valor={vista} elegir={setVista} opciones={vistas} />
      {vista === "directo" ? <Directo dep={dep} sets={vivo?.sets} x={x!} f={f} j={j} pick={propio ? pick : null} /> : vista === "pronostico" ? <Pronostico j={j!} pick={pick!} ok={ok} propio={!!propio} /> : vista === "estadisticas" ? <Estadisticas dep={dep} l={l} v={v} f={f} error={fallo} vivo={fase === "vivo"} sets={vivo?.sets} /> : <Fuentes j={j!} pick={pick!} />}
      <div className="acciones pie"><Compartir titulo={nombre} ruta={`/?partido=${id}`} cuerpo={jugado ? `${l} ${x!.g[0]} - ${x!.g[1]} ${v}` : pick ? `${nombre}: ${texto(pick.cod, l, v)}, ${pct(pick.p)}${paga ? `, a cuota ${pick.cuota ? "" : "aproximada de "}${verCuota(paga, "decimal")}` : ""}.` : nombre} />
        <a className="secundario" href={enlaceEspn(dep, espn)} target="_blank" rel="noreferrer">Ver más en ESPN</a></div>
    </>
  );
}

const PARTES: Partial<Record<DeportePick, string[]>> = { futbol: ["1.ª", "2.ª", "Pr. 1", "Pr. 2", "Pen."], hockey: ["1.º", "2.º", "3.º", "Pr.", "Pen."] }, CUARTOS = ["1.º", "2.º", "3.º", "4.º", "Pr.", "Pr. 2", "Pr. 3"];
const JUGADAS: Partial<Record<DeportePick, string>> = { futbol: "Goles, tarjetas y cambios", nfl: "Anotaciones", college: "Anotaciones", nba: "Últimas canastas", hockey: "Goles" };
/** El partido mientras se juega: cómo va el pick, cuotas y probabilidad de ahora, parciales, jugadas y jugadores. */
function Directo({ dep, sets, x, f, j, pick }: { dep: DeportePick; sets?: string[][]; x: Pick<EnDirecto, "l" | "v" | "g" | "estado">; f: Ficha | null; j: Juego | null; pick: Opcion | null | undefined }) {
  const formato = useFormato(), vivo = x.estado === "vivo", m = f?.odds?.moneyline, tres = dep === "futbol";
  const cuotas = vivo && m ? ([["1", x.l, m.home], ...(tres ? [["X", "Empate", m.draw]] : []), ["2", x.v, m.away]] as [string, string, typeof m.home][]).map(([cod, n, o]) => ({ cod, n, c: decimalDe(o?.live?.odds) })) : [];
  const partes = PARTES[dep] ?? CUARTOS, parciales = sets ?? f?.parciales ?? [], n = Math.max(0, ...parciales.map((p) => p.length));
  // Hasta que hay datos del partido, ESPN manda aquí las medias de la temporada.
  const medias = !n || (dep === "nba" && !!f?.lideres.flat().some((y) => y.cuanto.includes(".")));
  if (!f && dep !== "tenis") return <Espera error={false} />;
  return (
    <div className="analisis-cuerpo">
      {pick && firme(pick) && <section className="principal-pick"><div><h3>El pick</h3><p className="gordo">{texto(pick.cod, x.l, x.v)}</p><p className="nota">{vivo ? `Si acabara ahora, ${acierta(pick.cod, x.g) ? "acertaría" : "fallaría"}.` : "Partido terminado."}</p></div><div className="pick-cifras"><strong>{pct(pick.p)}</strong><span className="nota">antes de empezar</span></div></section>}
      {cuotas.length > 0 && cuotas.every((q) => q.c) && <section><h3>Cuotas en este momento</h3><div className={tres ? "casillas tres" : "casillas"}>{cuotas.map((q) => <div key={q.cod} className="casilla"><span className="signo">{q.n}</span><span className="cuota"><strong>{verCuota(q.c!, formato)}</strong>{j?.q?.[q.cod] && <small>empezó a {verCuota(j.q[q.cod], formato)}</small>}</span></div>)}</div><p className="nota">De {f?.odds?.provider?.name ?? "DraftKings"}, según ESPN. En directo cambian a cada jugada: mira la de tu casa antes de apostar.</p></section>}
      {vivo && f?.ahora && <section><Reparto j={x} p={f.ahora} nombre="Probabilidad de ganar ahora, según ESPN" /></section>}
      {n > 0 && <section><h3>{sets ? "Juegos de cada set" : "Por partes"}</h3><div className="marco-tabla" tabIndex={0} role="region" aria-label="Marcador por partes"><table className="parciales"><thead><tr><th><span className="oculto">Equipo</span></th>{Array.from({ length: n }, (_, i) => <th key={i}>{partes[i] ?? i + 1}</th>)}<th>{sets ? "Sets" : "Total"}</th></tr></thead>
        <tbody>{[x.l, x.v].map((e, i) => <tr key={e}><td>{e}</td>{Array.from({ length: n }, (_, k) => <td key={k}>{parciales[i][k] ?? "–"}</td>)}<td><strong>{x.g[i]}</strong></td></tr>)}</tbody></table></div></section>}
      {f && f.jugadas.length > 0 && <section><h3>{JUGADAS[dep]}</h3><ol className="jugadas">{f.jugadas.map((y, i) => <li key={i}><span>{y.cuando}</span><p>{y.t}</p>{y.g && <strong>{y.g}</strong>}</li>)}</ol></section>}
      {f?.lideres.some((y) => y.length > 0) && <section><h3>{medias ? "Los mejores esta temporada" : "Los mejores del partido"}</h3><div className="dos-col igual">{f.lideres.map((ys, i) => <div key={i}><h4>{i ? x.v : x.l}</h4><ul className="lideres">{ys.map((y) => <li key={y.que}><span>{y.que}</span><b>{y.quien}</b><strong>{y.cuanto}</strong></li>)}</ul></div>)}</div></section>}
      {!n && !f?.jugadas.length && !f?.ahora && <p className="aviso info">ESPN todavía no da más que el marcador de este partido.</p>}
    </div>
  );
}

/** Reparto de 1, X y 2 en una barra. */
function Reparto({ j, p, nombre }: { j: Pick<Juego, "l" | "v">; p: number[]; nombre?: string }) {
  const n = p.length === 3 ? [j.l, "Empate", j.v] : [j.l, j.v];
  return <div className="reparto">{nombre && <h4>{nombre}</h4>}<div className="reparto-barra" aria-hidden>{p.map((x, i) => <i key={i} style={{ flexGrow: x }} className={i === 0 ? "uno" : i === p.length - 1 ? "dos" : "equis"} />)}</div>
    <ul>{p.map((x, i) => <li key={i}><span>{n[i]}</span> <strong>{x < 0.01 ? "menos del 1 %" : x > 0.99 ? "más del 99 %" : pct(x)}</strong></li>)}</ul></div>;
}

const FAMILIAS: [Familia, string][] = [["ganador", "Ganador"], ["doble", "Doble oportunidad"], ["goles", "Goles"], ["handicap", "Hándicap"], ["sets", "Sets"]];
function Pronostico({ j, pick, ok, propio }: { j: Juego; pick: Opcion; ok?: boolean; propio: boolean }) {
  const formato = useFormato(), ops = opcionesDe(j);
  const cuotaDe = (x: Opcion) => { const c = x.cuota ?? x.aprox; return c ? `, a cuota ${x.cuota ? "" : "aproximada de "}${verCuota(c, formato)}` : ""; };
  const prudente = ops.filter((x) => x.p <= 0.9 && x.cod !== pick.cod).reduce<Opcion | null>((m, x) => (!m || x.p > m.p ? x : m), null);
  const arriesgada = ops.filter((x) => x.p >= 0.33 && x.p <= 0.55 && x.cod !== "X").reduce<Opcion | null>((m, x) => (!m || x.p > m.p ? x : m), null);
  const exactos = j.g && marcadores(...j.g).flatMap((f, a) => f.map((p, b) => ({ a, b, p }))).sort((x, y) => y.p - x.p).slice(0, 5);
  return (
    <div className="analisis-cuerpo">
      {!propio && <p className="aviso info">Este partido no estaba entre los pronósticos. Esto es lo que decían sus cuotas antes de empezar.</p>}
      <Reparto j={j} p={j.p} />
      <section className="principal-pick"><div><h3>{firme(pick) && propio ? "El pick" : "Lo más probable"}</h3><p className="gordo">{texto(pick.cod, j.l, j.v)} {ok != null && <Sello ok={ok} />}</p><p className="nota">{lectura(j)}</p></div><div className="pick-cifras"><strong>{pct(pick.p)}</strong><Cuota key={pick.cod} j={j} o={pick} /></div></section>
      <section><h3>Todas las apuestas del partido</h3><p className="nota">{j.q ? <>Cuotas de {j.casa ?? "mercado"}.{j.g && " Con ≈, las que no publica: están estimadas con las demás."}</> : "Este partido todavía no tiene cuotas publicadas: de momento solo sale la probabilidad."}</p>
        {FAMILIAS.map(([f, t]) => { const xs = ops.filter((x) => x.familia === f); return xs.length > 0 && <div key={f} className="familia"><h4>{t}</h4><div>{xs.map((x) => <div key={x.cod} className={x.cod === pick.cod ? "apuesta elegida" : "apuesta"}><span>{texto(x.cod, j.l, j.v)}<small>{pct(x.p)}</small></span><Cuota j={j} o={x} /></div>)}</div></div>; })}
      </section>
      <section><h3>Otras formas de jugarlo</h3><div className="estrategias">
        {prudente && prudente.p > pick.p && <p><strong>Más prudente</strong>{texto(prudente.cod, j.l, j.v)}: {pct(prudente.p)}{cuotaDe(prudente)}.</p>}
        {arriesgada && <p><strong>Más arriesgada</strong>{texto(arriesgada.cod, j.l, j.v)}: {pct(arriesgada.p)}{cuotaDe(arriesgada)}.</p>}
        {exactos && <p><strong>Marcadores más probables</strong>{exactos.map((x) => `${x.a}-${x.b} (${pct(x.p)})`).join(", ")}.</p>}
      </div></section>
    </div>
  );
}

function Estadisticas({ dep, l, v, f, error, vivo, sets }: { dep: DeportePick; l: string; v: string; f: Ficha | null; error: boolean; vivo: boolean; sets?: string[][] }) {
  if (dep === "tenis") return <p className="aviso info">ESPN no publica saques, aces ni quiebres de los partidos de tenis{sets && ". Los juegos de cada set están en la pestaña anterior"}.</p>;
  if (!f) return error ? <p className="aviso">ESPN no responde ahora mismo. Se volverá a intentar en un minuto.</p> : <Espera error={false} />;
  return (
    <div className="analisis-cuerpo">
      {f.datos.length > 0 && <div className="telemetria"><p className="equipos-tele"><strong>{l}</strong><strong>{v}</strong></p>
        {f.datos.map((b) => <section key={b.titulo}><h3>{b.titulo}</h3><dl className="comparadas">{b.datos.map((x) => <div key={x.n}><dt>{x.n}</dt><dd>{x.l}</dd><dd>{x.v}</dd><i aria-hidden style={{ background: `linear-gradient(90deg, var(--marca) ${x.parte}%, var(--apagada) 0)` }} /></div>)}</dl></section>)}
        {vivo && <p className="nota">Datos reales de ESPN a las {new Date(f.hora).toLocaleTimeString("es-ES")}. Se renuevan solos cada 25 segundos.</p>}</div>}
      {f.datos.length === 0 && <p className="aviso info">{f.jugado ? "ESPN no mide este partido: solo da el marcador, los goles y las tarjetas. Aquí no se rellena con cifras inventadas." : "ESPN todavía no tiene estadísticas de estos equipos."}</p>}
      {f.ultimos.some((x) => x.length > 0) && <section><h3>Últimos partidos, del más reciente al más antiguo</h3><div className="dos-col igual">{f.ultimos.map((xs, i) => <div key={i}><h4>{i ? v : l}</h4><ul className="ultimos">{xs.map((x) => <li key={x.fecha + x.rival}><span className={`sello ${x.r === "G" ? "bien" : x.r === "P" ? "mal" : ""}`}>{{ G: "Ganó", E: "Empató", P: "Perdió" }[x.r]}</span><span>{x.fuera ? "en casa de" : x.r === "E" ? "con" : x.r === "G" ? "a" : "con"} {x.rival}</span><strong>{x.marcador}</strong></li>)}</ul></div>)}</div></section>}
      {f.bajas.some((x) => x.length > 0) && <section><h3>Bajas y dudas</h3><div className="dos-col igual">{f.bajas.map((xs, i) => <div key={i}><h4>{i ? v : l}</h4>{xs.length ? <ul className="lideres">{xs.map((x) => <li key={x.quien}><span>{x.motivo}</span><b>{x.quien}</b><strong>{x.estado}</strong></li>)}</ul> : <p className="nota">Ninguna, según ESPN.</p>}</div>)}</div></section>}
    </div>
  );
}

const FUENTE = { mercado: "El mercado", modelo: "Cálculo propio", clubelo: "Club Elo" };
const MODELO: Partial<Record<Juego["dep"], string>> = { nfl: "nfelo", college: "ESPN (FPI) mezclado con el mercado" };
function Fuentes({ j, pick }: { j: Juego; pick: Opcion }) {
  const { datos } = useDatos<Resumen>("resumen"), r = datos?.deportes[j.dep];
  const manda = j.dicen.mercado && (j.dep === "futbol" || !j.dicen.modelo) ? "mercado" : "modelo";
  const merc = r?.mercados.find((m) => m.nombre === pick.cod), tramo = r?.tramos.filter((t) => Number(t.nombre) <= pick.p).at(-1);
  return (
    <div className="analisis-cuerpo">
      <section><h3>Lo que dice cada fuente</h3><div className="repartos">{(Object.keys(FUENTE) as (keyof typeof FUENTE)[]).map((f) => j.dicen[f] && <Reparto key={f} j={j} p={j.dicen[f]} nombre={`${(f === "modelo" && MODELO[j.dep]) || FUENTE[f]}${f === manda ? " (la que se usa)" : ""}`} />)}</div>
        <p className="nota">{j.dep === "futbol" ? manda === "mercado" ? "La probabilidad sale de las cuotas del mercado, quitando el margen de la casa: comparado con 17.500 partidos, acierta más que el cálculo propio." : "Aún no hay cuotas de este partido, así que se usa el cálculo propio, con los goles de los últimos partidos de cada equipo. No sabe de bajas ni alineaciones."
          : manda === "mercado" ? "No había pronóstico propio de este partido: la probabilidad sale de sus cuotas de antes de empezar, quitando el margen de la casa." : j.dep === "nfl" ? "La probabilidad es la de nfelo, que ya tiene en cuenta el mercado." : j.dep === "college" ? "Mezcla el pronóstico de ESPN con las cuotas del mercado, que pesan más porque aciertan más." : j.dep === "tenis" ? "Sale del nivel de cada tenista según sus últimos resultados. No sabe de lesiones ni de cansancio." : "Sale del rendimiento de cada equipo esta temporada. No sabe de lesiones ni descansos: el mercado, sí."}</p></section>
      {j.elo && <section><h3>Nivel (Elo)</h3><p>{j.l}: <strong>{num(j.elo[0])}</strong>. {j.v}: <strong>{num(j.elo[1])}</strong>.</p></section>}
      {j.forma && <section><h3>Racha, del más antiguo al más reciente</h3>{j.forma.map((f, i) => <p key={i} className="racha"><span>{i ? j.v : j.l}</span>{[...f].map((x, k) => <b key={k} className={x === "G" ? "g" : x === "P" ? "p" : ""} title={x === "G" ? "Ganó" : x === "P" ? "Perdió" : "Empató"}>{x}</b>)}</p>)}</section>}
      {pick.p >= MINIMO && (merc || tramo) && <section><h3>¿Se cumple?</h3><p className="texto">En los últimos 12 meses{merc && <>, los picks de «{nombreMercado(pick.cod).toLowerCase()}» acertaron {num(merc.ok)} de {num(merc.n)}: un {pct(merc.ok / merc.n, 1)}, y lo previsto era un {pct(merc.prev, 1)}</>}{tramo && <>{merc ? ". De los" : ", de los"} que tenían una probabilidad parecida a esta se cumplió un {pct(tramo.ok / tramo.n, 1)}</>}.</p></section>}
    </div>
  );
}
