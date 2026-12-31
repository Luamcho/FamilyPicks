// Une todos los deportes en public/data/pronosticos.json, apunta cada pick en public/data/historial/<deporte>-AAAA-MM.json
// antes de que empiece el partido, rellena el resultado al acabar y resume los últimos 12 meses en resumen.json.
import { mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { MINIMO, acierta, deAmericana, elegir, golesDeCuotas, opcionesFutbol, opcionesTenis, p1x2, sinMargen } from "../src/calculo.ts";
import { UN_ANO, diaEste } from "./comun.mjs";
import { LIGAS, aprenderFutbol, aprenderTenis, guardarEstado, predecirFutbol, predecirTenis } from "./modelos.mjs";

const DIA = 864e5, API = "https://site.api.espn.com/apis/site/v2/sports";
export const DATOS = new URL("../public/data/", import.meta.url), HISTORIAL = new URL("historial/", DATOS), ESTADO = new URL("estado/", import.meta.url);
export const leer = (u) => readFile(u, "utf8").then(JSON.parse);
const r4 = (x) => +x.toFixed(4), dec = (a) => { const v = a === "EVEN" ? 100 : +a; return Math.abs(v) >= 100 ? +deAmericana(v).toFixed(3) : undefined; };
const escudo = (u) => u?.split("/teamlogos/")[1];

/* ---------- Lectura de ESPN ---------- */
export function leerFutbol(e) {
  const c = e.competitions[0], lg = e.uid.match(/l:(\d+)/)?.[1], [h, a] = ["home", "away"].map((l) => c.competitors.find((x) => x.homeAway === l));
  if (!LIGAS[lg] || !h || !a || +h.team.id <= 0 || +a.team.id <= 0) return null;
  const s = e.status.type;
  return { id: e.id, f: new Date(e.date).toISOString(), lg, h: h.team.id, a: a.team.id, l: h.team.displayName, v: a.team.displayName, esc: [escudo(h.team.logo), escudo(a.team.logo)], neutral: !!c.neutralSite,
    // Solo cuenta lo que acaba en los 90 minutos: con prórroga, el marcador de ESPN no sirve para liquidar.
    previo: s.state === "pre" && s.name === "STATUS_SCHEDULED", g: s.name === "STATUS_FULL_TIME" ? [+h.score, +a.score] : null, odds: c.odds?.find((o) => o?.moneyline) };
}
/** Cuotas decimales por código de apuesta, y la probabilidad del mercado ya sin margen. */
export function mercadoFutbol({ c1, cx, c2, linea, mas, menos, ventaja, h1, h2 }) {
  if (!c1 || !cx || !c2) return null;
  const suma = 1 / c1 + 1 / cx + 1 / c2;
  if (suma < 1 || suma > 1.25) return null; // cuotas a medio publicar
  const q = { 1: c1, X: cx, 2: c2 }, goles = mas && menos && linea % 1 === 0.5;
  if (goles) { q[`+${linea}`] = mas; q[`-${linea}`] = menos; }
  // Medio gol de ventaja es lo mismo que «gana o empata».
  if (ventaja === 0.5 && h1) q["1X"] = h1;
  if (ventaja === -0.5 && h2) q.X2 = h2;
  const g = golesDeCuotas(sinMargen([c1, cx, c2]), ...(goles ? [linea, sinMargen([mas, menos])[0]] : []));
  return { q, g };
}
function cuotasDe(o) {
  if (!o) return null;
  const v = (x) => dec(x?.close?.odds ?? x?.open?.odds), linea = (x) => +String(x?.close?.line ?? x?.open?.line ?? "").replace(/^[ou]/, "");
  const m = mercadoFutbol({ c1: v(o.moneyline?.home), cx: v(o.moneyline?.draw) ?? dec(o.drawOdds?.moneyLine), c2: v(o.moneyline?.away), linea: linea(o.total?.over), mas: v(o.total?.over), menos: v(o.total?.under),
    ventaja: linea(o.pointSpread?.home), h1: v(o.pointSpread?.home), h2: v(o.pointSpread?.away) });
  return m && { ...m, casa: o.provider?.displayName ?? o.provider?.name };
}
export function leerTenis(j) {
  return (j.events ?? []).flatMap((e) => (e.groupings ?? []).flatMap((gr) => (!/^(mens|womens)-singles$/.test(gr.grouping.slug) ? [] : gr.competitions.flatMap((c) => {
    const [h, a] = ["home", "away"].map((l) => c.competitors.find((x) => x.homeAway === l)), s = c.status.type, circuito = gr.grouping.slug[0];
    if (!h || !a || +h.id <= 0 || +a.id <= 0) return []; // cuadro por decidir
    const sets = [h, a].map((x) => (x.linescores ?? []).filter((y) => y.winner).length);
    return [{ id: `${circuito}${e.id}-${c.id}`, torneo: e.id, f: new Date(c.date).toISOString(), c: circuito, h: h.id, a: a.id, l: h.athlete.displayName, v: a.athlete.displayName, esc: [escudo(h.athlete.flag?.href), escudo(a.athlete.flag?.href)],
      liga: e.name.replace(/ (presented|presentado) by .*| presentado por .*/i, ""), ronda: c.round?.displayName, sets: e.major && circuito === "m" ? 5 : 3,
      previo: s.state === "pre", g: s.name === "STATUS_FINAL" && !!h.winner !== !!a.winner && sets[0] !== sets[1] ? sets : null }];
  }))));
}

/* ---------- Historial por meses ---------- */
export function abrirHistorial() {
  const meses = new Map();
  return {
    async mes(dep, f) {
      const k = `${dep}-${f.slice(0, 7)}`;
      if (!meses.has(k)) meses.set(k, new Map((await leer(new URL(`${k}.json`, HISTORIAL)).catch(() => [])).map((x) => [x.id, x])));
      return meses.get(k);
    },
    async guardar(hoy) {
      await mkdir(HISTORIAL, { recursive: true });
      for (const [k, m] of meses) {
        const filas = [...m.values()].filter((x) => x.g || hoy - new Date(x.f) < 14 * DIA).sort((a, b) => (a.f < b.f ? -1 : 1)); // aplazados: dos semanas sin resultado
        await writeFile(new URL(`${k}.json`, HISTORIAL), JSON.stringify(filas));
      }
      const corte = new Date(hoy - UN_ANO).toISOString().slice(0, 7);
      for (const n of await readdir(HISTORIAL)) if (n.slice(-12, -5) < corte) await rm(new URL(n, HISTORIAL));
    },
  };
}
export const fila = (m, liga, o, cuota, antes) => ({ id: m.id, f: m.f, lg: liga, l: m.l, v: m.v, c: o.cod, p: r4(o.p), g: m.g ?? null, ...(cuota && { q: cuota }), ...(antes && { d: 1 }) });

/** Pronóstico de fútbol: con cuotas manda el mercado sin margen, que acierta más que el modelo; sin ellas, el modelo. */
export function pronosticoFutbol(pred, merc) {
  const g = merc?.g ?? pred?.g;
  return g && { g, pick: elegir(opcionesFutbol(...g), true) };
}

/* ---------- Tarea diaria ---------- */
const nombre = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/\b(fc|cf|afc|ac|sc|club|de|united|city)\b/g, "").split(/[^a-z]+/).filter((x) => x.length > 3);
const parecidos = (a, b) => { const y = nombre(b); return nombre(a).some((x) => y.some((z) => x.startsWith(z.slice(0, 5)) || z.startsWith(x.slice(0, 5)))); };

async function futbol(pedir, hoy, historial) {
  const e = await leer(new URL("futbol.json", ESTADO)), elo = (await leer(new URL("clubelo.json", DATOS)).catch(() => null))?.partidos ?? [];
  const dias = await Promise.all(Array.from({ length: 11 }, (_, i) => pedir(`${API}/soccer/all/scoreboard?dates=${diaEste(hoy.getTime() + (i - 5) * DIA).replaceAll("-", "")}&limit=1000`)));
  const partidos = [...new Map(dias.flatMap((d) => d.events).map((x) => [x.id, leerFutbol(x)])).values()].filter(Boolean).sort((a, b) => (a.f < b.f ? -1 : 1));
  const hechos = new Set(e.hechos);
  for (const m of partidos) {
    if (!m.g) continue;
    const apuntado = (await historial.mes("futbol", m.f)).get(m.id);
    if (apuntado) apuntado.g ??= m.g;
    if (hechos.has(m.id)) continue;
    aprenderFutbol(e, m);
    hechos.add(m.id);
  }
  e.hechos = partidos.filter((m) => hechos.has(m.id)).map((m) => m.id); // lo anterior ya no se vuelve a pedir
  const juegos = [];
  for (const m of partidos) {
    if (!m.previo || new Date(m.f) <= hoy) continue;
    const pred = predecirFutbol(e, m), merc = cuotasDe(m.odds), r = pronosticoFutbol(pred, merc);
    if (!r) continue;
    const ce = elo.find((x) => new Date(x.fecha).getTime() === new Date(m.f).getTime() && parecidos(x.local, m.l) && parecidos(x.visitante, m.v));
    juegos.push({ id: `futbol-${m.id}`, espn: m.id, dep: "futbol", liga: LIGAS[m.lg], fecha: m.f, l: m.l, v: m.v, esc: m.esc, g: r.g.map(r4), p: p1x2(...r.g).map(r4),
      ...(m.neutral && { neutral: true }), ...(merc && { q: merc.q, casa: merc.casa }), ...(pred && { forma: pred.forma }),
      dicen: { ...(merc && { mercado: p1x2(...merc.g).map(r4) }), ...(pred && { modelo: p1x2(...pred.g).map(r4) }), ...(ce && { clubelo: ce.p }) } });
    if (r.pick.p >= MINIMO) (await historial.mes("futbol", m.f)).set(m.id, fila(m, LIGAS[m.lg], r.pick, merc?.q[r.pick.cod], true));
  }
  await writeFile(new URL("futbol.json", ESTADO), guardarEstado(e, hoy));
  return juegos;
}

async function tenis(pedir, hoy, historial) {
  const e = await leer(new URL("tenis.json", ESTADO)), dia = (n) => diaEste(hoy.getTime() + n * DIA).replaceAll("-", "");
  const js = await Promise.all(["atp", "wta"].map((c) => pedir(`${API}/tennis/${c}/scoreboard?dates=${dia(-7)}-${dia(5)}&limit=500`)));
  const partidos = [...new Map(js.flatMap(leerTenis).map((m) => [m.id, m])).values()].sort((a, b) => (a.f < b.f ? -1 : 1)), hechos = new Set(e.hechos), juegos = [];
  for (const m of partidos) {
    if (!m.g) continue;
    const apuntado = (await historial.mes("tenis", m.f)).get(m.id);
    if (apuntado) apuntado.g ??= m.g;
    if (hechos.has(m.id)) continue;
    aprenderTenis(e, m);
    hechos.add(m.id);
  }
  e.hechos = partidos.filter((m) => hechos.has(m.id)).map((m) => m.id);
  for (const m of partidos) {
    if (!m.previo || new Date(m.f) <= hoy) continue;
    const r = predecirTenis(e, m);
    if (!r) continue;
    juegos.push({ id: `tenis-${m.id}`, espn: m.id, dep: "tenis", liga: m.liga, fecha: m.f, l: m.l, v: m.v, esc: m.esc, neutral: true, detalle: m.ronda, sets: m.sets, p: [r4(r.p), r4(1 - r.p)], forma: r.forma, elo: r.elo, dicen: { modelo: [r4(r.p), r4(1 - r.p)] } });
    const pick = elegir(opcionesTenis(r.p, m.sets), false);
    if (pick.p >= MINIMO) (await historial.mes("tenis", m.f)).set(m.id, fila(m, m.liga, pick, undefined, true));
  }
  await writeFile(new URL("tenis.json", ESTADO), guardarEstado(e, hoy));
  return juegos;
}

/** NFL, college, NBA y hockey ya vienen calculados en su archivo: aquí solo cambian de forma. */
async function otros(dep, liga, hoy, NFL) {
  const d = await leer(new URL(`${dep}.json`, DATOS)).catch(() => null);
  return (d?.partidos ?? []).filter((m) => new Date(m.fecha) > hoy && !m.menor).map((m) => {
    const [l, v] = m.nombres ?? [NFL[m.local], NFL[m.visitante]], c = m.mercado?.map((x) => dec(x));
    return { id: `${dep}-${m.espn}`, espn: String(m.espn), dep, liga, fecha: new Date(m.fecha).toISOString(), l, v, ...(m.esc ? { esc: m.esc } : dep === "nfl" && { esc: [m.local, m.visitante].map((x) => `nfl/500/${(x === "WAS" ? "WSH" : x).toLowerCase()}.png`) }),
      ...(m.neutral && { neutral: true }), ...(m.detalle && { detalle: m.detalle }), p: m.p, ...(c?.[0] && c[1] && { q: { 1: c[0], 2: c[1] }, casa: m.casa ?? "nflverse" }),
      dicen: { modelo: m.p, ...(c?.[0] && c[1] && { mercado: sinMargen(c).map(r4) }) } };
  });
}

/* ---------- Resumen de los últimos 12 meses ---------- */
export async function resumir(hoy) {
  const filas = [];
  for (const n of await readdir(HISTORIAL)) for (const x of await leer(new URL(n, HISTORIAL))) if (x.g && hoy - new Date(x.f) < UN_ANO) filas.push({ dep: n.split("-")[0], f: x.f, lg: x.lg, c: x.c, p: x.p, q: x.q, ok: acierta(x.c, x.g), l: x.l, v: x.v });
  for (const [dep, lg] of [["nfl", "NFL"], ["college", "NCAA"], ["nba", "NBA"], ["hockey", "NHL"]]) {
    const d = await leer(new URL(`pasados-${dep}.json`, DATOS)).catch(() => null);
    for (const x of d?.partidos ?? []) {
      const p = Math.max(x.p, 1 - x.p), c = x.p >= 0.5 ? "1" : "2";
      if (x.g && p >= MINIMO && hoy - new Date(x.f) < UN_ANO) filas.push({ dep, f: x.f, lg, c, p, q: x.c, ok: acierta(c, x.g), l: d.nombres[x.l] ?? x.l, v: d.nombres[x.v] ?? x.v });
    }
  }
  filas.sort((a, b) => (a.f < b.f ? -1 : 1));
  /** n picks, aciertos, media prevista y, solo donde hubo cuota real, cuántos y el saldo medio por 100 apostados. */
  const medir = (xs) => { const q = xs.filter((x) => x.q); return { n: xs.length, ok: xs.filter((x) => x.ok).length, prev: r4(xs.reduce((s, x) => s + x.p, 0) / xs.length), nq: q.length, saldo: q.length ? +((100 * q.reduce((s, x) => s + (x.ok ? x.q - 1 : -1), 0)) / q.length).toFixed(1) : null }; };
  const grupos = (xs, k, min = 1) => [...Map.groupBy(xs, k)].filter(([, g]) => g.length >= min).map(([nombre, g]) => ({ nombre, ...medir(g) })).sort((a, b) => b.n - a.n);
  const tramo = (x) => String(Math.min(0.85, Math.floor(x.p * 20 + 1e-9) / 20));
  const de = (xs) => {
    let mejor = 0, va = 0;
    for (const x of xs) { va = x.ok ? va + 1 : 0; mejor = Math.max(mejor, va); }
    const ultimo = xs.at(-1).ok, racha = xs.length - 1 - xs.findLastIndex((x) => x.ok !== ultimo);
    const equipos = Map.groupBy(xs.flatMap((x) => (["1", "2"].includes(x.c) || x.c === "1X" || x.c === "X2" ? [{ ...x, e: x.c.includes("1") ? x.l : x.v }] : [])), (x) => `${x.e}|${x.lg}`);
    return { ...medir(xs), brier: r4(xs.reduce((s, x) => s + (x.p - (x.ok ? 1 : 0)) ** 2, 0) / xs.length), logloss: r4(-xs.reduce((s, x) => s + Math.log(x.ok ? x.p : 1 - x.p), 0) / xs.length), racha: { ok: ultimo, n: racha, mejor }, luces: xs.slice(-600).map((x) => +x.ok).join(""),
      tramos: grupos(xs, tramo).sort((a, b) => a.nombre - b.nombre), mercados: grupos(xs, (x) => x.c), ligas: grupos(xs, (x) => x.lg, 20),
      equipos: [...equipos].filter(([, g]) => g.length >= 8).map(([k, g]) => ({ nombre: k.split("|")[0], liga: k.split("|")[1], ...medir(g) })).sort((a, b) => b.ok / b.n - a.ok / a.n || b.n - a.n).slice(0, 30),
      meses: grupos(xs, (x) => x.f.slice(0, 7)).sort((a, b) => (a.nombre < b.nombre ? -1 : 1)), dias: grupos(xs.filter((x) => hoy - new Date(x.f) < 31 * DIA), (x) => diaEste(x.f)).sort((a, b) => (a.nombre < b.nombre ? -1 : 1)) };
  };
  const meses = {};
  for (const n of (await readdir(HISTORIAL)).sort().reverse()) (meses[n.split("-")[0]] ??= []).push(n.slice(-12, -5));
  return { actualizado: hoy.toISOString(), meses, deportes: Object.fromEntries([["todos", filas], ...Map.groupBy(filas, (x) => x.dep)].filter(([, xs]) => xs.length).map(([k, xs]) => [k, de(xs)])) };
}

export async function pronosticos(pedir, hoy, NFL) {
  const historial = abrirHistorial(), previos = (await leer(new URL("pronosticos.json", DATOS)).catch(() => null))?.juegos ?? [], juegos = [], avisos = [];
  for (const [dep, f] of [["futbol", () => futbol(pedir, hoy, historial)], ["tenis", () => tenis(pedir, hoy, historial)], ...[["nfl", "NFL"], ["college", "NCAA"], ["nba", "NBA"], ["hockey", "NHL"]].map(([d, l]) => [d, () => otros(d, l, hoy, NFL)])]) {
    try { juegos.push(...await f()); avisos.push([`picks ${dep}`, "actualizado"]); }
    catch (e) { juegos.push(...previos.filter((x) => x.dep === dep && new Date(x.fecha) > hoy)); avisos.push([`picks ${dep}`, `FALLO (${e.message})`]); }
  }
  await historial.guardar(hoy);
  // Los que empezaron hace poco siguen en la lista para ver su marcador en directo.
  const nuevos = new Set(juegos.map((x) => x.id));
  juegos.push(...previos.filter((x) => !nuevos.has(x.id) && new Date(x.fecha) <= hoy && hoy - new Date(x.fecha) < DIA));
  juegos.sort((a, b) => (a.fecha < b.fecha ? -1 : 1));
  await writeFile(new URL("pronosticos.json", DATOS), JSON.stringify({ actualizado: hoy.toISOString(), juegos }));
  await writeFile(new URL("resumen.json", DATOS), JSON.stringify(await resumir(hoy)));
  return avisos;
}
