import type { EquipoNba, EquipoNhl } from "./tipos";

export type Formato = "decimal" | "americana";

export const justa = (p: number) => 1 / p;
export const valor = (p: number, cuota: number) => p * cuota - 1;
export const deAmericana = (a: number) => (a > 0 ? 1 + a / 100 : 1 + 100 / -a);

/** Quita el margen de la casa repartiéndolo en proporción a cada cuota. */
export function sinMargen(cuotas: number[]): number[] {
  const inv = cuotas.map((c) => 1 / c);
  const suma = inv.reduce((a, b) => a + b, 0);
  return inv.map((x) => x / suma);
}

/** Acepta 2.10, 2,10, +110 y -150. Devuelve la cuota decimal, o null si no es válida. */
export function leerCuota(texto: string): number | null {
  const t = texto.trim().replace(",", ".").replace("−", "-");
  if (!/^[+-]?\d+(\.\d+)?$/.test(t)) return null;
  const n = Number(t);
  if (/^[+-]/.test(t)) return Math.abs(n) >= 100 ? deAmericana(n) : null;
  if (n >= 100) return deAmericana(n);
  return n > 1 ? n : null;
}

export function verCuota(d: number, f: Formato): string {
  if (!Number.isFinite(d) || d <= 1) return "–";
  if (f === "decimal") return d.toLocaleString("es-ES", { minimumFractionDigits: 2, maximumFractionDigits: 2, useGrouping: false });
  return d >= 2 ? `+${Math.round((d - 1) * 100)}` : `-${Math.round(100 / (d - 1))}`;
}

const poisson = (l: number, max = 15) => {
  const r = [Math.exp(-l)];
  for (let k = 1; k <= max; k++) r.push((r[k - 1] * l) / k);
  return r;
};

/** NHL: goles esperados de cada equipo -> Poisson. El empate se decide a medias (prórroga o penaltis). */
export function hockey(local: EquipoNhl, visita: EquipoNhl, media: number, neutral = false) {
  const casa = neutral ? 0 : 0.04;
  const gl = ((local.xgf * visita.xgc) / media) * (1 + casa);
  const gv = ((visita.xgf * local.xgc) / media) * (1 - casa);
  const a = poisson(gl), b = poisson(gv);
  let gana = 0, empate = 0, total = 0;
  a.forEach((x, i) => b.forEach((y, j) => {
    total += x * y;
    if (i > j) gana += x * y;
    else if (i === j) empate += x * y;
  }));
  return { p: (gana + empate / 2) / total, gl, gv };
}

/** Función de distribución normal (Abramowitz y Stegun 26.2.17). */
export function normal(z: number): number {
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const cola = Math.exp((-z * z) / 2) * 0.3989422804 * t * (0.31938153 + t * (-0.356563782 + t * (1.781477937 + t * (-1.821255978 + t * 1.330274429))));
  return z >= 0 ? 1 - cola : cola;
}

/** NBA: diferencia de rendimiento por 100 posesiones -> margen -> probabilidad. */
export function nba(local: EquipoNba, visita: EquipoNba, neutral = false) {
  const suave = (e: EquipoNba) => (e.neto * e.pj) / (e.pj + 10); // con pocos partidos, acerca a la media
  const margen = ((suave(local) - suave(visita)) * (local.ritmo + visita.ritmo)) / 200 + (neutral ? 0 : 2.3);
  return { p: normal(margen / 13), margen };
}

/**
 * College: el pronóstico de ESPN (FPI) corregido con el mercado, que acierta más. Los pesos salen de las
 * temporadas 2022 a 2024 y se comprobaron con los 12 meses siguientes. Sin cuotas solo se acerca al 50 %, porque el FPI exagera.
 */
export function college(fpi: number, mercado?: number | null) {
  const z = (p: number) => { const q = Math.min(0.995, Math.max(0.005, p)); return Math.log(q / (1 - q)); };
  return 1 / (1 + Math.exp(-(mercado ? 0.85 * z(mercado) + 0.15 * z(fpi) : 0.92 * z(fpi))));
}

export const elo = (a: number, b: number) => 1 / (1 + 10 ** ((b - a) / 400));
