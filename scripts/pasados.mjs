// Rellena public/data/pasados-*.json: lo que la web habría dicho de cada partido del último año y lo que pasó.
//   node scripts/pasados.mjs nba|hockey|nfl|college [ruta/all_teams.csv]
// Se ejecuta a mano, y solo si cambian las fórmulas de src/calculo.ts: el día a día lo mantiene actualizar-datos.mjs.
// Resultados y cuotas de cierre: ESPN. Cada partido se calcula solo con lo que se sabía el día anterior.
import { createReadStream } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { createInterface } from "node:readline";
import { Readable } from "node:stream";
import { college, deAmericana, hockey, nba, sinMargen } from "../src/calculo.ts";
import { ALIAS, FBS, MIN_PARTIDOS, UN_ANO, URL_FPI, decimal, diaEste, pronosticoFpi, temporadaCollege } from "./comun.mjs";

const [deporte, rutaMoneyPuck] = process.argv.slice(2);
const LIGA = { nba: "basketball/nba", hockey: "hockey/nhl", nfl: "football/nfl", college: "football/college-football" }[deporte];
if (!LIGA) throw new Error("Indica nba, hockey, nfl o college");
const hoy = new Date(), desde = new Date(hoy - UN_ANO);
const pedir = async (url, tipo = "json") => {
  for (let i = 0; ; i++) {
    const r = await fetch(url, { signal: AbortSignal.timeout(40000) }).catch((e) => ({ ok: false, status: e.name }));
    if (r.ok) return r[tipo]();
    if (r.status === 404 || i === 3) throw new Error(`${r.status} en ${url}`);
    await new Promise((s) => setTimeout(s, 1500 * (i + 1)));
  }
};
const csv = (t) => { const [c, ...f] = t.trim().split(/\r?\n/).map((l) => l.split(",")); return f.map((x) => Object.fromEntries(c.map((k, i) => [k, x[i]]))); };

/** Cuotas de cierre de ESPN, [local, visitante], en americana. */
async function cierre(id) {
  const { items = [] } = await pedir(`https://sports.core.api.espn.com/v2/sports/${LIGA.replace("/", "/leagues/")}/events/${id}/competitions/${id}/odds`).catch(() => ({}));
  const o = items.find((i) => !/live/i.test(i.provider?.name ?? "") && i.homeTeamOdds?.moneyLine);
  return ["homeTeamOdds", "awayTeamOdds"].map((k) => +(o?.[k]?.close?.moneyLine?.american ?? o?.[k]?.moneyLine));
}
const cadaUno = (cola, f, a = 6) => Promise.all(Array.from({ length: a }, async () => { for (let x; (x = cola.pop()); ) await f(x); }));

async function resultados() {
  const meses = [], fbs = {};
  // En fútbol universitario ESPN no filtra por mes, sino por semana: 16 de liga y la 1 de las finales (tipo 3).
  if (deporte === "college") for (let t = temporadaCollege(desde); t <= temporadaCollege(hoy); t++) {
    fbs[t] = new Set((await pedir(URL_FPI(t))).teams.map((x) => x.team.id));
    for (let s = 1; s <= 16; s++) meses.push(`${t}&seasontype=2&week=${s}${FBS}`);
    meses.push(`${t}&seasontype=3&week=1${FBS}`);
  }
  else for (let d = new Date(Date.UTC(desde.getUTCFullYear(), desde.getUTCMonth(), 1)); d <= hoy; d.setUTCMonth(d.getUTCMonth() + 1)) meses.push(d.toISOString().slice(0, 7).replace("-", ""));
  const paginas = [];
  while (meses.length) paginas.push(...await Promise.all(meses.splice(0, 4).map((m) => pedir(`https://site.api.espn.com/apis/site/v2/sports/${LIGA}/scoreboard?dates=${m}${deporte === "college" ? "" : "&limit=500"}`))));
  const m = new Map();
  for (const e of paginas.flatMap((p) => p.events)) {
    if (!e.status.type.completed || new Date(e.date) < desde) continue;
    const [h, a] = ["home", "away"].map((l) => e.competitions[0].competitors.find((x) => x.homeAway === l));
    if (deporte === "college" && ![h, a].every((x) => fbs[e.season.year].has(x.team.id))) continue;
    const cod = (x) => ALIAS[deporte][x.team.abbreviation] ?? x.team.abbreviation;
    m.set(e.id, { id: e.id, f: new Date(e.date).toISOString(), dia: diaEste(e.date), l: cod(h), v: cod(a), nl: h.team.displayName, nv: a.team.displayName, g: [+h.score, +a.score], neutral: !!e.competitions[0].neutralSite });
  }
  return m;
}
/** Recorre los partidos por días: primero predice toda la jornada, después suma sus resultados. */
function recorrer(juegos, predecir, sumar) {
  const s = [];
  for (const [, ps] of [...Map.groupBy(juegos, (g) => g.dia)].sort(([a], [b]) => (a < b ? -1 : 1))) {
    for (const g of ps) { const p = predecir(g); if (p != null) s.push({ ...g, p }); }
    ps.forEach(sumar);
  }
  return s;
}
const temporada = (d) => (d.getMonth() < 9 ? d.getFullYear() - 1 : d.getFullYear());
const temporadas = () => Array.from({ length: temporada(hoy) - temporada(desde) + 1 }, (_, i) => temporada(desde) + i);

async function predNba(neutral) {
  const s = [];
  for (const t of temporadas()) {
    const { results } = await pedir(`https://api.pbpstats.com/get-games/nba?Season=${t}-${String(t + 1).slice(2)}&SeasonType=Regular%20Season`);
    const T = {}, de = (k) => (T[k] ??= { pj: 0, pf: 0, pc: 0, of: 0, de: 0 });
    const eq = (k) => { const e = de(k); return { equipo: k, pj: e.pj, neto: (100 * e.pf) / e.of - (100 * e.pc) / e.de, ritmo: (e.of + e.de) / 2 / e.pj }; };
    s.push(...recorrer(results.map((g) => ({ dia: g.Date, l: g.HomeTeamAbbreviation, v: g.AwayTeamAbbreviation, x: g, marcador: [g.HomePoints, g.AwayPoints] })),
      (g) => (de(g.l).pj < MIN_PARTIDOS || de(g.v).pj < MIN_PARTIDOS ? null : nba(eq(g.l), eq(g.v), neutral(g)).p),
      ({ l, v, x }) => { const h = de(l), a = de(v);
        h.pj++; h.pf += x.HomePoints; h.pc += x.AwayPoints; h.of += x.HomePossessions; h.de += x.AwayPossessions;
        a.pj++; a.pf += x.AwayPoints; a.pc += x.HomePoints; a.of += x.AwayPossessions; a.de += x.HomePossessions; }));
  }
  return s;
}
async function predHockey(neutral) {
  const lineas = createInterface({ input: rutaMoneyPuck ? createReadStream(rutaMoneyPuck)
    : Readable.fromWeb((await fetch("https://moneypuck.com/moneypuck/playerData/careers/gameByGame/all_teams.csv")).body) });
  const filas = [], ts = new Set(temporadas().map(String)), viejo = { "L.A": "LAK", "N.J": "NJD", "S.J": "SJS", "T.B": "TBL" };
  let c;
  for await (const linea of lineas) {
    const f = linea.split(",");
    if (!c) { c = Object.fromEntries(f.map((k, i) => [k, i])); continue; }
    if (f[c.situation] !== "all" || !ts.has(f[c.season]) || f[c.home_or_away] !== "HOME" || f[c.playoffGame] !== "0") continue;
    const d = f[c.gameDate], cod = (k) => viejo[f[c[k]]] ?? f[c[k]];
    filas.push({ t: f[c.season], dia: `${d.slice(0, 4)}-${d.slice(4, 6)}-${d.slice(6)}`, l: cod("playerTeam"), v: cod("opposingTeam"), xl: +f[c.xGoalsFor], xv: +f[c.xGoalsAgainst] });
  }
  return [...Map.groupBy(filas, (g) => g.t).values()].flatMap((juegos) => {
    const T = {}, de = (k) => (T[k] ??= { pj: 0, xf: 0, xc: 0 });
    const eq = (k) => { const e = de(k); return { equipo: k, pj: e.pj, xgf: e.xf / e.pj, xgc: e.xc / e.pj }; };
    const media = () => { const v = Object.values(T); return v.reduce((s, e) => s + e.xf / e.pj, 0) / v.length; };
    return recorrer(juegos, (g) => (de(g.l).pj < MIN_PARTIDOS || de(g.v).pj < MIN_PARTIDOS ? null : hockey(eq(g.l), eq(g.v), media(), neutral(g)).p),
      (g) => { const h = de(g.l), a = de(g.v); h.pj++; h.xf += g.xl; h.xc += g.xv; a.pj++; a.xf += g.xv; a.xc += g.xl; });
  });
}

const reales = await resultados();
const clave = (g) => `${g.dia}/${g.l}/${g.v}`, porClave = new Map([...reales.values()].map((r) => [clave(r), r]));
const salida = [];
let sinPareja = 0, distintos = 0;
if (deporte === "nfl") {
  const [pasado, cal] = (await Promise.all(["https://raw.githubusercontent.com/greerreNFL/nfelo/main/output_data/nfelo_games.csv", "https://github.com/nflverse/nflverse-data/releases/download/schedules/games.csv"].map((u) => pedir(u, "text")))).map(csv);
  const norma = (id) => id.replace("_LAR", "_LA").replace("_OAK", "_LV"), p = new Map(pasado.map((x) => [norma(x.game_id), +x.nfelo_home_probability_open]));
  for (const g of cal) {
    const r = reales.get(g.espn);
    if (!r) continue;
    const ph = p.get(norma(g.game_id));
    if (!ph) { sinPareja++; console.log("  sin pronóstico:", g.game_id); continue; }
    if (+g.home_score !== r.g[0] || +g.away_score !== r.g[1]) distintos++;
    salida.push({ ...r, p: ph, c: decimal(+(ph >= 0.5 ? g.home_moneyline : g.away_moneyline)) });
  }
} else if (deporte === "college") {
  await cadaUno([...reales.values()], async (r) => {
    const [f, cuotas] = await Promise.all([pronosticoFpi(r.id, pedir).catch(() => null), cierre(r.id)]);
    // Si ESPN rehízo el pronóstico después de empezar, no vale como pronóstico.
    if (!f || f.hecho > new Date(r.f)) { sinPareja++; return; }
    const hay = cuotas.every((x) => Math.abs(x) >= 100), p = college(f.p, hay ? sinMargen(cuotas.map(deAmericana))[0] : null);
    salida.push({ ...r, p, c: decimal(cuotas[p >= 0.5 ? 0 : 1]) });
  }, 12);
} else {
  const neutral = (g) => !!porClave.get(clave(g))?.neutral;
  for (const g of await (deporte === "nba" ? predNba : predHockey)(neutral)) {
    if (g.dia < diaEste(desde)) continue;
    const r = porClave.get(clave(g));
    if (!r) { sinPareja++; console.log("  sin pareja:", clave(g)); continue; }
    if (g.marcador && (g.marcador[0] !== r.g[0] || g.marcador[1] !== r.g[1])) distintos++;
    salida.push({ ...r, p: g.p });
  }
  // Cuota de cierre del favorito, solo de los que habrían sido pick.
  const cola = salida.filter((x) => Math.max(x.p, 1 - x.p) >= 0.65);
  await cadaUno(cola, async (x) => { x.c = decimal((await cierre(x.id))[x.p >= 0.5 ? 0 : 1]); });
}
salida.sort((a, b) => (a.f < b.f ? -1 : 1));
const nombres = Object.fromEntries(salida.flatMap((x) => [[x.l, x.nl], [x.v, x.nv]]));
// Lo que la web apuntó antes de empezar (d: 1) no se recalcula nunca.
const ruta = new URL(`../public/data/pasados-${deporte}.json`, import.meta.url);
const apuntados = (await readFile(ruta, "utf8").then(JSON.parse).catch(() => ({ partidos: [] }))).partidos.filter((x) => x.d);
const yaEsta = new Set(apuntados.map((x) => x.id));
const partidos = [...salida.filter((x) => !yaEsta.has(x.id)).map(({ id, f, l, v, p, g, c }) => ({ id, f, l, v, p: +p.toFixed(4), g, ...(c && { c }) })), ...apuntados].sort((a, b) => (a.f < b.f ? -1 : 1));
await writeFile(ruta, JSON.stringify({ actualizado: hoy.toISOString(), nombres, partidos }));

console.log(`${deporte}: ${salida.length} partidos comparados con ESPN, ${sinPareja} sin pareja, ${distintos} con marcador distinto`);
for (const [a, b] of [[0.65, 0.7], [0.7, 0.75], [0.75, 0.8], [0.8, 1.01]]) {
  const t = salida.map((x) => ({ p: Math.max(x.p, 1 - x.p), ok: (x.p >= 0.5 ? 1 : -1) * (x.g[0] - x.g[1]) > 0, c: x.c })).filter((x) => x.p >= a && x.p < b), k = t.filter((x) => x.c);
  console.log(`  ${a}+ n ${t.length} previsto ${(100 * t.reduce((s, x) => s + x.p, 0) / t.length).toFixed(1)} real ${(100 * t.filter((x) => x.ok).length / t.length).toFixed(1)} | con cuota ${k.length} saldo por 100: ${(100 * k.reduce((s, x) => s + (x.ok ? x.c - 1 : -1), 0) / k.length).toFixed(1)}`);
}
