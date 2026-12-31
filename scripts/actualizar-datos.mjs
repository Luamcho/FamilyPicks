// Descarga los datos de cada fuente y los guarda en public/data/*.json.
//   npm run datos                 -> actualiza todo
//   ... --si-viejo                -> solo lo que tenga más de 6 horas (lo usan dev y build)
// Si una fuente falla se conserva el último archivo bueno.
import { readFile, writeFile, mkdir } from "node:fs/promises";
import { inflateRawSync } from "node:zlib";
import { college as probCollege, deAmericana, hockey as probHockey, nba as probNba, sinMargen } from "../src/calculo.ts"; // las mismas fórmulas que usa la web
import { NFL } from "../src/nombres.ts";
import { pronosticos } from "./pronosticos.mjs";
import { ALIAS, FBS, MIN_PARTIDOS, UN_ANO, URL_FPI, decimal, diaEste, pronosticoFpi, temporadaCollege } from "./comun.mjs";

const DIR = new URL("../public/data/", import.meta.url);
const SOLO_VIEJO = process.argv.includes("--si-viejo");
const SEIS_HORAS = 6 * 3600e3;
const hoy = new Date();

async function bajar(url, tipo = "text", ms = 30000) {
  const r = await fetch(url, { signal: AbortSignal.timeout(ms) });
  if (!r.ok) throw new Error(`${r.status} en ${new URL(url).host}`);
  return tipo === "json" ? r.json() : tipo === "buffer" ? Buffer.from(await r.arrayBuffer()) : r.text();
}

function csv(texto) {
  const filas = [];
  let fila = [], campo = "", comillas = false;
  const t = texto.replace(/^\uFEFF/, "");
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') { campo += '"'; i++; }
      else if (c === '"') comillas = false;
      else campo += c;
    } else if (c === '"') comillas = true;
    else if (c === ",") { fila.push(campo); campo = ""; }
    else if (c === "\n") { fila.push(campo.replace(/\r$/, "")); filas.push(fila); fila = []; campo = ""; }
    else campo += c;
  }
  if (campo || fila.length) { fila.push(campo); filas.push(fila); }
  const [cab, ...resto] = filas;
  return resto.filter((f) => f.length === cab.length).map((f) => Object.fromEntries(cab.map((k, i) => [k, f[i]])));
}

const n = (v, d = 2) => (v === "" || v == null || !Number.isFinite(+v) ? null : +(+v).toFixed(d));
const exigir = (ok, msg) => { if (!ok) throw new Error(msg); };
const entidades = { amp: "&", quot: '"', apos: "'", "#39": "'", nbsp: " " };
const limpio = (s) => s.replace(/<[^>]+>/g, "").replace(/&(#?\w+);/g, (m, e) => entidades[e] ?? m).trim();

/* ---------- Fútbol: Club Elo + FootyStats ---------- */
const PAISES = { ESP: "España", ENG: "Inglaterra", GER: "Alemania", FRA: "Francia", ITA: "Italia", BRA: "Brasil", ARG: "Argentina", ECU: "Ecuador", CHI: "Chile", PAR: "Paraguay", COL: "Colombia", POR: "Portugal", BEL: "Bélgica", TUR: "Turquía", RUS: "Rusia", NED: "Países Bajos", NOR: "Noruega", CZE: "Chequia", KSA: "Arabia Saudí", GRE: "Grecia", MEX: "México", DEN: "Dinamarca", JPN: "Japón", USA: "Estados Unidos", URU: "Uruguay", BOL: "Bolivia", SRB: "Serbia", HUN: "Hungría", SCO: "Escocia", CRO: "Croacia", UKR: "Ucrania", POL: "Polonia", SUI: "Suiza", AUT: "Austria", SWE: "Suecia", PER: "Perú", KOR: "Corea del Sur", CYP: "Chipre", ISR: "Israel", ROM: "Rumanía", MAR: "Marruecos", EGY: "Egipto" };
async function clubElo() {
  const [html, htmlRes] = (await Promise.all([bajar("https://clubelo.com/Fixtures"), bajar("https://clubelo.com/Results")]))
    .map((h) => h.replace(/<(style|script|svg)[\s\S]*?<\/\1>/g, ""));
  const corte = html.indexOf('class="stamm"');
  exigir(corte > 0, "Club Elo ha cambiado de formato");
  const partidos = new Map();
  let liga = "";
  for (const parte of html.slice(0, corte).split(/(?=<i>\s*[^<]*\d\d\/\d\d<\/i>)|(?=data-live-status-game-id)/)) {
    const cab = parte.match(/^<i>\s*([^<]*?)\s*\d\d\/\d\d<\/i>/);
    if (cab) { liga = limpio(cab[1]); continue; }
    const id = parte.match(/^data-live-status-game-id="(\d+)"/)?.[1];
    const fecha = parte.match(/data-utc-time='([^']+)'/)?.[1];
    const equipos = [...parte.matchAll(/<span class="min641">([^<]+)<\/span>/g)];
    if (!id || !fecha || equipos.length < 2) continue;
    const pct = (s) => [...s.matchAll(/<span class="min1081">(\d+\.\d)<\/span>/g)].map((m) => +m[1]);
    const local = pct(parte.slice(equipos[0].index, equipos[1].index));
    const visita = pct(parte.slice(equipos[1].index));
    const p = [local[0], local[1], visita[0]];
    // 1 + X + 2 tiene que sumar 100; si no, la fila no es lo que creemos.
    if (p.some((x) => x == null) || Math.abs(p[0] + p[1] + p[2] - 100) > 0.6) continue;
    if (new Date(fecha) < hoy) continue;
    partidos.set(id, { id, liga, fecha, local: limpio(equipos[0][1]), visitante: limpio(equipos[1][1]), p: p.map((x) => +(x / 100).toFixed(4)) });
  }
  const clubes = new Map();
  for (const m of html.slice(corte).matchAll(/alt="(\w+)"[^>]*><\/a>\s*<span class="min481"><small>\s*(\d+)\s*<\/small><\/span>\s*<a href="\/[^"]*"><span class="NonAst">[^<]*<\/span><span class="Ast">([^<]+)<\/span><\/a><\/td><td class="r">(\d+)<\/td>/g)) {
    clubes.set(`${m[1]}/${m[3]}`, { puesto: +m[2], club: limpio(m[3]), pais: PAISES[m[1]] ?? m[1], elo: +m[4] });
  }
  // Resultados recientes a los 90 minutos, para liquidar los picks.
  const resultados = htmlRes.slice(0, htmlRes.indexOf('class="stamm"')).split("<tr>").flatMap((fila) => {
    const e = [...fila.matchAll(/<span class="min641">([^<]+)<\/span>/g)].map((m) => limpio(m[1]));
    const gol = fila.match(/<td class="c">(\d+)-(\d+)<\/td>/);
    return e.length === 2 && gol ? [{ local: e[0], visitante: e[1], goles: [+gol[1], +gol[2]] }] : [];
  });
  exigir(resultados.length > 0, "Club Elo: ningún resultado leído");
  exigir(partidos.size > 0 && clubes.size > 100, `Club Elo: ${partidos.size} partidos y ${clubes.size} clubes leídos`);
  return {
    partidos: [...partidos.values()].sort((a, b) => a.fecha.localeCompare(b.fecha)),
    clubes: [...clubes.values()].sort((a, b) => b.elo - a.elo).slice(0, 200),
    resultados,
  };
}

async function footyStats() {
  // Sin clave propia, FootyStats ofrece la clave pública "example" con la Premier 2025/26.
  const clave = process.env.FOOTYSTATS_KEY || "example";
  const temporada = process.env.FOOTYSTATS_SEASON_ID || "15050";
  const j = await bajar(`https://api.football-data-api.com/league-teams?key=${encodeURIComponent(clave)}&season_id=${encodeURIComponent(temporada)}&include=stats`, "json");
  exigir(j.success && j.data?.length, `FootyStats: ${j.message ?? "sin datos"}`);
  return {
    prueba: clave === "example",
    temporada: j.data[0].season,
    equipos: j.data.map(({ cleanName, stats: s }) => ({
      equipo: cleanName, pj: s.seasonMatchesPlayed_overall, goles: n(s.seasonAVG_overall), over25: s.seasonOver25Percentage_overall,
      btts: s.seasonBTTSPercentage_overall, corners: n(s.cornersTotalAVG_overall), tarjetas: n(s.cardsAVG_overall),
      xgf: n(s.xg_for_avg_overall), xgc: n(s.xg_against_avg_overall),
    })),
  };
}

/* ---------- NFL: nfelo + nflverse ---------- */
async function nfl() {
  const espn = eventosEspn("football/nfl", [-5, -4, -3, -2, -1, 0]);
  const [pred, elo, cal, eq] = (await Promise.all([
    bajar("https://raw.githubusercontent.com/greerreNFL/nfelo/main/output_data/prediction_tracker.csv"),
    bajar("https://raw.githubusercontent.com/greerreNFL/nfelo/main/output_data/elo_snapshot.csv"),
    bajar("https://github.com/nflverse/nflverse-data/releases/download/schedules/games.csv"),
    bajar(`https://github.com/nflverse/nflverse-data/releases/download/stats_team/stats_team_reg_${temporadaNfl()}.csv`),
  ])).map(csv);
  const alias = (t) => ({ LAR: "LA", OAK: "LV" })[t] ?? t;
  const dia = hoy.toISOString().slice(0, 10);
  const proximos = cal.filter((g) => g.home_score === "" && g.gameday >= dia);
  const partidos = pred.flatMap((p) => {
    const g = proximos.find((x) => x.home_team === alias(p.home_team) && x.away_team === alias(p.away_team));
    if (!g) return [];
    const ph = +p.nfelo_projected_home_win_probability;
    return [{ id: g.game_id, espn: g.espn, fecha: delEste(g.gameday, g.gametime), semana: +g.week, dia: g.gameday, hora: g.gametime, local: p.home_team, visitante: p.away_team, p: [ph, +(1 - ph).toFixed(4)],
      mercado: g.home_moneyline && g.away_moneyline ? [+g.home_moneyline, +g.away_moneyline] : null, total: n(g.total_line, 1) }];
  }).sort((a, b) => (a.dia + a.hora).localeCompare(b.dia + b.hora));
  const datos = new Map(eq.map((t) => [t.team, t]));
  const equipos = elo.map((e) => {
    const t = datos.get(alias(e.team));
    return { equipo: e.team, elo: n(e.nfelo, 0), puntos: n(e.pts_vs_avg, 1), pase: t ? n(+t.passing_epa / +t.games, 1) : null, carrera: t ? n(+t.rushing_epa / +t.games, 1) : null };
  });
  exigir(equipos.length === 32, `nfelo: ${equipos.length} equipos leídos`);
  const porEspn = new Map(cal.map((g) => [g.espn, g.game_id]));
  const jugados = (await espn).flatMap((e) => (e.status.type.completed && porEspn.has(e.id) ? [{ id: porEspn.get(e.id), espn: e.id, goles: marcador(e) }] : []));
  return { partidos, equipos, jugados };
}
/** Hora del este de EE. UU. -> UTC, con el cambio de hora correcto. */
function delEste(dia, hora) {
  for (const h of [4, 5]) {
    const f = new Date(`${dia}T${hora || "13:00"}:00-0${h}:00`);
    if (f.toLocaleTimeString("en-GB", { timeZone: "America/New_York", hour: "2-digit", minute: "2-digit" }) === (hora || "13:00")) return f.toISOString();
  }
  throw new Error(`Fecha no válida: ${dia} ${hora}`);
}
function temporadaNfl() { return hoy.getMonth() < 8 ? hoy.getFullYear() - 1 : hoy.getFullYear(); }

/* ---------- Calendario, resultados y cuotas de NBA y NHL: ESPN ---------- */
async function eventosEspn(liga, dias, extra = "") {
  const jornadas = await Promise.all(dias.map((d) => bajar(`https://site.api.espn.com/apis/site/v2/sports/${liga}/scoreboard?dates=${diaEste(hoy.getTime() + d * 864e5).replaceAll("-", "")}${extra}`, "json")));
  return [...new Map(jornadas.flatMap((j) => j.events).map((e) => [e.id, e])).values()];
}
const marcador = (e) => ["home", "away"].map((l) => +e.competitions[0].competitors.find((x) => x.homeAway === l).score);
const escudos = (h, a) => [h, a].map((x) => x.team.logo?.split("/teamlogos/")[1]);
/** Cuota americana de cada equipo, [local, visitante], y la casa que la da. */
function cuotasEspn(c) {
  const o = c.odds?.find((x) => x?.moneyline);
  const v = ["home", "away"].map((l) => { const q = o?.moneyline[l]?.close?.odds ?? o?.moneyline[l]?.open?.odds; return q === "EVEN" ? 100 : +q; });
  return { mercado: v.every((x) => Math.abs(x) >= 100) ? v : null, casa: o?.provider?.name };
}
async function calendario(liga, alias, equipos, calcular) {
  // Solo la liga regular (tipo 2): es lo único que se ha comprobado con partidos pasados.
  const eventos = (await eventosEspn(liga, [-5, -4, -3, -2, -1, 0, 1, 2, 3])).filter((e) => e.season?.type === 2);
  const datos = new Map(equipos.map((e) => [e.equipo, e]));
  const partidos = [], jugados = [];
  let ajenos = 0;
  for (const e of eventos) {
    const c = e.competitions[0], [h, a] = ["home", "away"].map((l) => c.competitors.find((x) => x.homeAway === l));
    const [H, A] = [h, a].map((x) => datos.get(alias[x.team.abbreviation] ?? x.team.abbreviation));
    if (!H || !A) { ajenos++; continue; } // All-Star y exhibiciones
    const id = `${liga.split("/")[1]}-${e.id}`, estado = e.status.type;
    if (estado.completed && +h.score !== +a.score) jugados.push({ id, espn: e.id, goles: marcador(e) });
    if (estado.state !== "pre" || H.pj < MIN_PARTIDOS || A.pj < MIN_PARTIDOS) continue;
    const p = +calcular(H, A, !!c.neutralSite).toFixed(4);
    partidos.push({ id, espn: e.id, fecha: new Date(e.date).toISOString(), local: H.equipo, visitante: A.equipo, nombres: [h.team.displayName, a.team.displayName], esc: escudos(h, a),
      p: [p, +(1 - p).toFixed(4)], ...cuotasEspn(c) });
  }
  exigir(ajenos <= 4, `ESPN: ${ajenos} partidos con equipos desconocidos`);
  return { partidos: partidos.sort((a, b) => a.fecha.localeCompare(b.fecha)), jugados };
}

/* ---------- College: pronóstico FPI y cuotas de ESPN ---------- */
const RONDAS = [["First Round", "Primera ronda"], ["Quarterfinal", "Cuartos de final"], ["Semifinal", "Semifinal"], ["National Championship", "Final"]];
async function college() {
  const t = temporadaCollege(hoy);
  const [indice, eventos] = await Promise.all([bajar(URL_FPI(t), "json"), eventosEspn("football/college-football", Array.from({ length: 16 }, (_, i) => i - 5), FBS)]);
  const equipos = (indice.teams ?? []).map(({ team, categories }) => {
    const [f, e] = ["fpi", "efficiencies"].map((k) => categories.find((c) => c.name === k)?.values ?? []);
    return { id: team.id, equipo: team.displayName, fpi: n(f[0], 1), ganados: f[12], perdidos: f[13], ataque: n(e[2], 1), defensa: n(e[4], 1), especiales: n(e[6], 1) };
  }).sort((a, b) => b.fpi - a.fpi);
  exigir(equipos.length > 120 && equipos.every((e) => e.fpi != null && e.ganados != null), `FPI: ${equipos.length} equipos leídos`);
  const fbs = new Set(equipos.map((e) => e.id)), jugados = [], cola = [];
  for (const e of eventos) {
    const c = e.competitions[0], lados = ["home", "away"].map((l) => c.competitors.find((x) => x.homeAway === l));
    if (e.status.type.completed) jugados.push({ id: `college-${e.id}`, espn: e.id, goles: marcador(e) });
    // Un id negativo es un rival por decidir en las eliminatorias.
    else if (e.status.type.state === "pre" && lados.every((x) => +x.team.id > 0)) cola.push({ e, c, lados });
  }
  const total = cola.length, partidos = [];
  await Promise.all(Array.from({ length: 8 }, async () => {
    for (let x; (x = cola.pop()); ) {
      const { e, c, lados } = x, f = await pronosticoFpi(e.id, (u) => bajar(u, "json")).catch(() => null);
      if (!f) continue;
      const cuotas = cuotasEspn(c), p = +probCollege(f.p, cuotas.mercado && sinMargen(cuotas.mercado.map(deAmericana))[0]).toFixed(4);
      const titular = c.notes?.[0]?.headline ?? "", ronda = /College Football Playoff/.test(titular) && RONDAS.find(([k]) => titular.includes(k))?.[1];
      partidos.push({ id: `college-${e.id}`, espn: e.id, fecha: new Date(e.date).toISOString(), local: lados[0].team.abbreviation, visitante: lados[1].team.abbreviation, nombres: lados.map((l) => l.team.displayName), esc: escudos(...lados),
        p: [p, +(1 - p).toFixed(4)], ...cuotas, detalle: e.season.type === 3 ? ronda || titular.replace(/ Pres.*$/, "") : `Semana ${e.week.number}`,
        ...(c.neutralSite && { neutral: true }), ...(!lados.every((l) => fbs.has(l.team.id)) && { menor: true }) });
    }
  }));
  exigir(partidos.length >= total * 0.8, `FPI: solo ${partidos.length} pronósticos de ${total} partidos`);
  return { temporada: String(t), equipos: equipos.map(({ id, ...e }) => e), partidos: partidos.sort((a, b) => a.fecha.localeCompare(b.fecha)), jugados };
}

/* ---------- Hockey: MoneyPuck ---------- */
async function hockey() {
  const t = hoy.getMonth() < 9 ? hoy.getFullYear() - 1 : hoy.getFullYear();
  const filas = csv(await bajar(`https://moneypuck.com/moneypuck/playerData/seasonSummary/${t}/regular/teams.csv`)).filter((f) => f.situation === "all");
  exigir(filas.length === 32, `MoneyPuck: ${filas.length} equipos leídos`);
  const equipos = filas.map((f) => {
    const pj = +f.games_played;
    return { equipo: f.team, pj, xgPct: n(+f.xGoalsPercentage * 100, 1), xgf: n(f.xGoalsFor / pj), xgc: n(f.xGoalsAgainst / pj), gf: n(f.goalsFor / pj), gc: n(f.goalsAgainst / pj) };
  }).sort((a, b) => b.xgPct - a.xgPct);
  const media = equipos.reduce((s, e) => s + e.xgf, 0) / equipos.length;
  const cal = await calendario("hockey/nhl", ALIAS.hockey, equipos, (h, a, neutral) => probHockey(h, a, media, neutral).p);
  return { temporada: `${t}-${String(t + 1).slice(2)}`, equipos, ...cal };
}

/* ---------- NBA: PBP Stats ---------- */
async function nba() {
  const a = hoy.getMonth() < 9 ? hoy.getFullYear() - 1 : hoy.getFullYear();
  const t = `${a}-${String(a + 1).slice(2)}`;
  const j = await bajar(`https://api.pbpstats.com/get-totals/nba?Season=${t}&SeasonType=Regular%20Season&Type=Team`, "json");
  const filas = j.multi_row_table_data ?? [];
  exigir(filas.length === 30, `PBP Stats: ${filas.length} equipos leídos`);
  const equipos = filas.map((f) => {
    const of = (100 * f.Points) / f.OffPoss, de = (100 * f.OpponentPoints) / f.DefPoss;
    return { equipo: f.TeamAbbreviation, pj: f.GamesPlayed, ataque: n(of, 1), defensa: n(de, 1), neto: n(of - de, 1), ritmo: n((f.OffPoss + f.DefPoss) / 2 / f.GamesPlayed, 1) };
  }).sort((x, y) => y.neto - x.neto);
  const cal = await calendario("basketball/nba", ALIAS.nba, equipos, (h, a, neutral) => probNba(h, a, neutral).p);
  return { temporada: t, equipos, ...cal };
}

/* ---------- Béisbol: Baseball Savant ---------- */
async function beisbol() {
  const t = hoy.getMonth() < 3 ? hoy.getFullYear() - 1 : hoy.getFullYear();
  const u = (tipo) => `https://baseballsavant.mlb.com/leaderboard/expected_statistics?type=${tipo}-team&year=${t}&csv=true`;
  const [bat, pit] = (await Promise.all([bajar(u("batter")), bajar(u("pitcher"))])).map(csv);
  exigir(bat.length === 30 && pit.length === 30, `Savant: ${bat.length}/${pit.length} equipos leídos`);
  return { temporada: String(t), equipos: bat.map((b) => {
    const p = pit.find((x) => x.team_id === b.team_id);
    return { equipo: b.team, woba: n(b.woba, 3), xwoba: n(b.est_woba, 3), wobaC: n(p?.woba, 3), xwobaC: n(p?.est_woba, 3), dif: n(+b.est_woba - +p?.est_woba, 3) };
  }).sort((a, b) => b.dif - a.dif) };
}

/* ---------- Críquet: Elo propio con resultados de Cricsheet ---------- */
function* archivosZip(b, sufijo) {
  let fin = b.length - 22;
  while (fin >= 0 && b.readUInt32LE(fin) !== 0x06054b50) fin--;
  exigir(fin >= 0, "ZIP no válido");
  let p = b.readUInt32LE(fin + 16);
  for (let i = b.readUInt16LE(fin + 10); i > 0; i--) {
    const metodo = b.readUInt16LE(p + 10), tam = b.readUInt32LE(p + 20), nom = b.readUInt16LE(p + 28);
    const local = b.readUInt32LE(p + 42), nombre = b.toString("utf8", p + 46, p + 46 + nom);
    if (nombre.endsWith(sufijo)) {
      const ini = local + 30 + b.readUInt16LE(local + 26) + b.readUInt16LE(local + 28);
      const crudo = b.subarray(ini, ini + tam);
      yield (metodo === 8 ? inflateRawSync(crudo) : crudo).toString("utf8");
    }
    p += 46 + nom + b.readUInt16LE(p + 30) + b.readUInt16LE(p + 32);
  }
}
// Solo las selecciones con estatus Test: el resto juega casi siempre entre sí y su Elo no es comparable.
const PRINCIPALES = new Map(Object.entries({ Afghanistan: "Afganistán", Australia: "Australia", Bangladesh: "Bangladés", England: "Inglaterra", India: "India", Ireland: "Irlanda", "New Zealand": "Nueva Zelanda", Pakistan: "Pakistán", "South Africa": "Sudáfrica", "Sri Lanka": "Sri Lanka", "West Indies": "Indias Occidentales", Zimbabwe: "Zimbabue" }));
async function criquet() {
  const zip = await bajar("https://cricsheet.org/downloads/t20s_male_csv2.zip", "buffer", 60000);
  const partidos = [];
  for (const t of archivosZip(zip, "_info.csv")) {
    const dato = (k) => [...t.matchAll(new RegExp(`^info,${k},"?([^"\\r\\n]*)`, "gm"))].map((m) => m[1]);
    const [a, b] = dato("team"), gana = dato("winner")[0], fecha = dato("date")[0];
    if (a && b && fecha && (gana === a || gana === b)) partidos.push({ a, b, gana, fecha: fecha.replaceAll("/", "-") });
  }
  exigir(partidos.length > 1000, `Cricsheet: ${partidos.length} partidos leídos`);
  partidos.sort((x, y) => x.fecha.localeCompare(y.fecha));
  const eq = new Map();
  const de = (x) => eq.get(x) ?? eq.set(x, { equipo: x, elo: 1500, pj: 0, ganados: 0, ultimo: "" }).get(x);
  let aciertos = 0, medidos = 0;
  for (const m of partidos) {
    const A = de(m.a), B = de(m.b), esp = 1 / (1 + 10 ** ((B.elo - A.elo) / 400)), real = m.gana === m.a ? 1 : 0;
    if (PRINCIPALES.has(m.a) && PRINCIPALES.has(m.b) && A.pj >= 20 && B.pj >= 20) { medidos++; if ((esp > 0.5) === (real === 1)) aciertos++; }
    const d = 32 * (real - esp); A.elo += d; B.elo -= d;
    for (const [T, g] of [[A, real], [B, 1 - real]]) { T.pj++; T.ganados += g; T.ultimo = m.fecha; }
  }
  const limite = new Date(hoy - 365 * 864e5).toISOString().slice(0, 10);
  return { partidos: partidos.length, hasta: partidos.at(-1).fecha, acierto: n((100 * aciertos) / medidos, 1), medidos,
    equipos: [...eq.values()].filter((t) => PRINCIPALES.has(t.equipo) && t.ultimo >= limite).sort((a, b) => b.elo - a.elo)
      .map((t) => ({ equipo: PRINCIPALES.get(t.equipo), elo: Math.round(t.elo), pj: t.pj, victorias: Math.round((100 * t.ganados) / t.pj), ultimo: t.ultimo })) };
}

const FUENTES = { clubelo: clubElo, footystats: footyStats, nfl, college, hockey, nba, beisbol, criquet };
await mkdir(DIR, { recursive: true });
const res = await Promise.all(Object.entries(FUENTES).map(async ([clave, fn]) => {
  const ruta = new URL(`${clave}.json`, DIR);
  const previo = await readFile(ruta, "utf8").then(JSON.parse).catch(() => null);
  if (SOLO_VIEJO && previo && hoy - new Date(previo.actualizado) < SEIS_HORAS) return [clave, "al día"];
  try {
    await writeFile(ruta, JSON.stringify({ actualizado: hoy.toISOString(), ...(await fn()) }));
    return [clave, "actualizado"];
  } catch (e) {
    return [clave, `FALLO (${e.cause?.code ?? e.message})${previo ? `, se conserva el de ${previo.actualizado.slice(0, 10)}` : ""}`];
  }
}));
/* ---------- Picks: lo más probable de fútbol, NFL, college, NBA y NHL, y si acertó ---------- */
const MINIMO = 0.65;
async function picks() {
  const leer = (f) => readFile(new URL(f, DIR), "utf8").then(JSON.parse).catch(() => null);
  const [fut, nfl, ncaa, nba, nhl, previo] = await Promise.all(["clubelo.json", "nfl.json", "college.json", "nba.json", "hockey.json", "picks.json"].map(leer));
  const propios = (d, deporte, competicion, fuente) => (d?.partidos ?? []).map((m) => ({ ...m, local: m.nombres[0], visitante: m.nombres[1], deporte, competicion, fuente }));
  const partidos = [
    ...(fut?.partidos ?? []).map((m) => ({ ...m, deporte: "futbol", competicion: m.liga, fuente: "Club Elo" })),
    ...(nfl?.partidos ?? []).map((m) => ({ ...m, deporte: "nfl", competicion: "NFL", fuente: "nfelo", casa: "nflverse" })),
    // Contra equipos de divisiones inferiores casi nadie da cuota y el favorito es evidente: no son picks.
    ...propios(ncaa, "college", "NCAA", "ESPN (FPI) y cuotas del mercado").filter((m) => !m.menor),
    ...propios(nba, "nba", "NBA", "cálculo propio con datos de PBP Stats"),
    ...propios(nhl, "hockey", "NHL", "cálculo propio con datos de MoneyPuck"),
  ].filter((m) => new Date(m.fecha) > hoy);
  const lista = partidos.flatMap((m) => {
    const [p1, x, p2] = m.p.length === 3 ? m.p : [m.p[0], 0, m.p[1]];
    const enCasa = p1 >= p2, equipo = enCasa ? m.local : m.visitante;
    const base = { partidoId: m.id, deporte: m.deporte, competicion: m.competicion, fecha: m.fecha, local: m.local, visitante: m.visitante, lado: enCasa ? 1 : 2, equipo, fuente: m.fuente, ...(m.neutral && { neutral: true }) };
    const am = m.mercado?.[enCasa ? 0 : 1];
    const cuota = decimal(am);
    const r = [{ ...base, id: `${m.id}-g`, tipo: "gana", p: Math.max(p1, p2), cuota, casa: cuota && m.casa }];
    if (m.p.length === 3) r.push({ ...base, id: `${m.id}-d`, tipo: "doble", p: +(Math.max(p1, p2) + x).toFixed(4) });
    return r.filter((k) => k.p >= MINIMO);
  }).sort((a, b) => b.p - a.p);

  // El historial guarda la última probabilidad publicada antes de empezar. Nunca se borra un fallo.
  const vigentes = new Set(partidos.map((m) => m.id));
  const historial = (previo?.historial ?? []).filter((h) => h.acierto != null || !vigentes.has(h.partidoId));
  historial.push(...lista.map((k) => ({ ...k, acierto: null })));
  const jugados = new Map([nfl, ncaa, nba, nhl].flatMap((d) => d?.jugados ?? []).map((j) => [j.id, j.goles]));
  for (const h of historial) {
    if (h.acierto != null || new Date(h.fecha) > hoy) continue;
    const g = h.deporte !== "futbol" ? jugados.get(h.partidoId) : fut?.resultados?.find((r) => r.local === h.local && r.visitante === h.visitante)?.goles;
    if (!g) continue;
    const dif = h.lado === 1 ? g[0] - g[1] : g[1] - g[0];
    h.goles = g;
    h.acierto = h.tipo === "doble" ? dif >= 0 : dif > 0;
  }
  const caduca = hoy - 14 * 864e5; // aplazados: dos semanas sin resultado
  return { picks: lista, historial: historial.filter((h) => h.acierto != null || new Date(h.fecha) > caduca) };
}
if (res.some(([, v]) => v === "actualizado") || !(await readFile(new URL("picks.json", DIR)).catch(() => null))) {
  try {
    await writeFile(new URL("picks.json", DIR), JSON.stringify({ actualizado: hoy.toISOString(), ...(await picks()) }));
    res.push(["picks", "actualizado"]);
  } catch (e) { res.push(["picks", `FALLO (${e.message})`]); }
}
/* ---------- Último año: cada pronóstico contra el resultado de ESPN ---------- */
// pasados.mjs creó el archivo; aquí se apunta cada partido antes de empezar (d: 1), se rellena su
// resultado al acabar y se quita lo que tenga más de un año.
for (const deporte of ["nba", "hockey", "nfl", "college"]) {
  if (res.find(([k]) => k === deporte)?.[1] !== "actualizado") continue;
  const ruta = new URL(`pasados-${deporte}.json`, DIR);
  try {
    const [datos, pasados] = await Promise.all([new URL(`${deporte}.json`, DIR), ruta].map((r) => readFile(r, "utf8").then(JSON.parse)));
    const m = new Map(pasados.partidos.map((x) => [x.id, x]));
    for (const x of datos.partidos) {
      if (!x.espn || x.menor || new Date(x.fecha) <= hoy || m.get(x.espn)?.g) continue;
      m.set(x.espn, { id: x.espn, f: x.fecha, l: x.local, v: x.visitante, p: x.p[0], g: null, c: decimal(x.mercado?.[x.p[0] >= 0.5 ? 0 : 1]), d: 1 });
      x.nombres?.forEach((nom, i) => { pasados.nombres[[x.local, x.visitante][i]] = nom; });
    }
    for (const x of datos.jugados) { const y = m.get(x.espn); if (y && !y.g) y.g = x.goles; }
    const partidos = [...m.values()].filter((x) => new Date(x.f) >= hoy - (x.g ? UN_ANO : 14 * 864e5)).sort((a, b) => (a.f < b.f ? -1 : 1));
    await writeFile(ruta, JSON.stringify({ ...pasados, actualizado: hoy.toISOString(), partidos }));
    res.push([`año ${deporte}`, "actualizado"]);
  } catch (e) { res.push([`año ${deporte}`, `FALLO (${e.message})`]); }
}
/* ---------- Pronósticos de todos los deportes, historial y resumen ---------- */
const ultimo = await readFile(new URL("pronosticos.json", DIR), "utf8").then((t) => JSON.parse(t).actualizado).catch(() => null);
if (!SOLO_VIEJO || !ultimo || hoy - new Date(ultimo) >= SEIS_HORAS) res.push(...await pronosticos((u) => bajar(u, "json", 60000), hoy, NFL));
for (const [k, v] of res) console.log(k.padEnd(11), v);
if (!SOLO_VIEJO && res.some(([, v]) => v.startsWith("FALLO"))) process.exitCode = 1;
