import type { Pasados } from "./tipos";

export const UN_ANO = 365 * 864e5;
/** A partir de esta probabilidad un favorito se publica como pick. */
export const MINIMO = 0.65;

/** Partidos terminados de los últimos 12 meses, vistos desde el favorito y del más nuevo al más viejo. */
export function terminados(datos: Pasados) {
  return datos.partidos.flatMap((x) => {
    if (!x.g || Date.now() - new Date(x.f).getTime() > UN_ANO) return [];
    const casa = x.p >= 0.5, dif = casa ? x.g[0] - x.g[1] : x.g[1] - x.g[0];
    return [{ ...x, g: x.g, pf: casa ? x.p : 1 - x.p, fav: casa ? x.l : x.v, ok: dif > 0, saldo: x.c ? (dif > 0 ? x.c - 1 : dif < 0 ? -1 : 0) : null }];
  }).reverse();
}
export type Terminado = ReturnType<typeof terminados>[number];
/** Del más antiguo al más nuevo. */
export const porFecha = (a: Terminado, b: Terminado) => a.f.localeCompare(b.f);
export const picksDe = (xs: Terminado[]) => xs.filter((x) => x.pf >= MINIMO);

/** Previsto contra real de un grupo; saldo es la media por cada 100 apostados, solo donde hubo cuota. */
export function resumir(nombre: string, xs: Terminado[]) {
  const con = xs.filter((x) => x.saldo != null), aciertos = xs.filter((x) => x.ok).length;
  return {
    nombre, n: xs.length, aciertos, previsto: xs.reduce((s, x) => s + x.pf, 0) / xs.length, real: aciertos / xs.length,
    conCuota: con.length, saldo: con.length ? (100 * con.reduce((s, x) => s + x.saldo!, 0)) / con.length : null,
  };
}
export type Resumen = ReturnType<typeof resumir>;
