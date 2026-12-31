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

/** La misma mezcla cuando se mueven las cuotas: despeja el FPI del pronóstico anterior y pone el mercado de ahora. */
export function collegeDeNuevo(p: number, antes: number | undefined, ahora: number) {
  const z = (x: number) => Math.log(x / (1 - x)), fpi = antes ? (z(p) - 0.85 * z(antes)) / 0.15 : z(p) / 0.92;
  return 1 / (1 + Math.exp(-(0.85 * z(ahora) + 0.15 * fpi)));
}

export const elo = (a: number, b: number) => 1 / (1 + 10 ** ((b - a) / 400));

/* ---------- Mercados de un partido ---------- */
export type Familia = "ganador" | "doble" | "goles" | "handicap" | "sets";
/** cod: 1, X, 2, 1X, X2, 12, +2.5, -2.5, AM (ambos marcan), NM, H1+5.5 (local con 5,5 de ventaja), S2 (el visitante gana algún set). */
/** cuota es la real; aprox, la estimada con las demás cuotas del partido cuando esa apuesta no está publicada. */
export interface Opcion { cod: string; familia: Familia; p: number; cuota?: number; aprox?: number }

const RHO = -0.05; // corrección de Dixon y Coles: los 0-0 y 1-1 salen algo más de lo que dice Poisson
/** Tabla de marcadores a partir de los goles esperados de cada equipo: m[i][j] es la probabilidad de i-j. */
export function marcadores(gl: number, gv: number): number[][] {
  const a = poisson(gl, 10), b = poisson(gv, 10);
  const m = a.map((x, i) => b.map((y, j) => x * y * (i > 1 || j > 1 ? 1 : i ? (j ? 1 - RHO : 1 + RHO * gv) : j ? 1 + RHO * gl : 1 - gl * gv * RHO)));
  const total = m.flat().reduce((s, x) => s + x, 0);
  return m.map((f) => f.map((x) => x / total));
}
const sumar = (m: number[][], si: (i: number, j: number) => boolean) => m.reduce((s, f, i) => s + f.reduce((t, x, j) => t + (si(i, j) ? x : 0), 0), 0);
export const p1x2 = (gl: number, gv: number): number[] => { const m = marcadores(gl, gv), a = sumar(m, (i, j) => i > j), x = sumar(m, (i, j) => i === j); return [a, x, 1 - a - x]; };

/** Goles esperados que hay detrás de unas cuotas ya sin margen: p = [1, X, 2] y la probabilidad de pasar de `linea` goles. */
export function golesDeCuotas(p: number[], linea = 2.5, mas = 0.52): [number, number] {
  let a = 0.3, b = 8;
  for (let i = 0; i < 30; i++) { const t = (a + b) / 2; if (1 - poisson(t, Math.floor(linea)).reduce((s, x) => s + x, 0) < mas) a = t; else b = t; }
  const total = (a + b) / 2;
  let c = 0.02, d = 0.98;
  for (let i = 0; i < 30; i++) { const r = (c + d) / 2, q = p1x2(total * r, total * (1 - r)); if (q[0] - q[2] < p[0] - p[2]) c = r; else d = r; }
  return [(total * (c + d)) / 2, total * (1 - (c + d) / 2)];
}

export function opcionesFutbol(gl: number, gv: number): Opcion[] {
  const m = marcadores(gl, gv), s = (f: Familia, cod: string, si: (i: number, j: number) => boolean): Opcion => ({ cod, familia: f, p: sumar(m, si) });
  return [
    s("ganador", "1", (i, j) => i > j), s("ganador", "X", (i, j) => i === j), s("ganador", "2", (i, j) => i < j),
    s("doble", "1X", (i, j) => i >= j), s("doble", "X2", (i, j) => i <= j), s("doble", "12", (i, j) => i !== j),
    ...[1.5, 2.5, 3.5].flatMap((l) => [s("goles", `+${l}`, (i, j) => i + j > l), s("goles", `-${l}`, (i, j) => i + j < l)]),
    s("goles", "AM", (i, j) => i > 0 && j > 0), s("goles", "NM", (i, j) => !i || !j),
  ];
}

/** Dispersión del marcador y ventaja que se ofrece. Comprobado con los 12 meses anteriores a diciembre de 2026. */
const MARGEN = { nba: [14.5, 5.5], nfl: [13, 6.5], college: [15, 7.5], hockey: [2.6, 1.5] } as const;
function inversa(p: number) { let a = -6, b = 6; for (let i = 0; i < 50; i++) { const z = (a + b) / 2; if (normal(z) < p) a = z; else b = z; } return (a + b) / 2; }
export function opcionesDos(deporte: keyof typeof MARGEN, p: number): Opcion[] {
  const [sigma, h] = MARGEN[deporte], z = inversa(p);
  return [
    { cod: "1", familia: "ganador", p }, { cod: "2", familia: "ganador", p: 1 - p },
    { cod: `H1+${h}`, familia: "handicap", p: normal(z + h / sigma) }, { cod: `H2+${h}`, familia: "handicap", p: normal(-z + h / sigma) },
    { cod: `H1-${h}`, familia: "handicap", p: normal(z - h / sigma) }, { cod: `H2-${h}`, familia: "handicap", p: normal(-z - h / sigma) },
  ];
}

/** Tenis: de la probabilidad de ganar el partido a la de ganar algún set. */
export function opcionesTenis(p: number, sets: number): Opcion[] {
  const gana = (s: number) => (sets === 5 ? s ** 3 * (10 - 15 * s + 6 * s * s) : s * s * (3 - 2 * s));
  let a = 0, b = 1;
  for (let i = 0; i < 40; i++) { const s = (a + b) / 2; if (gana(s) < p) a = s; else b = s; }
  const s = (a + b) / 2, n = sets === 5 ? 3 : 2;
  // Los sets no son independientes: quien gana el primero suele ganar el segundo. Ajustado con los partidos de 2026.
  const algun = (q: number) => 1 - q ** n * (1 + 0.6 * (1 - q));
  return [{ cod: "1", familia: "ganador", p }, { cod: "2", familia: "ganador", p: 1 - p }, { cod: "S1", familia: "sets", p: algun(1 - s) }, { cod: "S2", familia: "sets", p: algun(s) }];
}

/** ¿Entró la apuesta? g es el marcador final [local, visitante]; en tenis, los sets. */
export function acierta(cod: string, [a, b]: [number, number]): boolean {
  if (cod[0] === "H") return cod[1] === "1" ? a + Number(cod.slice(2)) > b : b + Number(cod.slice(2)) > a;
  if (cod[0] === "S") return (cod === "S1" ? a : b) > 0;
  if (cod[0] === "+") return a + b > Number(cod.slice(1));
  if (cod[0] === "-") return a + b < Number(cod.slice(1));
  if (cod === "AM" || cod === "NM") return (a > 0 && b > 0) === (cod === "AM");
  return cod.includes(a > b ? "1" : a < b ? "2" : "X");
}

/** A partir de esta probabilidad se publica como pick, y a partir de SEGURO se marca entre los más seguros. */
export const MINIMO = 0.65;
export const SEGURO = 0.75;
/** Por encima del 85 % la cuota no llega a 1,18: acierta casi siempre, pero no merece la pena como pick. */
const TOPE_FUTBOL = 0.85, PICK_FUTBOL = new Set(["1", "2", "1X", "X2", "+1.5", "+2.5", "-2.5", "-3.5"]);
/** Pick de cada partido. En fútbol, lo más probable de los mercados comprobados; en los demás, el favorito. */
export function elegir(ops: Opcion[], futbol: boolean): Opcion {
  const c = futbol ? ops.filter((o) => PICK_FUTBOL.has(o.cod) && o.p <= TOPE_FUTBOL) : ops.filter((o) => o.familia === "ganador");
  return c.reduce((m, o) => (o.p > m.p ? o : m));
}

/* ---------- Cuotas de ESPN ---------- */
interface Precio { odds?: string | number; line?: string | number }
interface Lado { open?: Precio; close?: Precio; live?: Precio }
export interface OddsEspn {
  provider?: { name?: string; displayName?: string }; drawOdds?: { moneyLine?: number };
  moneyline?: { home?: Lado; draw?: Lado; away?: Lado }; total?: { over?: Lado; under?: Lado }; pointSpread?: { home?: Lado; away?: Lado };
}
/** De la cuota americana de ESPN («+120», «EVEN», «OFF») a decimal. */
export const decimalDe = (a?: string | number): number | undefined => { const v = a === "EVEN" ? 100 : Number(a); return Math.abs(v) >= 100 ? Number(deAmericana(v).toFixed(3)) : undefined; };

/** Cuotas decimales por código de apuesta, y los goles esperados que hay detrás ya sin margen. */
export function mercadoFutbol({ c1, cx, c2, linea, mas, menos, ventaja, h1, h2 }: { c1?: number; cx?: number; c2?: number; linea: number; mas?: number; menos?: number; ventaja: number; h1?: number; h2?: number }) {
  if (!c1 || !cx || !c2) return null;
  const suma = 1 / c1 + 1 / cx + 1 / c2;
  if (suma < 1 || suma > 1.25) return null; // cuotas a medio publicar
  const q: Record<string, number> = { 1: c1, X: cx, 2: c2 }, goles = mas && menos && linea % 1 === 0.5;
  if (goles) { q[`+${linea}`] = mas; q[`-${linea}`] = menos; }
  // Medio gol de ventaja es lo mismo que «gana o empata».
  if (ventaja === 0.5 && h1) q["1X"] = h1;
  if (ventaja === -0.5 && h2) q.X2 = h2;
  const p = sinMargen([c1, cx, c2]);
  return { q, g: goles ? golesDeCuotas(p, linea, sinMargen([mas, menos])[0]) : golesDeCuotas(p) };
}
/** Lee las cuotas de ESPN: las de ahora (close) o las de apertura (open). */
export function cuotasDe(o: OddsEspn, futbol: boolean, cual: "close" | "open" = "close"): { q: Record<string, number>; g?: [number, number]; casa?: string } | null {
  const x = (l?: Lado) => (cual === "open" ? l?.open : { odds: l?.close?.odds ?? l?.open?.odds, line: l?.close?.line ?? l?.open?.line });
  const v = (l?: Lado) => decimalDe(x(l)?.odds), linea = (l?: Lado) => Number(String(x(l)?.line ?? "").replace(/^[ou]/, "")), casa = o.provider?.displayName ?? o.provider?.name;
  const c1 = v(o.moneyline?.home), c2 = v(o.moneyline?.away);
  if (!futbol) return c1 && c2 ? { q: { 1: c1, 2: c2 }, casa } : null;
  const m = mercadoFutbol({ c1, cx: v(o.moneyline?.draw) ?? (cual === "close" ? decimalDe(o.drawOdds?.moneyLine) : undefined), c2, linea: linea(o.total?.over), mas: v(o.total?.over), menos: v(o.total?.under), ventaja: linea(o.pointSpread?.home), h1: v(o.pointSpread?.home), h2: v(o.pointSpread?.away) });
  return m && { ...m, casa };
}
/** Lo que pagaría una apuesta de fútbol sin cuota publicada, con el mismo margen que la casa cobra en el 1X2 de ese partido. */
export const aproximada = (p: number, q: Record<string, number>) => Math.max(1.01, 1 / (p * (1 / q["1"] + 1 / q.X + 1 / q["2"])));
