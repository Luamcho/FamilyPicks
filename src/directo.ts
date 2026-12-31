import { useEffect, useSyncExternalStore } from "react";
import type { DeportePick } from "./tipos";

/** Un partido de hoy tal como lo cuenta ESPN en este momento. id coincide con el de pronosticos.json. */
export interface EnDirecto {
  id: string; espn: string; dep: DeportePick; liga: string; fecha: string; l: string; v: string; esc: (string | undefined)[];
  estado: "previo" | "vivo" | "fin" | "otro"; reloj: string; g: [number, number]; vale: boolean; tv: string[]; enlace?: string;
}
export const RUTA: Record<DeportePick, string[]> = {
  futbol: ["soccer/all"], tenis: ["tennis/atp", "tennis/wta"], nba: ["basketball/nba"], nfl: ["football/nfl"], college: ["football/college-football"], hockey: ["hockey/nhl"],
};
const LIGA: Partial<Record<DeportePick, string>> = { nba: "NBA", nfl: "NFL", college: "NCAA", hockey: "NHL" };
const API = "https://site.api.espn.com/apis/site/v2/sports";

/* La respuesta de ESPN no tiene tipos publicados: solo se declara lo que se lee. */
interface Lado { id: string; homeAway: string; score?: string; winner?: boolean; linescores?: { winner?: boolean }[]; team?: { displayName: string; logo?: string }; athlete?: { displayName: string; flag?: { href: string } } }
interface Encuentro { id: string; date: string; altGameNote?: string; status: { type: { state: string; name: string; shortDetail: string }; displayClock?: string }; competitors: Lado[]; broadcasts?: { names: string[] }[] }
interface Evento { id: string; name: string; links?: { href: string }[]; competitions: Encuentro[]; groupings?: { grouping: { slug: string }; competitions: Encuentro[] }[] }

const FASES: [RegExp, string][] = [[/^HT$|Halftime/i, "Descanso"], [/^FT$|^Final$/i, "Final"], [/^AET$/i, "Final (prórroga)"], [/^End of (\d)\w+$/i, "Fin del $1.º"], [/^(.*) - (\d)\w+$/, "$2.º, $1"], [/OT/, "prórroga"], [/Postponed/i, "Aplazado"], [/Cancell?ed/i, "Cancelado"]];
const reloj = (t: string) => { const f = FASES.find(([r]) => r.test(t)); return f ? t.replace(...f) : t; };
function leer(dep: DeportePick, e: Evento, c: Encuentro, id: string, liga: string): EnDirecto | null {
  const [h, a] = ["home", "away"].map((x) => c.competitors.find((y) => y.homeAway === x)), s = c.status.type;
  if (!h || !a || +h.id <= 0 || +a.id <= 0) return null;
  const tenis = dep === "tenis", tantos = (x: Lado) => (tenis ? (x.linescores ?? []).filter((y) => y.winner).length : Number(x.score) || 0), nombre = (x: Lado) => (x.team ?? x.athlete)?.displayName ?? "";
  // En fútbol solo se da por bueno lo que acaba en los 90 minutos: así se liquidan las apuestas.
  const vale = s.state === "post" && (dep === "futbol" ? s.name === "STATUS_FULL_TIME" : /FINAL/.test(s.name));
  return {
    id: `${dep}-${id}`, espn: id, dep, liga, fecha: c.date, l: nombre(h), v: nombre(a), esc: [h, a].map((x) => (x.team?.logo ?? x.athlete?.flag?.href)?.split("/teamlogos/")[1]),
    estado: s.state === "in" ? "vivo" : s.state === "pre" ? "previo" : /FINAL|FULL_TIME/.test(s.name) ? "fin" : "otro", reloj: reloj(s.shortDetail), g: [tantos(h), tantos(a)], vale,
    tv: [...new Set((c.broadcasts ?? []).flatMap((b) => b.names))], enlace: e.links?.[0]?.href,
  };
}

interface Foto { partidos: Map<string, EnDirecto>; hora: number | null; error: boolean }
let foto: Foto = { partidos: new Map(), hora: null, error: false };
const oyentes = new Set<() => void>();
let pidiendo = false, pendientes: DeportePick[] = [];

const este = (t: number) => new Date(t).toLocaleDateString("sv-SE", { timeZone: "America/New_York" }).replaceAll("-", "");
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
        ? (e.groupings ?? []).filter((g) => /^(mens|womens)-singles$/.test(g.grouping.slug)).flatMap((g) => g.competitions.map((c) => leer(dep, e, c, `${g.grouping.slug[0]}${e.id}-${c.id}`, e.name)))
        : [leer(dep, e, e.competitions[0], e.id, LIGA[dep] ?? e.competitions[0].altGameNote?.split(",")[0] ?? "")];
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
const NOMBRES: Record<string, string> = {
  possessionPct: "Posesión (%)", totalShots: "Tiros", shotsOnTarget: "Tiros a puerta", wonCorners: "Córners", foulsCommitted: "Faltas", yellowCards: "Amarillas", redCards: "Rojas", offsides: "Fueras de juego", saves: "Paradas",
  fieldGoalPct: "Tiros de campo (%)", threePointFieldGoalPct: "Triples (%)", freeThrowPct: "Tiros libres (%)", totalRebounds: "Rebotes", assists: "Asistencias", steals: "Robos", blocks: "Tapones", totalTurnovers: "Pérdidas", pointsInPaint: "Puntos en la zona",
  avgPoints: "Puntos por partido", avgPointsAgainst: "Puntos en contra", avgRebounds: "Rebotes", avgAssists: "Asistencias", avgTotalTurnovers: "Pérdidas",
  firstDowns: "Primeros downs", totalYards: "Yardas totales", netPassingYards: "Yardas de pase", rushingYards: "Yardas de carrera", turnovers: "Balones perdidos", possessionTime: "Posesión", thirdDownEff: "Terceros downs",
  totalPointsPerGame: "Puntos por partido", totalPointsPerGameAllowed: "Puntos en contra", yardsPerGame: "Yardas por partido", yardsPerGameAllowed: "Yardas en contra", passingYardsPerGame: "Yardas de pase", rushingYardsPerGame: "Yardas de carrera",
  shotsTotal: "Tiros", hits: "Cargas", blockedShots: "Tiros bloqueados", faceoffPercent: "Saques neutrales (%)", powerPlayGoals: "Goles en superioridad", penaltyMinutes: "Minutos de sanción", takeaways: "Robos de disco",
  avgGoals: "Goles por partido", avgGoalsAgainst: "Goles en contra", avgShots: "Tiros por partido", avgShotsAgainst: "Tiros en contra", powerPlayPct: "Superioridad (%)", penaltyKillPct: "Inferioridad (%)", totalGoals: "Goles", goalsConceded: "Goles en contra",
};
export interface Ultimo { fecha: string; rival: string; marcador: string; r: "G" | "E" | "P"; fuera: boolean }
export interface Ficha { jugado: boolean; datos: [nombre: string, local: string, visitante: string][]; ultimos: [Ultimo[], Ultimo[]] }
interface Resumen {
  header?: { competitions: { status: { type: { state: string } } }[] };
  boxscore?: { teams?: { homeAway?: string; team: { id: string }; statistics?: { name: string; displayValue: string }[] }[] };
  lastFiveGames?: { team: { id: string }; events?: { gameDate: string; homeTeamId: string; homeTeamScore: string; awayTeamScore: string; gameResult: string; opponent: { id: string; displayName: string } }[] }[];
}
export async function ficha(dep: DeportePick, espn: string): Promise<Ficha> {
  const r = await fetch(`${API}/${RUTA[dep][0]}/summary?event=${espn}`);
  if (!r.ok) throw new Error();
  const s = (await r.json()) as Resumen, [h, a] = ["home", "away"].map((x) => s.boxscore?.teams?.find((t) => t.homeAway === x)), jugado = s.header?.competitions[0].status.type.state !== "pre";
  const vis = new Map((a?.statistics ?? []).map((x) => [x.name, x.displayValue])), vistos = new Set<string>();
  const datos = (h?.statistics ?? []).flatMap((x): Ficha["datos"] => {
    if (!NOMBRES[x.name] || !vis.has(x.name) || vistos.has(x.name)) return [];
    vistos.add(x.name);
    return [[NOMBRES[x.name], x.displayValue.replace(".", ","), vis.get(x.name)!.replace(".", ",")]];
  });
  const de = (id?: string): Ultimo[] => (s.lastFiveGames?.find((x) => x.team.id === id)?.events ?? []).map((e): Ultimo => ({
    fecha: e.gameDate, rival: e.opponent.displayName, fuera: e.homeTeamId === e.opponent.id, r: e.gameResult === "W" ? "G" : e.gameResult === "L" ? "P" : "E", marcador: `${e.homeTeamScore}-${e.awayTeamScore}`,
  })).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return { jugado, datos, ultimos: [de(h?.team.id), de(a?.team.id)] };
}
/** Página del partido en ESPN; el tenis no tiene. */
export const enlaceEspn = (dep: DeportePick, id: string) => (dep === "tenis" ? undefined : dep === "futbol" ? `https://www.espn.com/soccer/match/_/gameId/${id}` : `https://www.espn.com/${{ nfl: "nfl", college: "college-football", nba: "nba", hockey: "nhl" }[dep]}/game/_/gameId/${id}`);
