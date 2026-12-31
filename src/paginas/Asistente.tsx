import { useEffect, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import { justa, valor, verCuota } from "../calculo";
import { poner } from "../combinada";
import { Espera, llano, num, pct, signo, useDatos } from "../comunes";
import { mismoDia, nombreMercado, pickDe, lectura } from "../juegos";
import { Cabezal, DEPORTES } from "../Piezas";
import { FilaCorta } from "../Tarjetas";
import type { DeportePick, Pronosticos, Resumen } from "../tipos";
import { RAPIDAS, disponibles, juntos, type Par } from "./Combinada";

const SUGERENCIAS = ["¿Cuáles son los mejores picks de hoy?", "Hazme una combinada prudente", "¿Cuánto acierta la web?", "¿Qué es el valor esperado?"];
const PALABRAS: [RegExp, DeportePick][] = [[/futbol|soccer|liga/, "futbol"], [/tenis/, "tenis"], [/\bnfl\b|americano/, "nfl"], [/college|ncaa|universit/, "college"], [/\bnba\b|baloncesto|basket/, "nba"], [/hockey|\bnhl\b/, "hockey"]];
const Picks = ({ xs }: { xs: Par[] }) => <div className="lista-corta">{xs.map((x) => <FilaCorta key={x.j.id} {...x} />)}</div>;
const VACIAS = new Set("real club atletico united city sporting deportivo como para esta este hoy manana quien gana ganara partido juega contra equipo liga picks pick mejores dame sobre new los las del state san".split(" "));

/** Responde con los datos de la web: reglas, sin inteligencia artificial ni envío de lo que se escribe. */
function responder(pregunta: string, d: Pronosticos, r: Resumen): ReactNode {
  const t = llano(pregunta), hay = (e: RegExp) => e.test(t), dep = PALABRAS.find(([e]) => e.test(t))?.[1], nombre = dep && DEPORTES.find(([x]) => x === dep)![1];
  if (hay(/kelly|cuanto (apuesto|apostar|dinero)|stake|bank/)) return <p>El método de Kelly dice qué parte de tu dinero apostar: la ventaja dividida entre lo que ganas por cada unidad. Con un 60 % a cuota 1,80 sale un 10 %. Es muy agresivo, por eso la web propone un cuarto de esa cifra. Si no hay ventaja, la respuesta es cero. Tienes la calculadora dentro de cada análisis.</p>;
  if (hay(/valor|\bev\b|cuota minima|compensa/)) return <p>El valor esperado es lo que ganarías de media por cada 100 apostados: probabilidad por cuota, menos 1. Con un 60 %, una cuota de 1,80 da {signo(valor(0.6, 1.8) * 100)} %, y una de 1,60 da {signo(valor(0.6, 1.6) * 100)} %. La cuota mínima es donde queda en cero: con un 60 %, {verCuota(justa(0.6), "decimal")}.</p>;
  if (hay(/acierta|acierto|fiable|fiar|resultado|porcentaje|racha|estadistica|historial|mejor (liga|deporte|mercado)/)) {
    const x = r.deportes[dep ?? "todos"];
    if (!x) return <p>Todavía no hay partidos terminados de ese deporte.</p>;
    const m = x.mercados.filter((y) => y.n >= 50).sort((a, b) => b.ok / b.n - a.ok / a.n)[0];
    return <><p>{nombre ? `En ${nombre}, en` : "En"} los últimos 12 meses acertó {num(x.ok)} de {num(x.n)}: un {pct(x.ok / x.n, 1)}. Lo previsto era un {pct(x.prev, 1)}.{x.saldo != null && ` Apostando 100 a cada uno de los ${num(x.nq)} con cuota real, el saldo medio habría sido de ${signo(x.saldo)}.`}{m && x.mercados.length > 2 && ` Lo que más acierta es «${nombreMercado(m.nombre).toLowerCase()}», un ${pct(m.ok / m.n, 1)}.`}</p><p><Link to={`/resultados${dep ? `/${dep}` : ""}`}>Ver todos los resultados</Link></p></>;
  }
  const libres = disponibles(d.juegos).filter((x) => !dep || x.j.dep === dep);
  const buscar = (dias: number[]) => libres.filter((x) => dias.some((n) => mismoDia(x.j.fecha, n)));
  if (hay(/combinada|combina|parlay|acumulad/)) {
    const cual = hay(/tripl|tres|\b3\b|pagad/) ? RAPIDAS[1] : hay(/cuatro|\b4\b/) ? RAPIDAS[2] : RAPIDAS[0], xs = cual.hacer(libres);
    if (xs.length < 2) return <p>Ahora no hay bastantes picks claros{nombre && ` de ${nombre}`} para una combinada.</p>;
    return <><p>{cual.nombre}: acertar todo tiene un {pct(juntos(xs))} de probabilidad, así que tendría que pagar {verCuota(justa(juntos(xs)), "decimal")} o más.</p><Picks xs={xs} /><p><Link className="secundario" to="/combinada" onClick={() => poner(xs.map((x) => ({ id: x.j.id, cod: x.o.cod })))}>Llevarla a Combinada</Link></p></>;
  }
  // Un equipo o una liga por su nombre: cuentan las palabras que lo distinguen.
  const palabras = t.split(/[^a-z0-9]+/).filter((x) => x.length > 3 && !VACIAS.has(x));
  const puntos = d.juegos.map((j) => { const n = llano(`${j.l} ${j.v}`).split(/[^a-z0-9]+/); return { j, n: palabras.filter((p) => n.includes(p)).length }; }).filter((x) => x.n), tope = Math.max(0, ...puntos.map((x) => x.n));
  if (tope) { const js = puntos.filter((x) => x.n === tope).slice(0, 3).map((x) => x.j); return <>{js.length === 1 && <p>{lectura(js[0])}</p>}<Picks xs={js.map((j) => ({ j, o: pickDe(j) }))} /></>; }
  if (hay(/directo|vivo|ahora|jugando/)) return <p>Los marcadores de ahora están en <Link to="/en-vivo">En vivo</Link>. Ahí sale también cómo va cada pick.</p>;
  if (hay(/como (funciona|se calcula|calcul)|modelo|datos|fuente/)) return <p>En fútbol manda el mercado: se toman las cuotas, se quita el margen de la casa y se calculan todas las apuestas. Donde aún no hay cuotas se usa un cálculo propio con los goles de cada equipo. <Link to="/como-funciona">Está contado entero en Cómo funciona</Link>.</p>;
  if (hay(/pick|mejor|hoy|manana|segur|probable|apuesta|recomiend|pronostico/) || dep) {
    const manana = hay(/manana/), xs = buscar([manana ? 1 : 0]), ys = xs.length ? xs : libres;
    if (!ys.length) return <p>Ahora mismo no hay picks claros{nombre && ` de ${nombre}`}. {dep === "tenis" && "Los de tenis aparecen cuando se publica el cuadro del torneo."}</p>;
    return <><p>{xs.length ? `Los más probables de ${manana ? "mañana" : "lo que queda de hoy"}${nombre ? ` en ${nombre}` : ""}:` : `${manana ? "Mañana" : "Hoy ya"} no hay picks claros${nombre ? ` de ${nombre}` : ""}. Estos son los siguientes:`}</p><Picks xs={ys.slice(0, 5)} /><p className="nota">Ninguno es seguro. Compara la cuota mínima con la de tu casa.</p></>;
  }
  return <p>No sé responder a eso. Puedo buscar un equipo, darte los picks de hoy o de mañana, montar una combinada, contarte cuánto acierta la web o explicar qué son el valor y Kelly.</p>;
}

export function Asistente() {
  const p = useDatos<Pronosticos>("pronosticos"), r = useDatos<Resumen>("resumen");
  const [charla, setCharla] = useState<{ yo: string; ella: ReactNode }[]>([]), [texto, setTexto] = useState(""), fin = useRef<HTMLDivElement>(null);
  useEffect(() => { if (charla.length) fin.current?.scrollIntoView({ block: "start" }); }, [charla]);
  const cabecera = <Cabezal><h1>Asistente</h1><p className="entrada">Pregunta por un equipo, los picks del día o cómo se calcula algo. Responde con los datos de esta web, sin inteligencia artificial.</p></Cabezal>;
  if (!p.datos || !r.datos) return <>{cabecera}<Espera error={p.error || r.error} /></>;
  const preguntar = (q: string) => { if (!q.trim()) return; setCharla([...charla, { yo: q.trim(), ella: responder(q, p.datos!, r.datos!) }]); setTexto(""); };
  return (
    <>
      {cabecera}
      <div className="charla" role="log" aria-label="Conversación">{charla.map((c, i) => <div key={i} ref={i === charla.length - 1 ? fin : undefined}><p className="yo">{c.yo}</p><div className="ella">{c.ella}</div></div>)}</div>
      <div className="sugerencias">{SUGERENCIAS.map((s) => <button key={s} type="button" className="secundario" onClick={() => preguntar(s)}>{s}</button>)}</div>
      <form className="preguntar" onSubmit={(e) => { e.preventDefault(); preguntar(texto); }}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe un equipo o una pregunta" aria-label="Tu pregunta" /><button type="submit" className="secundario lleno">Preguntar</button></form>
    </>
  );
}
