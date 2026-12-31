// Rehace desde cero el estado de los modelos (scripts/estado) y el historial de fútbol y tenis de los últimos 12 meses.
//   node scripts/modelos-inicio.mjs [carpeta de caché]
// Tarda unos 15 minutos la primera vez; con la caché, segundos. Se ejecuta a mano y solo si cambian los modelos:
// el día a día lo lleva pronosticos.mjs. Cada partido se predice solo con lo que se sabía antes de jugarse.
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { MINIMO, acierta, deAmericana, elegir, opcionesTenis } from "../src/calculo.ts";
import { UN_ANO } from "./comun.mjs";
import { LIGAS, aprenderFutbol, aprenderTenis, estadoVacio, guardarEstado, predecirFutbol, predecirTenis } from "./modelos.mjs";
import { ESTADO, HISTORIAL, abrirHistorial, fila, leer, mercadoFutbol, pronosticoFutbol, resumir, DATOS } from "./pronosticos.mjs";

const cache = process.argv[2] ?? "node_modules/.cache/familypicks", hoy = new Date(), desde = new Date(hoy - UN_ANO).toISOString(), DIA = 864e5;
const API = "https://site.api.espn.com/apis/site/v2/sports";
await mkdir(cache, { recursive: true });
const pedir = async (url) => {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(180000) }).catch((e) => ({ ok: false, status: e.name }));
    if (r.ok) return r.json();
    if (r.status === 404) return {};
    if (i === 4) throw new Error(`${r.status} en ${url}`);
    await new Promise((s) => setTimeout(s, 1500 * (i + 1)));
  }
};
const cadaUno = (cola, f, a) => Promise.all(Array.from({ length: a }, async () => { for (let x; (x = cola.pop()); ) await f(x); }));
const conCache = async (nombre, f) => { const r = `${cache}/${nombre}.json`; try { return JSON.parse(await readFile(r, "utf8")); } catch { const d = await f(); await writeFile(r, JSON.stringify(d)); return d; } };

const crudoFutbol = await conCache("futbol", async () => {
  const m = new Map();
  await cadaUno(Array.from({ length: 730 }, (_, i) => new Date(hoy - i * DIA).toISOString().slice(0, 10).replaceAll("-", "")), async (d) => {
    for (const e of (await pedir(`${API}/soccer/all/scoreboard?dates=${d}&limit=1000`)).events) {
      const c = e.competitions[0], [h, a] = ["home", "away"].map((l) => c.competitors.find((x) => x.homeAway === l));
      if (h && a && e.status.type.completed) m.set(e.id, [e.id, e.date, e.uid.match(/l:(\d+)/)[1], e.season.slug, h.team.id, a.team.id, h.team.displayName, a.team.displayName, +h.score, +a.score, e.status.type.name, c.neutralSite ? 1 : 0]);
    }
  }, 10);
  return [...m.values()].sort((x, y) => (x[1] < y[1] ? -1 : 1));
});
const partidos = crudoFutbol.filter((x) => LIGAS[x[2]] && x[10] === "STATUS_FULL_TIME" && x[8] < 15 && x[9] < 15)
  .map(([id, f, lg, , h, a, l, v, gh, ga, , n]) => ({ id, f: new Date(f).toISOString(), lg, h, a, l, v, g: [gh, ga], neutral: !!n }));
const cuotas = await conCache("cuotas", async () => {
  const o = {};
  await cadaUno(partidos.filter((m) => m.f >= desde).map((m) => m.id), async (id) => {
    const j = await pedir(`https://sports.core.api.espn.com/v2/sports/soccer/leagues/all/events/${id}/competitions/${id}/odds`), i = j.items?.find((x) => !/live/i.test(x.provider?.name ?? "") && x.homeTeamOdds?.moneyLine);
    if (i) o[id] = [i.homeTeamOdds.moneyLine, i.drawOdds?.moneyLine, i.awayTeamOdds.moneyLine, i.overUnder, i.overOdds, i.underOdds, i.spread, i.homeTeamOdds.spreadOdds, i.awayTeamOdds.spreadOdds];
  }, 24);
  return o;
});
const crudoTenis = await conCache("tenis", async () => {
  const m = new Map();
  for (const t of ["atp", "wta"]) for (let y = hoy.getFullYear() - 8; y <= hoy.getFullYear(); y++) for (const e of (await pedir(`${API}/tennis/${t}/scoreboard?dates=${y}&limit=1000`)).events ?? []) for (const g of e.groupings ?? []) {
    if (!/^(mens|womens)-singles$/.test(g.grouping.slug)) continue;
    for (const c of g.competitions) {
      const x = c.competitors.map((p) => [p.id, p.athlete?.displayName, p.winner ? 1 : 0, (p.linescores ?? []).map((s) => s.value)]);
      if (c.status.type.completed && x.length === 2 && x[0][2] !== x[1][2] && +x[0][0] > 0 && +x[1][0] > 0) m.set(c.id + g.grouping.slug, [c.id, c.date, g.grouping.slug[0], e.name, c.status.type.name, 0, x, c.round?.displayName, !!e.major]);
    }
  }
  return [...m.values()].sort((x, y) => (x[1] < y[1] ? -1 : 1));
});

const historial = abrirHistorial(), dec = (a) => (Math.abs(a) >= 100 ? +deAmericana(+a).toFixed(3) : undefined);
const cuenta = (t, k, p, ok) => { const x = (t[k] ??= [0, 0, 0]); x[0]++; x[1] += p; x[2] += ok ? 1 : 0; };
const ver = (t) => { for (const [k, [n, p, ok]] of Object.entries(t).sort((a, b) => b[1][0] - a[1][0])) console.log(`  ${k.padEnd(8)} n ${String(n).padEnd(6)} previsto ${((100 * p) / n).toFixed(1)} real ${((100 * ok) / n).toFixed(1)}`); };

const ef = estadoVacio(), tf = {};
let nq = 0, saldo = 0;
for (const m of partidos) {
  if (m.f >= desde) {
    const o = cuotas[m.id], merc = o && mercadoFutbol({ c1: dec(o[0]), cx: dec(o[1]), c2: dec(o[2]), linea: o[3], mas: dec(o[4]), menos: dec(o[5]), ventaja: o[6], h1: dec(o[7]), h2: dec(o[8]) });
    const r = pronosticoFutbol(predecirFutbol(ef, m), merc);
    if (r && r.pick.p >= MINIMO) {
      const q = merc?.q[r.pick.cod], ok = acierta(r.pick.cod, m.g), mes = await historial.mes("futbol", m.f);
      if (!mes.get(m.id)?.d) mes.set(m.id, fila(m, LIGAS[m.lg], r.pick, q)); // lo apuntado antes de jugarse no se recalcula
      cuenta(tf, r.pick.cod, r.pick.p, ok); cuenta(tf, merc ? "mercado" : "modelo", r.pick.p, ok); cuenta(tf, "TODOS", r.pick.p, ok);
      if (q) { nq++; saldo += ok ? q - 1 : -1; }
    }
  }
  aprenderFutbol(ef, m);
}
ef.hechos = partidos.filter((m) => hoy - new Date(m.f) < 8 * DIA).map((m) => m.id);
console.log(`fútbol: ${partidos.length} partidos; ${nq} picks con cuota real, saldo por 100: ${((100 * saldo) / nq).toFixed(1)}`); ver(tf);

const et = estadoVacio(), tt = {};
for (const [id, fecha, c, torneo, estado, , [A, B], , mayor] of crudoTenis) {
  if (estado !== "STATUS_FINAL") continue;
  const n = Math.max(A[3].length, B[3].length), sets = [0, 0];
  for (let i = 0; i < n; i++) { if (A[3][i] > B[3][i]) sets[0]++; else if (B[3][i] > A[3][i]) sets[1]++; }
  if (sets[0] > sets[1] !== !!A[2] || sets[0] === sets[1] || Math.max(...sets) < 2) continue; // retiradas y marcadores rotos
  const m = { id: `${c}-${id}`, f: new Date(fecha).toISOString(), c, h: A[0], a: B[0], l: A[1], v: B[1], g: sets };
  if (m.f >= desde) {
    const r = predecirTenis(et, m);
    if (r) {
      const ops = opcionesTenis(r.p, mayor && c === "m" ? 5 : 3), pick = elegir(ops, false);
      for (const o of ops) if (o.familia === "sets") cuenta(tt, `set ${Math.floor(o.p * 10) * 10}`, o.p, acierta(o.cod, sets));
      if (pick.p >= MINIMO) { (await historial.mes("tenis", m.f)).set(m.id, fila(m, torneo.replace(/ (presented|presentado) by .*| presentado por .*/i, ""), pick)); cuenta(tt, "PICKS", pick.p, acierta(pick.cod, sets)); }
    }
  }
  aprenderTenis(et, m);
}
console.log(`tenis: ${crudoTenis.length} partidos`); ver(tt);

await mkdir(ESTADO, { recursive: true });
await Promise.all([writeFile(new URL("futbol.json", ESTADO), guardarEstado(ef, hoy)), writeFile(new URL("tenis.json", ESTADO), guardarEstado(et, hoy)), historial.guardar(hoy)]);
await writeFile(new URL("resumen.json", DATOS), JSON.stringify(await resumir(hoy)));
