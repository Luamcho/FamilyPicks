import { useState } from "react";
import { Link } from "react-router-dom";
import { justa, valor, verCuota } from "../calculo";
import { Espera, num, pct, useBoleto, useDatos } from "../comunes";
import { picksDe, porFecha, resumir, terminados } from "../historial";
import { NFL } from "../nombres";
import { Cabezal, DEPORTES, Icono, Luces, Segmentos, Veinte } from "../Piezas";
import type { Deporte, Pasados, Pick, Picks } from "../tipos";

const nombre = (k: Pick, e: string) => (k.deporte === "nfl" ? NFL[e] ?? e : e);
const falla = (p: number) => (1 - p >= 0.15 ? `${Math.round((1 - p) * 10)} de cada 10` : `1 de cada ${Math.round(1 / (1 - p))}`);
export const titulo = (k: Pick) => (k.tipo === "gana" ? `Gana ${nombre(k, k.equipo)}` : `${nombre(k, k.equipo)} gana o empata`);
const partido = (k: Pick) => (k.deporte === "futbol" ? `${k.local} – ${k.visitante}`  : k.neutral ? `${k.local} contra ${k.visitante}, en campo neutral` : `${nombre(k, k.visitante)} en casa de ${nombre(k, k.local)}`);
const rival = (k: Pick) => (k.neutral ? `Contra ${nombre(k, k.lado === 1 ? k.visitante : k.local)}, en campo neutral` : k.lado === 1 ? `Contra ${nombre(k, k.visitante)}, en casa` : `Contra ${nombre(k, k.local)}, fuera`);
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
  const { marcar } = useBoleto();
  const [deporte, setDeporte] = useState<Deporte | "todos">("todos");
  const [tipo, setTipo] = useState<Tipo>("gana");
  const [dias, setDias] = useState("7");
  const [todos, setTodos] = useState(false);
  const cabecera = <Cabezal><h1>Los picks más probables</h1>
    <p className="entrada">Del menos al más arriesgado. Ninguno es seguro: apuesta solo si tu casa paga más que la cuota mínima.</p><Tablon /></Cabezal>;
  if (!datos) return <>{cabecera}<Espera error={error} /></>;

  const ahora = Date.now();
  const enFecha = datos.picks.filter((k) => k.tipo === tipo && new Date(k.fecha).getTime() > ahora && new Date(k.fecha).getTime() < ahora + Number(dias) * 864e5);
  const vistos = deporte === "todos" ? enFecha : enFecha.filter((k) => k.deporte === deporte);
  const lista = todos ? vistos : vistos.slice(0, 10);
  const tres = vistos.slice(0, 3), juntos = tres.reduce((s, k) => s * k.p, 1);
  const conEmpate = deporte === "todos" || deporte === "futbol";
  const cambiar = (f: () => void) => { f(); setTodos(false); marcar(null); };
  const cuenta = (d: Deporte) => enFecha.filter((k) => k.deporte === d).length;
  return (
    <>
      {cabecera}
      <Segmentos nombre="Deporte" clase="pestanas" valor={deporte}
        elegir={(d) => cambiar(() => { setDeporte(d); if (d !== "todos" && d !== "futbol") setTipo("gana"); })}
        opciones={[["todos", <>Todos <small>{enFecha.length}</small></>], ...DEPORTES.map(([d, t]): [Deporte, React.ReactNode] => [d, <>{t} <small>{cuenta(d)}</small></>])]} />
      <div className="barra">
        {conEmpate && <Segmentos nombre="Tipo de pick" valor={tipo} elegir={(t) => cambiar(() => setTipo(t))} opciones={[["gana", "Gana"], ["doble", "Gana o empata"]]} />}
        <select aria-label="Fechas" value={dias} onChange={(e) => cambiar(() => setDias(e.target.value))}>
          <option value="1">En 24 horas</option><option value="3">En 3 días</option><option value="7">En 7 días</option><option value="30">Sin límite</option>
        </select>
      </div>

      <section aria-label="Picks">
        {lista.length > 0 && <div className="tablero">
          <div className="tablero-cab" aria-hidden><span>Probabilidad</span><span>Pick</span><span>Cuota mínima</span><span>Mercado</span></div>
          {lista.map((k) => <Tarjeta key={k.id} k={k} />)}
        </div>}
        {vistos.length === 0 && <p className="aviso info">Ningún partido de estas fechas llega al 65 % de probabilidad. Prueba con más días{tipo === "gana" && conEmpate ? " o con «Gana o empata»" : " o con otro deporte"}.</p>}
        {vistos.length > lista.length && <button type="button" className="secundario ver-mas" onClick={() => setTodos(true)}>Ver los {vistos.length} picks</button>}
        {tres.length === 3 && <Combinada juntos={juntos} />}
        <p className="origen">Actualizado el {new Date(datos.actualizado).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" })}. En fútbol, NBA y hockey el cálculo no tiene en cuenta lesiones ni descansos: míralos antes. <Link to="/como-funciona">Cómo se calcula y de dónde salen los datos</Link></p>
      </section>
    </>
  );
}

function Tarjeta({ k }: { k: Pick }) {
  const { marca, marcar, formato } = useBoleto();
  const [clase, texto] = veredicto(k);
  const activa = marca?.id === k.id;
  return (
    <article className={activa ? "pick activa" : "pick"}>
      <div className="riesgo"><strong>{pct(k.p)}</strong><Veinte p={k.p} /><span>Falla {falla(k.p)}</span></div>
      <div className="equipos"><h2>{titulo(k)}</h2><span>{rival(k)}</span><span className="meta"><Icono de={k.deporte} />{k.competicion}, {cuando(k.fecha)}</span></div>
      <div className="dato"><span className="rotulo">Cuota mínima</span><strong>{verCuota(justa(k.p), formato)}</strong></div>
      <div className="dato"><span className="rotulo">Mercado</span>{k.cuota && <strong>{verCuota(k.cuota, formato)}</strong>}<span className={`sello ${clase}`}>{texto}</span></div>
      <button type="button" className="secundario calcular" aria-pressed={activa} aria-label={`Calcular: ${titulo(k)}`}
        onClick={() => marcar(activa ? null : { id: k.id, signo: "", seleccion: titulo(k), partido: partido(k), p: k.p, cuota: k.cuota, casa: k.casa, fuente: k.fuente })}>Calcular</button>
    </article>
  );
}

function Combinada({ juntos }: { juntos: number }) {
  const { formato } = useBoleto();
  return <p className="aviso">Cuidado con las combinadas: la probabilidad de acertar juntos los tres primeros baja al {pct(juntos)}. Para compensar, tendrían que pagarte más de {verCuota(justa(juntos), formato)}.</p>;
}

/** El acierto real del último año, luz a luz; el detalle vive en Resultados. */
function Tablon() {
  const nfl = useDatos<Pasados>("pasados-nfl").datos, college = useDatos<Pasados>("pasados-college").datos, nba = useDatos<Pasados>("pasados-nba").datos, hockey = useDatos<Pasados>("pasados-hockey").datos;
  const xs = nfl && college && nba && hockey ? [nfl, college, nba, hockey].flatMap((d) => picksDe(terminados(d))).sort(porFecha) : [];
  const r = resumir("", xs);
  return (
    <div className="tablon">
      {r.n > 0 && <Luces aciertos={xs.map((x) => x.ok)} />}
      <p>{r.n > 0 && <>Cada luz es un pick de NFL, college, NBA o hockey de los últimos 12 meses. <strong>{num(r.aciertos)} de {num(r.n)}</strong> encendidas: acertó un {pct(r.real, 1)} y lo previsto era un {pct(r.previsto, 1)}. </>}
        <Link to="/resultados">Ver resultados</Link></p>
    </div>
  );
}
