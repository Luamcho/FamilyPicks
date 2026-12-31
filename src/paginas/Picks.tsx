import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MINIMO, verCuota, type Opcion } from "../calculo";
import { Espera, llano, num, pct, signo, useFormato, useDatos } from "../comunes";
import { usePronosticos } from "../cuotas";
import { useDirecto } from "../directo";
import { enMarcha, estadoDe, firme, mismoDia, opcionesDe, partidoDe, pickDe, seguro, texto } from "../juegos";
import { Marcadores } from "../Marcadores";
import { NotaCuotas } from "../PartidosDe";
import { Cabezal, DEPORTES, Luces, Segmentos } from "../Piezas";
import { Analizar, FichaJuego, FilaJuego } from "../Tarjetas";
import type { DeportePick, Juego, Resumen } from "../tipos";

type Cuando = "proximos" | "hoy" | "manana" | "vivo" | "seguros";
type Mercado = "mejor" | "ganador" | "doble" | "goles" | "handicap" | "sets";
type Vista = "lista" | "cuadricula" | "grafico";
const MERCADOS: [Mercado, string][] = [["mejor", "El mejor pick"], ["ganador", "Quién gana"], ["doble", "Gana o empata"], ["goles", "Goles"], ["handicap", "Hándicap"], ["sets", "Gana algún set"]];
const PAGINA = 30;
/** Deportes con marcador en directo arriba de la portada. */
const EN_PORTADA: DeportePick[] = ["nba", "hockey", "nfl", "college", "futbol"];

/** La apuesta que se enseña de un partido según el mercado elegido. */
function deMercado(j: Juego, m: Mercado): Opcion | null {
  if (m === "mejor") return pickDe(j);
  return opcionesDe(j).filter((o) => o.familia === m && o.cod !== "X" && o.cod !== "12" && (m === "ganador" || o.p <= 0.9)).reduce<Opcion | null>((a, o) => (!a || o.p > a.p ? o : a), null);
}

export function PaginaPicks() {
  const { datos, error, hora } = usePronosticos();
  const [deporte, setDeporte] = useState<DeportePick | "todos">("todos");
  const [cuando, setCuando] = useState<Cuando>("proximos");
  const [mercado, setMercado] = useState<Mercado>("mejor");
  const [orden, setOrden] = useState<"p" | "hora">("p");
  const [vista, setVista] = useState<Vista>(() => (localStorage.getItem("vista") as Vista) ?? "lista");
  const [busca, setBusca] = useState("");
  const [cuantos, setCuantos] = useState(PAGINA);
  const directo = useDirecto(useMemo(() => [...new Set([...EN_PORTADA, ...enMarcha(datos?.juegos ?? [])])], [datos]));
  const cabecera = <Cabezal><h1>Pronósticos</h1>
    <p className="entrada">Lo más probable de cada partido y la cuota a la que se paga ahora.</p><Marcador /></Cabezal>;
  if (!datos) return <>{cabecera}<Espera error={error} /></>;

  const q = llano(busca);
  const todos = datos.juegos.flatMap((j) => { const o = deMercado(j, mercado), vivo = directo.partidos.get(j.id); return o ? [{ j, o, vivo, e: estadoDe(j, o.cod, vivo) }] : []; });
  const pasa = (x: (typeof todos)[number], c: Cuando) => (c === "vivo" ? x.e.fase === "vivo" : c === "hoy" ? mismoDia(x.j.fecha) : x.e.fase === "previo" && (c === "proximos" || (c === "manana" ? mismoDia(x.j.fecha, 1) : seguro(x.o))));
  const enFecha = todos.filter((x) => pasa(x, cuando) && (!q || llano(`${x.j.l} ${x.j.v} ${x.j.liga}`).includes(q)));
  const vistos = enFecha.filter((x) => deporte === "todos" || x.j.dep === deporte)
    .sort((a, b) => Number(a.e.fase === "fin") - Number(b.e.fase === "fin") || (orden === "p" ? b.o.p - a.o.p : a.j.fecha.localeCompare(b.j.fecha)));
  const lista = vistos.slice(0, cuantos), cambiar = (f: () => void) => { f(); setCuantos(PAGINA); };
  const cuenta = (c: Cuando) => <small>{todos.filter((x) => pasa(x, c) && (deporte === "todos" || x.j.dep === deporte)).length}</small>;
  return (
    <>
      {cabecera}
      <Marcadores deportes={EN_PORTADA} directo={directo} portada />
      <Segmentos nombre="Deporte" clase="pestanas" valor={deporte} elegir={(d) => cambiar(() => { setDeporte(d); if (mercado !== "ganador") setMercado("mejor"); })}
        opciones={[["todos", <>Todos <small>{enFecha.length}</small></>], ...DEPORTES.map(([d, t]): [DeportePick, React.ReactNode] => [d, <>{t} <small>{enFecha.filter((x) => x.j.dep === d).length}</small></>])]} />
      <div className="barra">
        <Segmentos nombre="Cuándo" clase="segmentos deslizar" valor={cuando} elegir={(c) => cambiar(() => setCuando(c))}
          opciones={[["proximos", "Próximos"], ["hoy", <>Hoy {cuenta("hoy")}</>], ["manana", <>Mañana {cuenta("manana")}</>], ["vivo", <>En juego {cuenta("vivo")}</>], ["seguros", <>75 % o más {cuenta("seguros")}</>]]} />
        <Segmentos nombre="Vista" valor={vista} elegir={(v) => { setVista(v); localStorage.setItem("vista", v); }} opciones={[["lista", "Lista"], ["cuadricula", "Fichas"], ["grafico", "Gráfico"]]} />
      </div>
      <div className="barra buscador">
        <input type="search" value={busca} onChange={(e) => cambiar(() => setBusca(e.target.value))} placeholder="Busca un equipo o una liga" aria-label="Busca un equipo o una liga" />
        <select aria-label="Tipo de apuesta" value={mercado} onChange={(e) => cambiar(() => setMercado(e.target.value as Mercado))}>
          {MERCADOS.filter(([m]) => m === "mejor" || m === "ganador" || deporte === "todos" || (deporte === "futbol" ? m === "doble" || m === "goles" : deporte === "tenis" ? m === "sets" : m === "handicap")).map(([m, t]) => <option key={m} value={m}>{t}</option>)}
        </select>
        <select aria-label="Orden" value={orden} onChange={(e) => setOrden(e.target.value as "p" | "hora")}><option value="p">Más probables primero</option><option value="hora">Por hora</option></select>
      </div>

      <section aria-label="Partidos">
        {vista === "lista" && lista.length > 0 && <div className="tablero">
          <div className="juego-cab" aria-hidden><span>Hora</span><span>Partido</span><span>Pick y probabilidad</span><span>Cuota</span><span>Compensa desde</span></div>
          {lista.map((x) => <FilaJuego key={x.j.id} j={x.j} o={x.o} vivo={x.vivo} />)}</div>}
        {vista === "cuadricula" && <div className="fichas">{lista.map((x) => <FichaJuego key={x.j.id} j={x.j} o={x.o} vivo={x.vivo} />)}</div>}
        {vista === "grafico" && lista.length > 0 && <Grafico lista={lista} />}
        {vistos.length === 0 && <p className="aviso info">{q ? `Nada coincide con «${busca}».` : cuando === "vivo" ? "Ahora mismo no hay ningún partido con pronóstico en juego." : deporte === "tenis" ? "Todavía no hay partidos de tenis con rivales decididos. Aparecen en cuanto se publica el cuadro del torneo." : "No hay partidos con estos filtros. Prueba con otro deporte u otra fecha."}</p>}
        {vistos.length > lista.length && <button type="button" className="secundario ver-mas" onClick={() => setCuantos(cuantos + PAGINA)}>Ver más ({num(vistos.length - lista.length)})</button>}
        <NotaCuotas hora={hora} />
        <p className="origen">Pronósticos del {new Date(datos.actualizado).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}. <Link to="/como-funciona">Cómo se calcula y de dónde salen los datos</Link></p>
      </section>
    </>
  );
}

/** Probabilidad (punto) contra la que cobra el mercado (raya): si el punto queda a la derecha, la cuota paga de más. */
function Grafico({ lista }: { lista: { j: Juego; o: Opcion }[] }) {
  const formato = useFormato(), izq = (p: number) => ({ left: `${Math.min(100, Math.max(0, (p - 0.4) / 0.006))}%` });
  return (
    <div className="grafico">
      <p className="nota"><i className="real" />Probabilidad calculada <i className="previsto" />La que hace falta para no perder con la cuota del mercado</p>
      <ul>{lista.map(({ j, o }) => <li key={j.id}><Analizar j={j} clase="sutil"><b>{texto(o.cod, j.l, j.v)}</b><span>{partidoDe(j)}</span></Analizar>
        <span className="pista" aria-hidden>{o.cuota && <i className="previsto" style={izq(1 / o.cuota)} />}<i className={firme(o) ? "real" : "real hueco"} style={izq(o.p)} /></span><strong>{pct(o.p)}</strong><span>{o.cuota ? verCuota(o.cuota, formato) : o.aprox ? `≈${verCuota(o.aprox, formato)}` : "–"}</span></li>)}</ul>
      <div className="grafico-eje" aria-hidden><span>40 %</span><span>{pct(MINIMO)}</span><span>100 %</span></div>
    </div>
  );
}

/** Lo acertado de verdad: último día, última semana y último año. */
function Marcador() {
  const { datos } = useDatos<Resumen>("resumen"), r = datos?.deportes.todos;
  if (!r) return <div className="tablon" />;
  const ultimo = r.dias.at(-1)!, corte = new Date(new Date(ultimo.nombre).getTime() - 6 * 864e5).toISOString().slice(0, 10), semana = r.dias.filter((d) => d.nombre >= corte);
  const n = semana.reduce((s, d) => s + d.n, 0), ok = semana.reduce((s, d) => s + d.ok, 0);
  return (
    <div className="tablon">
      <dl className="cifras">
        <div><dt>{new Date(`${ultimo.nombre}T12:00`).toLocaleDateString("es-ES", { weekday: "long", day: "numeric" })}</dt><dd>{ultimo.ok} de {ultimo.n}</dd></div>
        <div><dt>7 días</dt><dd>{pct(ok / n, 1)}</dd></div>
        <div><dt>12 meses</dt><dd>{pct(r.ok / r.n, 1)}</dd></div>
        <div><dt>Previsto en 12 meses</dt><dd>{pct(r.prev, 1)}</dd></div>
        <div><dt>Saldo por 100 apostados</dt><dd>{signo(r.saldo)}</dd></div>
      </dl>
      <Luces aciertos={[...r.luces].map((x) => x === "1")} />
      <p>Cada luz es uno de los últimos {r.luces.length} picks terminados: encendida acertó, apagada falló. El saldo solo cuenta los {num(r.nq)} que tenían cuota real.</p>
    </div>
  );
}
