import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { MINIMO, justa, kelly, leerCuota, marcadores, valor, verCuota, type Familia, type Opcion } from "./calculo";
import { Espera, num, pct, signo, useBoleto, useDatos } from "./comunes";
import { enlaceEspn, ficha, useDirecto, type Ficha } from "./directo";
import { enMarcha, estadoDe, firme, lectura, nombreMercado, opcion, opcionesDe, partidoDe, pickDe, texto } from "./juegos";
import { Icono, Segmentos } from "./Piezas";
import { Equipos, Fase, Sello, Sumar } from "./Tarjetas";
import type { Juego, Pronosticos, Resumen } from "./tipos";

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

type Vista = "pronostico" | "estadisticas" | "fuentes";
function Partido({ id }: { id: string }) {
  const { datos, error } = useDatos<Pronosticos>("pronosticos");
  const j = datos?.juegos.find((x) => x.id === id);
  const vivo = useDirecto(j ? enMarcha([j]) : []).partidos.get(id);
  const [vista, setVista] = useState<Vista>("pronostico");
  if (!datos) return <Espera error={error} />;
  if (!j) return <><h2>Este partido ya no está</h2><p className="texto">Los pronósticos se guardan hasta un día después de empezar. Si el pick era claro, su resultado sale en Resultados.</p></>;
  const pick = pickDe(j), e = estadoDe(j, pick.cod, vivo);
  return (
    <>
      <header className="analisis-cab"><Fase e={e} fecha={j.fecha} /><div><h2 className="oculto">{partidoDe(j)}</h2><Equipos j={j} g={e.g} /><p className="meta"><Icono de={j.dep} />{j.liga}{j.neutral && ", campo neutral"}{j.detalle && `, ${j.detalle}`}</p></div></header>
      <Segmentos nombre="Parte del análisis" valor={vista} elegir={setVista} opciones={[["pronostico", "Pronóstico"], ["estadisticas", "Estadísticas"], ["fuentes", "De dónde sale"]]} />
      {vista === "pronostico" ? <Pronostico j={j} pick={pick} ok={e.ok} previo={e.fase === "previo"} /> : vista === "estadisticas" ? <Estadisticas j={j} /> : <Fuentes j={j} pick={pick} />}
      <div className="acciones pie"><Compartir titulo={partidoDe(j)} ruta={`/?partido=${j.id}`} cuerpo={`${partidoDe(j)}: ${texto(pick.cod, j.l, j.v)}, ${pct(pick.p)}. Cuota mínima ${verCuota(justa(pick.p), "decimal")}.`} />
        {enlaceEspn(j.dep, j.espn) && <a className="secundario" href={enlaceEspn(j.dep, j.espn)} target="_blank" rel="noreferrer">Ver en ESPN</a>}</div>
    </>
  );
}

/** Reparto de 1, X y 2 en una barra. */
function Reparto({ j, p = j.p, nombre }: { j: Juego; p?: number[]; nombre?: string }) {
  const n = p.length === 3 ? [j.l, "Empate", j.v] : [j.l, j.v];
  return <div className="reparto">{nombre && <h4>{nombre}</h4>}<div className="reparto-barra" aria-hidden>{p.map((x, i) => <i key={i} style={{ flexGrow: x }} className={i === 0 ? "uno" : i === p.length - 1 ? "dos" : "equis"} />)}</div>
    <ul>{p.map((x, i) => <li key={i}><span>{n[i]}</span> <strong>{pct(x)}</strong></li>)}</ul></div>;
}

const FAMILIAS: [Familia, string][] = [["ganador", "Ganador"], ["doble", "Doble oportunidad"], ["goles", "Goles"], ["handicap", "Hándicap"], ["sets", "Sets"]];
function Pronostico({ j, pick, ok, previo }: { j: Juego; pick: Opcion; ok?: boolean; previo: boolean }) {
  const { formato } = useBoleto(), ops = opcionesDe(j);
  const [cod, setCod] = useState(pick.cod), o = opcion(j, cod)!;
  const prudente = ops.filter((x) => x.p <= 0.9 && x.cod !== pick.cod).reduce<Opcion | null>((m, x) => (!m || x.p > m.p ? x : m), null);
  const arriesgada = ops.filter((x) => x.p >= 0.33 && x.p <= 0.55 && x.cod !== "X").reduce<Opcion | null>((m, x) => (!m || x.p > m.p ? x : m), null);
  const exactos = j.g && marcadores(...j.g).flatMap((f, a) => f.map((p, b) => ({ a, b, p }))).sort((x, y) => y.p - x.p).slice(0, 5);
  return (
    <div className="analisis-cuerpo">
      <Reparto j={j} />
      <section className="principal-pick"><div><h3>{firme(pick) ? "El pick" : "Lo más probable"}</h3><p className="gordo">{texto(pick.cod, j.l, j.v)} {ok != null && <Sello ok={ok} />}</p><p className="nota">{lectura(j)}</p></div><strong>{pct(pick.p)}</strong></section>
      <div className="dos-col">
        <section><h3>Apuestas del partido</h3><p className="nota">Toca una para calcularla. La cifra grande es la cuota mínima.</p>
          {FAMILIAS.map(([f, t]) => { const xs = ops.filter((x) => x.familia === f); return xs.length > 0 && <div key={f} className="familia"><h4>{t}</h4><div>{xs.map((x) => <button key={x.cod} type="button" aria-pressed={x.cod === cod} onClick={() => setCod(x.cod)}><span>{texto(x.cod, j.l, j.v)}</span><strong>{verCuota(justa(x.p), formato)}</strong><small>{pct(x.p)}{x.cuota && <>, paga {verCuota(x.cuota, formato)}</>}</small></button>)}</div></div>; })}
        </section>
        <Calculadora key={cod} j={j} o={o} previo={previo} />
      </div>
      <section><h3>Otras formas de jugarlo</h3><div className="estrategias">
        {prudente && prudente.p > pick.p && <p><strong>Más prudente</strong>{texto(prudente.cod, j.l, j.v)}: {pct(prudente.p)}, pero la cuota justa es solo {verCuota(justa(prudente.p), formato)}.</p>}
        {arriesgada && <p><strong>Más arriesgada</strong>{texto(arriesgada.cod, j.l, j.v)}: {pct(arriesgada.p)}. Necesitas que pague {verCuota(justa(arriesgada.p), formato)} o más.</p>}
        {exactos && <p><strong>Marcadores más probables</strong>{exactos.map((x) => `${x.a}-${x.b} (${pct(x.p)})`).join(", ")}.</p>}
      </div></section>
    </div>
  );
}

const FRACCIONES: [string, string][] = [["0.125", "⅛"], ["0.25", "¼"], ["0.5", "½"], ["1", "Entero"]];
export const euros = (x: number) => num(x, x < 100 ? 2 : 0);
/** Con el dinero total y la cuota de la casa, cuánto apostar según Kelly. */
export function Kelly({ p, cuotaInicial, nombre }: { p: number; cuotaInicial?: number; nombre: string }) {
  const { formato } = useBoleto();
  const [cuota, setCuota] = useState(cuotaInicial ? verCuota(cuotaInicial, formato) : "");
  const [banca, setBanca] = useState(() => localStorage.getItem("banca") ?? "100");
  const [parte, setParte] = useState("0.25");
  const c = leerCuota(cuota), b = Number(banca.replace(",", ".")), ev = c ? valor(p, c) : null, apuesta = c && b > 0 ? b * kelly(p, c) * Number(parte) : 0;
  const raro = ev != null && ev > 0.1, clase = ev == null || raro ? "" : ev > 0.02 ? "sube" : ev < -0.02 ? "baja" : "igual";
  return (
    <>
      <div className="filtros">
        <label>Cuota de tu casa<input value={cuota} onChange={(e) => setCuota(e.target.value)} placeholder="2,10 o +110" aria-invalid={cuota !== "" && !c} /></label>
        <label>Tu dinero<input inputMode="decimal" value={banca} aria-invalid={!(b > 0)} onChange={(e) => { setBanca(e.target.value); localStorage.setItem("banca", e.target.value); }} /></label>
      </div>
      <Segmentos nombre="Parte de Kelly" valor={parte} elegir={setParte} opciones={FRACCIONES} />
      <div className={`resultado ${clase}`} role="status" aria-label={nombre}>
        {cuota && !c ? <p>No entiendo esa cuota. Escríbela como 2,10 o como +110.</p>
          : ev == null ? <p>Escribe la cuota de tu casa. Tiene que pasar de {verCuota(justa(p), formato)} para que compense.</p>
          : clase === "sube" ? <><strong>{euros(apuesta)}</strong><p>Es lo que propone Kelly. La ventaja es de {signo(ev * 100)} %, si la probabilidad es correcta.</p></>
          : raro ? <><strong>Desconfía</strong><p>Saldría una ventaja de {signo(ev * 100)} %. Tanta diferencia casi siempre es una baja o un dato que el cálculo no conoce, no un regalo: compruébalo antes.</p></>
          : <><strong>No apuestes</strong><p>{clase === "igual" ? "Paga más o menos lo justo: no hay ventaja." : `Paga menos de lo justo. De media perderías ${num(-ev * 100, 1)} de cada 100.`}</p></>}
      </div>
    </>
  );
}
function Calculadora({ j, o, previo }: { j: Juego; o: Opcion; previo: boolean }) {
  return <section className="calculadora"><h3>¿Cuánto apostar?</h3><p className="nota">{texto(o.cod, j.l, j.v)}, {pct(o.p, 1)}.{o.cuota && ` La cuota es la de ${j.casa ?? "mercado"}; pon la de tu casa.`}</p>
    <Kelly p={o.p} cuotaInicial={o.cuota} nombre="Cuánto apostar" />
    {previo && <p className="con-sumar"><Sumar j={j} cod={o.cod} />Llevar a la combinada</p>}</section>;
}

function Estadisticas({ j }: { j: Juego }) {
  const [f, setF] = useState<Ficha | null>(null), [error, setError] = useState(false);
  useEffect(() => {
    if (j.dep === "tenis") return;
    let sigue = true;
    const pedir = () => ficha(j.dep, j.espn).then((x) => { if (sigue) { setF(x); setError(false); } }).catch(() => sigue && setError(true));
    void pedir();
    const cada = setInterval(() => { if (!document.hidden) void pedir(); }, 60e3);
    return () => { sigue = false; clearInterval(cada); };
  }, [j]);
  if (j.dep === "tenis") return <p className="aviso info">ESPN no publica estadísticas de los partidos de tenis.</p>;
  if (!f) return error ? <p className="aviso">ESPN no responde ahora mismo. Se volverá a intentar en un minuto.</p> : <Espera error={false} />;
  const cifra = (x: string) => Number(x.replace(",", ".")) || 0;
  return (
    <div className="analisis-cuerpo">
      {f.datos.length > 0 ? <section><h3>{f.jugado ? "En este partido" : "Esta temporada"}</h3><dl className="comparadas">{f.datos.map(([n, a, b]) => { const s = cifra(a) + cifra(b); return <div key={n}><dt>{n}</dt><dd>{a}</dd><dd>{b}</dd><i aria-hidden style={{ background: `linear-gradient(90deg, var(--marca) ${s ? (100 * cifra(a)) / s : 50}%, var(--apagada) 0)` }} /></div>; })}</dl></section>
        : <p className="aviso info">ESPN todavía no tiene estadísticas de este partido, y de algunas ligas no las publica nunca. Aquí no se rellenan con estimaciones.</p>}
      {f.ultimos.some((x) => x.length > 0) && <section><h3>Últimos partidos, del más reciente al más antiguo</h3><div className="dos-col igual">{f.ultimos.map((xs, i) => <div key={i}><h4>{i ? j.v : j.l}</h4><ul className="ultimos">{xs.map((x) => <li key={x.fecha + x.rival}><span className={`sello ${x.r === "G" ? "bien" : x.r === "P" ? "mal" : ""}`}>{{ G: "Ganó", E: "Empató", P: "Perdió" }[x.r]}</span><span>{x.fuera ? "en casa de" : x.r === "E" ? "con" : x.r === "G" ? "a" : "con"} {x.rival}</span><strong>{x.marcador}</strong></li>)}</ul></div>)}</div></section>}
    </div>
  );
}

const FUENTE = { mercado: "El mercado", modelo: "Cálculo propio", clubelo: "Club Elo" };
const MODELO: Partial<Record<Juego["dep"], string>> = { nfl: "nfelo", college: "ESPN (FPI) mezclado con el mercado" };
function Fuentes({ j, pick }: { j: Juego; pick: Opcion }) {
  const { datos } = useDatos<Resumen>("resumen"), r = datos?.deportes[j.dep];
  const manda = j.dep === "futbol" && j.dicen.mercado ? "mercado" : "modelo";
  const merc = r?.mercados.find((m) => m.nombre === pick.cod), tramo = r?.tramos.filter((t) => Number(t.nombre) <= pick.p).at(-1);
  return (
    <div className="analisis-cuerpo">
      <section><h3>Lo que dice cada fuente</h3><div className="repartos">{(Object.keys(FUENTE) as (keyof typeof FUENTE)[]).map((f) => j.dicen[f] && <Reparto key={f} j={j} p={j.dicen[f]} nombre={`${(f === "modelo" && MODELO[j.dep]) || FUENTE[f]}${f === manda ? " (la que se usa)" : ""}`} />)}</div>
        <p className="nota">{j.dep === "futbol" ? manda === "mercado" ? "La probabilidad sale de las cuotas del mercado, quitando el margen de la casa: comparado con 17.500 partidos, acierta más que el cálculo propio." : "Aún no hay cuotas de este partido, así que se usa el cálculo propio, con los goles de los últimos partidos de cada equipo. No sabe de bajas ni alineaciones."
          : j.dep === "nfl" ? "La probabilidad es la de nfelo, que ya tiene en cuenta el mercado." : j.dep === "college" ? "Mezcla el pronóstico de ESPN con las cuotas del mercado, que pesan más porque aciertan más." : j.dep === "tenis" ? "Sale del nivel de cada tenista según sus últimos resultados. No sabe de lesiones ni de cansancio." : "Sale del rendimiento de cada equipo esta temporada. No sabe de lesiones ni descansos: el mercado, sí."}</p></section>
      {j.elo && <section><h3>Nivel (Elo)</h3><p>{j.l}: <strong>{num(j.elo[0])}</strong>. {j.v}: <strong>{num(j.elo[1])}</strong>.</p></section>}
      {j.forma && <section><h3>Racha, del más antiguo al más reciente</h3>{j.forma.map((f, i) => <p key={i} className="racha"><span>{i ? j.v : j.l}</span>{[...f].map((x, k) => <b key={k} className={x === "G" ? "g" : x === "P" ? "p" : ""} title={x === "G" ? "Ganó" : x === "P" ? "Perdió" : "Empató"}>{x}</b>)}</p>)}</section>}
      {pick.p >= MINIMO && (merc || tramo) && <section><h3>¿Se cumple?</h3><p className="texto">En los últimos 12 meses{merc && <>, los picks de «{nombreMercado(pick.cod).toLowerCase()}» acertaron {num(merc.ok)} de {num(merc.n)}: un {pct(merc.ok / merc.n, 1)}, y lo previsto era un {pct(merc.prev, 1)}</>}{tramo && <>{merc ? ". De los" : ", de los"} que tenían una probabilidad parecida a esta se cumplió un {pct(tramo.ok / tramo.n, 1)}</>}.</p></section>}
    </div>
  );
}
