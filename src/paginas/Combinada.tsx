import { useState } from "react";
import { Kelly, Compartir } from "../Analisis";
import { justa, verCuota, type Opcion } from "../calculo";
import { TOPE, poner, quitar, useCombinada } from "../combinada";
import { Espera, pct, useBoleto, useDatos } from "../comunes";
import { dia, firme, hora, mismoDia, opcion, opcionesDe, partidoDe, pickDe, texto, veredicto } from "../juegos";
import { Cabezal, DEPORTES, Icono, Segmentos } from "../Piezas";
import { FilaCorta } from "../Tarjetas";
import type { DeportePick, Juego, Pronosticos } from "../tipos";

export interface Par { j: Juego; o: Opcion }
const porP = (a: Par, b: Par) => b.o.p - a.o.p;
/** Picks claros de partidos sin empezar, del más al menos probable. */
export const disponibles = (js: Juego[]): Par[] => js.filter((j) => new Date(j.fecha).getTime() > Date.now()).map((j) => ({ j, o: pickDe(j) })).filter((x) => firme(x.o)).sort(porP);
/** Combinadas de un toque. La triple busca las cuotas reales con menos margen, sin las que pagan de más: ahí suele haber una baja que el cálculo no ve. */
export const RAPIDAS: { nombre: string; que: string; hacer: (xs: Par[]) => Par[] }[] = [
  { nombre: "Doble prudente", que: "Los dos más probables", hacer: (xs) => xs.slice(0, 2) },
  { nombre: "Triple mejor pagada", que: "Las tres cuotas reales con menos margen", hacer: (xs) => xs.filter((x) => x.o.cuota && veredicto(x.j, x.o)[0] !== "ojo").sort((a, b) => b.o.p * b.o.cuota! - a.o.p * a.o.cuota!).slice(0, 3) },
  { nombre: "Cuatro favoritos", que: "Los cuatro más probables", hacer: (xs) => xs.slice(0, 4) },
];
export const juntos = (xs: Par[]) => xs.reduce((s, x) => s * x.o.p, 1);
const guardar = (xs: Par[]) => poner(xs.map((x) => ({ id: x.j.id, cod: x.o.cod })));

export function PaginaCombinada() {
  const { datos, error } = useDatos<Pronosticos>("pronosticos");
  const [deporte, setDeporte] = useState<DeportePick | "todos">("todos");
  const [cuando, setCuando] = useState<"todo" | "hoy" | "manana">("todo");
  const [cuantos, setCuantos] = useState(15);
  const cabecera = <Cabezal><h1>Combinada</h1><p className="entrada">Junta hasta {TOPE} partidos y mira qué probabilidad hay de acertarlos todos.</p></Cabezal>;
  if (!datos) return <>{cabecera}<Espera error={error} /></>;
  const enFecha = disponibles(datos.juegos).filter((x) => cuando === "todo" || mismoDia(x.j.fecha, cuando === "hoy" ? 0 : 1));
  const xs = enFecha.filter((x) => deporte === "todos" || x.j.dep === deporte);
  return (
    <>
      {cabecera}
      <div className="con-vale">
        <Vale juegos={datos.juegos} />
        <div>
          <Segmentos nombre="Deporte" clase="pestanas" valor={deporte} elegir={(d) => { setDeporte(d); setCuantos(15); }} opciones={[["todos", <>Todos <small>{enFecha.length}</small></>], ...DEPORTES.map(([d, t]): [DeportePick, React.ReactNode] => [d, <>{t} <small>{enFecha.filter((x) => x.j.dep === d).length}</small></>])]} />
          <div className="barra"><Segmentos nombre="Cuándo" valor={cuando} elegir={(c) => { setCuando(c); setCuantos(15); }} opciones={[["todo", "Todos los días"], ["hoy", "Hoy"], ["manana", "Mañana"]]} /></div>
          <section aria-label="Combinadas de un toque" className="rapidas">{RAPIDAS.map((r) => { const s = r.hacer(xs); return <button key={r.nombre} type="button" disabled={s.length < 2} onClick={() => guardar(s)}><strong>{r.nombre}</strong><span>{s.length < 2 ? "No hay bastantes partidos" : `${r.que}. Juntos, un ${pct(juntos(s))}`}</span></button>; })}</section>
          <section className="lista-corta"><h2>Picks para añadir</h2>
            {xs.slice(0, cuantos).map((x) => <FilaCorta key={x.j.id} {...x} />)}
            {xs.length === 0 && <p className="aviso info">No hay picks claros con estos filtros. Prueba con otro deporte u otro día.</p>}
            {xs.length > cuantos && <button type="button" className="secundario ver-mas" onClick={() => setCuantos(cuantos + 15)}>Ver más ({xs.length - cuantos})</button>}</section>
        </div>
      </div>
    </>
  );
}

function Vale({ juegos }: { juegos: Juego[] }) {
  const { formato } = useBoleto(), lista = useCombinada();
  const filas = lista.flatMap((s) => { const j = juegos.find((x) => x.id === s.id), o = j && opcion(j, s.cod); return j && o ? [{ j, o, tarde: new Date(j.fecha).getTime() < Date.now() }] : []; });
  const perdidas = lista.length - filas.length, p = juntos(filas), real = filas.every((x) => x.o.cuota) ? filas.reduce((s, x) => s * x.o.cuota!, 1) : undefined;
  return (
    <aside className="vale" aria-label="Tu combinada">
      <div className="boleto-cab"><h2>Tu combinada</h2>{lista.length > 0 && <button type="button" className="secundario" onClick={() => poner([])}>Vaciar</button>}</div>
      {perdidas > 0 && <p className="aviso">{perdidas === 1 ? "Un partido guardado ya no está disponible" : `${perdidas} partidos guardados ya no están disponibles`}. <button type="button" className="sutil" onClick={() => guardar(filas)}>Quitar</button></p>}
      {filas.length === 0 && <p className="nota">Está vacía. Añade picks con el botón + o elige una combinada de un toque.</p>}
      <ul>{filas.map(({ j, o, tarde }) => <li key={j.id}>
        <div><span>{partidoDe(j)}</span><select aria-label={`Apuesta de ${partidoDe(j)}`} value={o.cod} onChange={(e) => poner(lista.map((s) => (s.id === j.id ? { ...s, cod: e.target.value } : s)))}>
          {opcionesDe(j).map((x) => <option key={x.cod} value={x.cod}>{texto(x.cod, j.l, j.v)} ({pct(x.p)})</option>)}</select>
          <small>{tarde ? "Ya ha empezado" : `${mismoDia(j.fecha) ? "Hoy" : dia(j.fecha)}, ${hora(j.fecha)}`}{o.cuota && `. Mercado ${verCuota(o.cuota, formato)}`}</small></div>
        <button type="button" className="cerrar" aria-label={`Quitar ${partidoDe(j)}`} onClick={() => quitar(j.id)}><Icono de="cerrar" /></button></li>)}</ul>
      {filas.length > 0 && <>
        <dl><div><dt>Acertar {filas.length === 1 ? "este" : `los ${filas.length}`}</dt><dd>{pct(p, 1)}</dd></div>
          <div><dt>Cuota mínima</dt><dd>{verCuota(justa(p), formato)}</dd></div>
          {real && <div><dt>Mercado, multiplicando</dt><dd>{verCuota(real, formato)}</dd></div>}</dl>
        <Kelly key={filas.map((x) => x.j.id + x.o.cod).join()} p={p} cuotaInicial={real} nombre="Cuánto apostar a la combinada" />
        {filas.length > 1 && <p className="nota">Cada partido que añades multiplica también el margen de la casa: casi siempre sale peor que apostar por separado.</p>}
        <Compartir titulo="Mi combinada" ruta="/combinada" cuerpo={`${filas.map((x) => `${partidoDe(x.j)}: ${texto(x.o.cod, x.j.l, x.j.v)} (${pct(x.o.p)})`).join("\n")}\nTodos juntos: ${pct(p, 1)}. Cuota mínima ${verCuota(justa(p), "decimal")}.`} /></>}
    </aside>
  );
}
