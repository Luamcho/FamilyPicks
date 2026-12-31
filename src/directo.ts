import { useEffect, useSyncExternalStore } from "react";
import type { OddsEspn } from "./calculo";
import type { DeportePick } from "./tipos";

/** Un partido de hoy tal como lo cuenta ESPN en este momento. id coincide con el de pronosticos.json. */
export interface EnDirecto {
  id: string; espn: string; dep: DeportePick; liga: string; fecha: string; l: string; v: string; esc: (string | undefined)[];
  estado: "previo" | "vivo" | "fin" | "otro"; reloj: string; g: [number, number]; vale: boolean; tv: Canal[]; /** Juegos de cada set, en tenis. */ sets?: string[][];
}
/** Canal que da el partido en EE. UU., según ESPN. */
export interface Canal { n: string; local: boolean }
export const RUTA: Record<DeportePick, string[]> = {
  futbol: ["soccer/all"], tenis: ["tennis/atp", "tennis/wta"], nba: ["basketball/nba"], nfl: ["football/nfl"], college: ["football/college-football"], hockey: ["hockey/nhl"],
};
const LIGA: Partial<Record<DeportePick, string>> = { nba: "NBA", nfl: "NFL", college: "NCAA", hockey: "NHL" };
export const API = "https://site.api.espn.com/apis/site/v2/sports";

/* La respuesta de ESPN no tiene tipos publicados: solo se declara lo que se lee. */
interface Lado { id: string; homeAway: string; score?: string; winner?: boolean; linescores?: { value?: number; winner?: boolean }[]; team?: { displayName: string; logo?: string }; athlete?: { displayName: string; flag?: { href: string } } }
interface Encuentro { id: string; date: string; altGameNote?: string; status: { type: { state: string; name: string; shortDetail: string }; displayClock?: string }; competitors: Lado[]; geoBroadcasts?: { type?: { shortName?: string }; market?: { type?: string }; media?: { shortName?: string } }[] }
interface Evento { id: string; name: string; competitions: Encuentro[]; groupings?: { grouping: { slug: string }; competitions: Encuentro[] }[] }

const FASES: [RegExp, string][] = [[/^HT$|Halftime/i, "Descanso"], [/^FT$|^Final$/i, "Final"], [/^AET$/i, "Final (prórroga)"], [/^End of (\d)\w+$/i, "Fin del $1.º"], [/^(.*) - (\d)\w+$/, "$2.º, $1"], [/OT/, "prórroga"], [/Postponed/i, "Aplazado"], [/Cancell?ed/i, "Cancelado"]];
const reloj = (t: string) => { const f = FASES.find(([r]) => r.test(t)); return f ? t.replace(...f) : t; };
function canales(c: Encuentro): Canal[] {
  const xs = new Map<string, Canal>();
  for (const b of c.geoBroadcasts ?? []) {
    const n = b.media?.shortName, local = b.market?.type !== "National";
    if (n && !/radio/i.test(b.type?.shortName ?? "") && (!xs.has(n) || !local)) xs.set(n, { n, local });
  }
  return [...xs.values()].sort((a, b) => Number(a.local) - Number(b.local));
}
function leer(dep: DeportePick, c: Encuentro, id: string, liga: string): EnDirecto | null {
  const [h, a] = ["home", "away"].map((x) => c.competitors.find((y) => y.homeAway === x)), s = c.status.type;
  if (!h || !a || +h.id <= 0 || +a.id <= 0) return null;
  const tenis = dep === "tenis", tantos = (x: Lado) => (tenis ? (x.linescores ?? []).filter((y) => y.winner).length : Number(x.score) || 0), nombre = (x: Lado) => (x.team ?? x.athlete)?.displayName ?? "";
  // En fútbol solo se da por bueno lo que acaba en los 90 minutos: así se liquidan las apuestas.
  const vale = s.state === "post" && (dep === "futbol" ? s.name === "STATUS_FULL_TIME" : /FINAL/.test(s.name));
  return {
    id: `${dep}-${id}`, espn: id, dep, liga, fecha: c.date, l: nombre(h), v: nombre(a), esc: [h, a].map((x) => (x.team?.logo ?? x.athlete?.flag?.href)?.split("/teamlogos/")[1]),
    estado: s.state === "in" ? "vivo" : s.state === "pre" ? "previo" : /FINAL|FULL_TIME/.test(s.name) ? "fin" : "otro", reloj: reloj(s.shortDetail), g: [tantos(h), tantos(a)], vale,
    tv: canales(c), sets: tenis ? [h, a].map((x) => (x.linescores ?? []).map((y) => String(y.value ?? ""))) : undefined,
  };
}

interface Foto { partidos: Map<string, EnDirecto>; hora: number | null; error: boolean }
let foto: Foto = { partidos: new Map(), hora: null, error: false };
const oyentes = new Set<() => void>();
let pidiendo = false, pendientes: DeportePick[] = [];

/** Jornada de ESPN (AAAAMMDD) a la que pertenece un instante. */
export const este = (t: number) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "America/New_York" }).replaceAll("-", "");
async function refrescar(deportes: DeportePick[]) {
  if (!deportes.length) return;
  // Lo que se pida a mitad de una consulta se hace al acabarla, sin esperar a la siguiente ronda.
  if (pidiendo) { pendientes = [...new Set([...pendientes, ...deportes])]; return; }
  pidiendo = true;
  // La jornada de ESPN va con la hora de Nueva York; de madrugada aún puede haber partidos de la anterior.
  const dias = [...new Set([este(Date.now() - 5 * 3600e3), este(Date.now())])], partidos = new Map(foto.partidos);
  const pedidos = deportes.flatMap((dep) => RUTA[dep].flatMap((ruta) => dias.map(async (d) => {
    const r = await fetch(`${API}/${ruta}/scoreboard?dates=${d}&limit=500${dep === "college" ? "&groups=80" : ""}`);
    if (!r.ok) throw new Error();
    for (const e of ((await r.json()) as { events?: Evento[] }).events ?? []) {
      const xs = dep === "tenis"
        ? (e.groupings ?? []).filter((g) => /^(mens|womens)-singles$/.test(g.grouping.slug)).flatMap((g) => g.competitions.map((c) => leer(dep, c, `${g.grouping.slug[0]}${e.id}-${c.id}`, e.name)))
        : [leer(dep, e.competitions[0], e.id, LIGA[dep] ?? e.competitions[0].altGameNote?.split(",")[0] ?? "")];
      for (const x of xs) if (x && dias.includes(este(new Date(x.fecha).getTime()))) partidos.set(x.id, x);
    }
  })));
  const res = await Promise.allSettled(pedidos), bien = res.some((x) => x.status === "fulfilled");
  foto = { partidos, hora: bien ? Date.now() : foto.hora, error: !bien };
  pidiendo = false;
  oyentes.forEach((f) => f());
  const quedan = pendientes.filter((d) => !deportes.includes(d));
  pendientes = [];
  void refrescar(quedan);
}
const suscribir = (f: () => void) => { oyentes.add(f); return () => { oyentes.delete(f); }; };
export const DEPORTES_VIVO = Object.keys(RUTA) as DeportePick[];
/** Marcador de hoy de esos deportes, renovado cada 45 segundos mientras la página está a la vista. */
export function useDirecto(deportes: DeportePick[]) {
  const clave = deportes.join();
  useEffect(() => {
    const pedir = () => { if (!document.hidden) void refrescar(clave ? (clave.split(",") as DeportePick[]) : []); };
    pedir();
    const cada = setInterval(pedir, 45e3);
    document.addEventListener("visibilitychange", pedir);
    return () => { clearInterval(cada); document.removeEventListener("visibilitychange", pedir); };
  }, [clave]);
  return useSyncExternalStore(suscribir, () => foto);
}

/* ---------- Estadísticas de un partido ---------- */
/** Medias de la temporada, que es lo que da ESPN antes de empezar. */
const MEDIAS: Record<string, string> = {
  avgPoints: "Puntos por partido", avgPointsAgainst: "Puntos en contra", avgRebounds: "Rebotes", avgAssists: "Asistencias", avgTotalTurnovers: "Pérdidas", fieldGoalPct: "Tiros de campo (%)", threePointFieldGoalPct: "Triples (%)",
  totalPointsPerGame: "Puntos por partido", totalPointsPerGameAllowed: "Puntos en contra", yardsPerGame: "Yardas por partido", yardsPerGameAllowed: "Yardas en contra", passingYardsPerGame: "Yardas de pase", rushingYardsPerGame: "Yardas de carrera",
  avgGoals: "Goles por partido", avgGoalsAgainst: "Goles en contra", avgShots: "Tiros por partido", avgShotsAgainst: "Tiros en contra", powerPlayPct: "Superioridad (%)", penaltyKillPct: "Inferioridad (%)", totalGoals: "Goles", goalsConceded: "Goles en contra",
};
/** Telemetría de cada deporte. Con «a/b» se juntan dos datos de ESPN; lo que ESPN no dé de un partido, no sale. */
type Bloque = [titulo: string, datos: [clave: string, nombre: string][]];
const YARDAS: Bloque[] = [
  ["Ataque", [["totalYards", "Yardas totales"], ["netPassingYards", "Yardas de pase"], ["rushingYards", "Yardas de carrera"], ["completionAttempts", "Pases completados"], ["yardsPerPass", "Yardas por pase"], ["yardsPerRushAttempt", "Yardas por carrera"]]],
  ["Control", [["possessionTime", "Tiempo de posesión"], ["firstDowns", "Primeros downs"], ["thirdDownEff", "Terceros downs convertidos"], ["fourthDownEff", "Cuartos downs convertidos"], ["redZoneAttempts", "Llegadas a la zona roja"]]],
  ["Errores", [["turnovers", "Balones perdidos"], ["interceptions", "Intercepciones sufridas"], ["fumblesLost", "Fumbles perdidos"], ["sacksYardsLost", "Sacks recibidos y yardas"], ["totalPenaltiesYards", "Castigos y yardas"]]],
];
const TELEMETRIA: Partial<Record<DeportePick, Bloque[]>> = {
  futbol: [
    ["Control", [["possessionPct", "Posesión (%)"], ["accuratePasses/totalPasses", "Pases buenos"], ["wonCorners", "Córners"], ["accurateCrosses/totalCrosses", "Centros buenos"]]],
    ["Peligro", [["totalShots", "Remates"], ["shotsOnTarget", "Remates a puerta"], ["saves", "Paradas del portero"], ["offsides", "Fueras de juego"]]],
    ["Defensa y disciplina", [["effectiveTackles/totalTackles", "Entradas ganadas"], ["interceptions", "Intercepciones"], ["effectiveClearance", "Despejes"], ["foulsCommitted", "Faltas"], ["yellowCards", "Amarillas"], ["redCards", "Rojas"]]],
  ],
  nba: [
    ["Tiro", [["fieldGoalsMade-fieldGoalsAttempted", "Tiros de campo"], ["threePointFieldGoalsMade-threePointFieldGoalsAttempted", "Triples"], ["freeThrowsMade-freeThrowsAttempted", "Tiros libres"], ["pointsInPaint", "Puntos en la zona"], ["fastBreakPoints", "Puntos al contraataque"]]],
    ["Juego", [["totalRebounds", "Rebotes"], ["offensiveRebounds", "Rebotes en ataque"], ["assists", "Asistencias"], ["steals", "Robos"], ["blocks", "Tapones"]]],
    ["Errores y ritmo", [["totalTurnovers", "Pérdidas"], ["fouls", "Faltas"], ["largestLead", "Mayor ventaja"]]],
  ],
  hockey: [
    ["Peligro", [["shotsTotal", "Tiros"], ["powerPlayGoals/powerPlayOpportunities", "Goles en superioridad"], ["shortHandedGoals", "Goles en inferioridad"]]],
    ["Control", [["faceoffPercent", "Saques neutrales ganados (%)"], ["takeaways", "Discos robados"], ["giveaways", "Discos regalados"]]],
    ["Contacto y disciplina", [["hits", "Cargas"], ["blockedShots", "Tiros bloqueados"], ["penalties", "Sanciones"], ["penaltyMinutes", "Minutos de sanción"]]],
  ],
  nfl: YARDAS, college: YARDAS,
};
/** Peso de un dato en su barra: «25-37» es un acierto de 25 en 37, «24:45» son minutos y «6-48», los castigos, cuenta el primero. */
const peso = (clave: string, x: string) => {
  const [a, b] = x.split(/[-/:]/).map(Number);
  return !Number.isFinite(b) ? a || 0 : x.includes(":") ? a + b / 60 : /Yards/.test(clave) ? a : b ? a / b : 0;
};
export interface Dato { n: string; l: string; v: string; parte: number }
export interface Ultimo { fecha: string; rival: string; marcador: string; r: "G" | "E" | "P"; fuera: boolean }
/** Todo lo que ESPN cuenta de un partido: antes, durante y después. */
export interface Ficha {
  hora: number; jugado: boolean; datos: { titulo: string; datos: Dato[] }[]; ultimos: [Ultimo[], Ultimo[]];
  partido: Pick<EnDirecto, "fecha" | "liga" | "l" | "v" | "esc" | "estado" | "reloj" | "g"> & { nota?: string } | null;
  parciales: string[][]; ahora: [number, number] | null; odds?: OddsEspn; jugadas: { t: string; cuando: string; g?: string }[];
  lideres: { que: string; quien: string; cuanto: string }[][]; bajas: { quien: string; estado: string; motivo: string }[][];
}
interface Jugada { id?: string; text?: string; scoringPlay?: boolean; scoreValue?: number; type?: { type?: string }; clock?: { displayValue?: string }; period?: { number?: number }; homeScore?: number; awayScore?: number }
interface Resumen {
  header?: { gameNote?: string; league?: { name?: string }; competitions: { date: string; status: { type: { state: string; name: string; shortDetail: string } }; competitors: { homeAway: string; score?: string; linescores?: { displayValue?: string }[]; team: { id: string; displayName: string; logos?: { href: string }[] } }[] }[] };
  boxscore?: { teams?: { homeAway?: string; team: { id: string }; statistics?: { name: string; displayValue: string }[] }[] };
  lastFiveGames?: { team: { id: string }; events?: { gameDate: string; homeTeamId: string; homeTeamScore: string; awayTeamScore: string; gameResult: string; opponent: { id: string; displayName: string } }[] }[];
  winprobability?: { homeWinPercentage: number }[]; pickcenter?: (OddsEspn | null)[]; plays?: Jugada[]; scoringPlays?: Jugada[]; keyEvents?: Jugada[];
  leaders?: { team?: { id: string }; leaders?: { name: string; displayName: string; leaders?: { displayValue: string; athlete?: { displayName: string } }[] }[] }[];
  injuries?: { team?: { id: string }; injuries?: { status?: string; athlete?: { displayName: string }; details?: { type?: string } }[] }[];
}
const ESTADO_BAJA: Record<string, string> = { Questionable: "Duda", Doubtful: "Muy dudoso", Out: "Fuera", "Injured Reserve": "Reserva lesionada", "Day-To-Day": "Día a día", "Al día": "Día a día" };
const LIDERES: Record<string, string> = { points: "Puntos", assists: "Asistencias", rebounds: "Rebotes", goals: "Goles", passingYards: "Yardas de pase", rushingYards: "Yardas de carrera", receivingYards: "Yardas de recepción" };
/** ESPN escribe las canastas y los goles de hockey en inglés, y la traducción llega minutos después. */
function enEspanol(dep: DeportePick, x: Jugada) {
  const t = x.text!;
  if (dep === "nba") {
    const m = /^(.+?) makes (.+?)(?: \((.+?) assists\))?$/.exec(t);
    return m ? `${m[1]}, ${/free throw/.test(m[2]) ? "tiro libre" : x.scoreValue === 3 ? "triple" : /dunk/.test(m[2]) ? "mate" : /layup/.test(m[2]) ? "bandeja" : "canasta de dos"}${m[3] ? `, asistencia de ${m[3]}` : ""}` : t;
  }
  const m = dep === "hockey" && /^(.+?) Goal \((\d+)\)[^,]*(?:, assists?: (.+))?$/i.exec(t);
  return m ? `Gol de ${m[1]}, el ${m[2]}.º de la temporada${m[3] ? `. Asistencias: ${m[3].replace(/ \(\d+\)/g, "")}` : ""}` : t;
}
export async function ficha(dep: DeportePick, espn: string): Promise<Ficha> {
  // La versión en español va minutos por detrás, cuotas incluidas: de ella solo se cogen los textos.
  const pedir = async (idioma: string) => { const r = await fetch(`${API}/${RUTA[dep][0]}/summary?event=${espn}${idioma}`); if (!r.ok) throw new Error(); return (await r.json()) as Resumen; };
  const [s, es] = await Promise.all([pedir(""), pedir("&lang=es&region=us").catch((): Resumen => ({}))]);
  const traducidas = new Map((dep === "futbol" ? es.keyEvents ?? [] : []).map((x) => [x.id, x.text]));
  const [h, a] = ["home", "away"].map((x) => s.boxscore?.teams?.find((t) => t.homeAway === x)), jugado = s.header?.competitions[0].status.type.state !== "pre";
  const [local, visita] = [h, a].map((t) => new Map((t?.statistics ?? []).map((x) => [x.name, x.displayValue])));
  const dato = ([clave, n]: [string, string]): Dato[] => {
    const partes = clave.split("/"), [x, y] = [local, visita].map((m) => (partes.every((p) => m.has(p)) ? partes.map((p) => m.get(p)).join("/") : null));
    if (x == null || y == null) return [];
    const [p, q] = [peso(clave, x), peso(clave, y)];
    return [{ n, l: x.replace(".", ","), v: y.replace(".", ","), parte: p + q ? (100 * p) / (p + q) : 50 }];
  };
  const datos = (jugado ? TELEMETRIA[dep] ?? [] : [["Esta temporada", Object.entries(MEDIAS)] as Bloque]).map(([titulo, xs]) => ({ titulo, datos: xs.flatMap(dato) })).filter((x) => x.datos.length > 0);
  const de = (id?: string): Ultimo[] => (s.lastFiveGames?.find((x) => x.team.id === id)?.events ?? []).map((e): Ultimo => ({
    fecha: e.gameDate, rival: e.opponent.displayName, fuera: e.homeTeamId === e.opponent.id, r: /^[WG]/.test(e.gameResult) ? "G" : /^[LP]/.test(e.gameResult) ? "P" : "E", marcador: `${e.homeTeamScore}-${e.awayTeamScore}`,
  })).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const c = s.header?.competitions[0], [ch, ca] = ["home", "away"].map((x) => c?.competitors.find((y) => y.homeAway === x)), t = c?.status.type, dos = [ch?.team.id, ca?.team.id];
  const partido: Ficha["partido"] = c && ch && ca && t ? {
    fecha: c.date, liga: LIGA[dep] ?? es.header?.league?.name ?? s.header?.league?.name ?? "", nota: s.header?.gameNote, l: ch.team.displayName, v: ca.team.displayName, esc: [ch, ca].map((x) => x.team.logos?.[0]?.href.split("/teamlogos/")[1]), g: [Number(ch.score) || 0, Number(ca.score) || 0],
    estado: t.state === "in" ? "vivo" : t.state === "pre" ? "previo" : /FINAL|FULL_TIME/.test(t.name) ? "fin" : "otro",
    reloj: reloj(t.shortDetail),
  } : null;
  // Fútbol: goles, tarjetas y cambios. Fútbol americano: anotaciones. Baloncesto y hockey: canastas y goles.
  const jugadas = (dep === "futbol" ? (s.keyEvents ?? []).filter((x) => /goal|card|penalty|substitution/.test(x.type?.type ?? "")) : s.scoringPlays ?? (s.plays ?? []).filter((x) => x.scoringPlay)).filter((x) => x.text).slice(-8).reverse()
    .map((x) => ({ t: traducidas.get(x.id) ?? enEspanol(dep, x), cuando: dep === "futbol" ? x.clock?.displayValue ?? "" : `${x.period?.number ?? ""}.º, ${x.clock?.displayValue ?? ""}`, g: x.homeScore != null ? `${x.homeScore}-${x.awayScore}` : undefined }));
  const p = s.winprobability?.at(-1)?.homeWinPercentage;
  return {
    hora: Date.now(), jugado, datos, ultimos: [de(h?.team.id), de(a?.team.id)], partido, jugadas, ahora: p == null ? null : [p, 1 - p], odds: s.pickcenter?.find((x) => x?.moneyline) ?? undefined,
    parciales: [ch, ca].map((x) => (x?.linescores ?? []).map((y) => y.displayValue ?? "")),
    lideres: dos.map((id) => (s.leaders?.find((x) => x.team?.id === id)?.leaders ?? []).slice(0, 3).flatMap((x) => (x.leaders?.[0]?.athlete ? [{ que: LIDERES[x.name] ?? x.displayName, quien: x.leaders[0].athlete.displayName, cuanto: x.leaders[0].displayValue }] : []))),
    bajas: dos.map((id) => ((es.injuries ?? s.injuries)?.find((x) => x.team?.id === id)?.injuries ?? []).flatMap((x) => (x.athlete ? [{ quien: x.athlete.displayName, estado: ESTADO_BAJA[x.status ?? ""] ?? x.status ?? "", motivo: x.details?.type === "Atrás" ? "Espalda" : x.details?.type ?? "" }] : []))),
  };
}
/** Ficha completa del partido en ESPN. El tenis no tiene una por partido: va a su marcador. */
export const enlaceEspn = (dep: DeportePick, id: string) => dep === "tenis" ? "https://www.espn.com/tennis/scoreboard" : dep === "futbol" ? `https://www.espn.com/soccer/match/_/gameId/${id}`
  : `https://www.espn.com/${{ nfl: "nfl", college: "college-football", nba: "nba", hockey: "nhl" }[dep]}/game/_/gameId/${id}`;
