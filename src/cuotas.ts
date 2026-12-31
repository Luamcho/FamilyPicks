import { useEffect, useMemo, useSyncExternalStore } from "react";
import { aproximada, collegeDeNuevo, cuotasDe, opcionesFutbol, p1x2, sinMargen, type OddsEspn } from "./calculo";
import { useDatos } from "./comunes";
import { API, RUTA, este, type Ficha } from "./directo";
import { firme, pickDe } from "./juegos";
import type { DeportePick, Juego, Pronosticos } from "./tipos";

/** Cuotas de un partido tal como están ahora en ESPN, y a cuánto abrieron. */
interface Viva { firma: string; q: Record<string, number>; g?: [number, number]; casa?: string; abre: Record<string, number> }
interface Evento { id: string; status: { type: { state: string } }; competitions: { odds?: (OddsEspn | null)[] }[] }
const vivas = new Map<string, Viva>(), hechos = new Map<string, { de: Juego; viva: Viva; j: Juego }>(), pedidas = new Map<string, number>();
let foto: { n: number; hora: number | null } = { n: 0, hora: null };
const oyentes = new Set<() => void>(), suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };

/** Cada cuánto se miran: los partidos de las próximas 36 horas, cada 2 minutos; los demás, cada 10. */
const CADA = 120e3, LEJOS = 600e3, CERCA = 36 * 3600e3;

const aperturas = (o: OddsEspn, futbol: boolean) => {
  const a = cuotasDe(o, futbol, "open");
  return !a ? {} : a.g ? Object.fromEntries(opcionesFutbol(...a.g).map((x) => [x.cod, a.q[x.cod] ?? aproximada(x.p, a.q)])) : a.q;
};
/** Un partido que no estaba en los pronósticos, montado con sus cuotas de antes de empezar. Sin cuotas no hay nada que decir: null. */
export function juegoDeCuotas(id: string, dep: DeportePick, espn: string, f: Ficha | null): Juego | null {
  const futbol = dep === "futbol", m = f?.partido && f.odds && cuotasDe(f.odds, futbol);
  if (!m) return null;
  const { l, v, esc, fecha, liga, nota } = f!.partido!, p = m.g ? p1x2(...m.g) : sinMargen([m.q["1"], m.q["2"]]);
  return { id, espn, dep, liga, fecha, l, v, esc: esc.map((x) => x ?? null), detalle: nota, p, g: m.g, q: m.q, casa: m.casa, abre: aperturas(f!.odds!, futbol), dicen: { mercado: p } };
}

function leer(dep: DeportePick, e: Evento): Viva | null {
  const o = e.competitions[0].odds?.find((x) => x?.moneyline), futbol = dep === "futbol";
  const m = o && e.status.type.state === "pre" ? cuotasDe(o, futbol) : null;
  if (!m) return null;
  const abre = aperturas(o!, futbol);
  return { ...m, abre, firma: JSON.stringify([m.q, abre]) };
}

/** El partido con las cuotas de ahora. Donde la probabilidad sale del mercado también se recalcula: si no, un cambio de cuota parecería una ventaja. */
function fundir(j: Juego): Juego {
  const viva = vivas.get(j.id);
  if (!viva) return j;
  const ya = hechos.get(j.id);
  if (ya?.de === j && ya.viva === viva) return ya.j;
  const pick = pickDe(j), r: Juego = { ...j, q: viva.q, casa: viva.casa, abre: viva.abre, antes: j.q, fijo: firme(pick) ? pick.cod : undefined };
  if (viva.g) { r.g = viva.g; r.p = p1x2(...viva.g); r.dicen = { ...j.dicen, mercado: r.p }; }
  else {
    const mercado = sinMargen([viva.q["1"], viva.q["2"]]);
    if (j.dep === "college") { const p = collegeDeNuevo(j.p[0], j.dicen.mercado?.[0], mercado[0]); r.p = [p, 1 - p]; }
    r.dicen = { mercado, modelo: r.p };
  }
  hechos.set(j.id, { de: j, viva, j: r });
  return r;
}

async function refrescar(juegos: Juego[]) {
  const ahora = Date.now(), dias = new Map<string, number>();
  for (const j of juegos) {
    const t = new Date(j.fecha).getTime();
    if (t < ahora || j.dep === "tenis") continue; // ESPN no da cuotas de tenis
    const k = `${j.dep}|${este(t)}`;
    dias.set(k, Math.min(t, dias.get(k) ?? Infinity));
  }
  const tocan = [...dias].filter(([k, t]) => ahora - (pedidas.get(k) ?? 0) >= (t - ahora < CERCA ? CADA : LEJOS)).map(([k]) => k);
  if (!tocan.length) return;
  let cambios = false;
  const res = await Promise.allSettled(tocan.map(async (k) => {
    pedidas.set(k, ahora);
    const [dep, dia] = k.split("|") as [DeportePick, string];
    try {
      const r = await fetch(`${API}/${RUTA[dep][0]}/scoreboard?dates=${dia}&limit=500${dep === "college" ? "&groups=80" : ""}`);
      if (!r.ok) throw new Error();
      for (const e of ((await r.json()) as { events?: Evento[] }).events ?? []) {
        const id = `${dep}-${e.id}`, viva = leer(dep, e);
        if (viva && vivas.get(id)?.firma !== viva.firma) { vivas.set(id, viva); cambios = true; }
      }
    } catch (e) { pedidas.delete(k); throw e; }
  }));
  if (!res.some((x) => x.status === "fulfilled")) return;
  foto = { n: foto.n + Number(cambios), hora: Date.now() };
  oyentes.forEach((f) => f());
}

/** Los pronósticos con las cuotas al día mientras la página está a la vista. hora: última vez que se miraron. */
export function usePronosticos(): { datos: Pronosticos | null; error: boolean; hora: number | null } {
  const { datos: base, error } = useDatos<Pronosticos>("pronosticos"), { n, hora } = useSyncExternalStore(suscribir, () => foto);
  useEffect(() => {
    if (!base) return;
    const pedir = () => { if (!document.hidden) void refrescar(base.juegos); };
    pedir();
    const cada = setInterval(pedir, 15e3);
    document.addEventListener("visibilitychange", pedir);
    return () => { clearInterval(cada); document.removeEventListener("visibilitychange", pedir); };
  }, [base]);
  // n cambia cuando se mueve alguna cuota.
  const datos = useMemo(() => (base && n >= 0 ? { ...base, juegos: base.juegos.map(fundir) } : null), [base, n]);
  return { datos, error, hora };
}
