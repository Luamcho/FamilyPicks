// Lo que comparten actualizar-datos.mjs y pasados.mjs.
export const MIN_PARTIDOS = 10; // con menos partidos jugados en la temporada el cálculo no está comprobado
export const UN_ANO = 365 * 864e5;
/** Siglas de ESPN que no coinciden con las de PBP Stats, MoneyPuck y nfelo. */
export const ALIAS = {
  nba: { GS: "GSW", NO: "NOP", NY: "NYK", SA: "SAS", UTAH: "UTA", WSH: "WAS" },
  hockey: { LA: "LAK", NJ: "NJD", SJ: "SJS", TB: "TBL", UTAH: "UTA" },
  nfl: { WSH: "WAS" },
  college: {},
};
export const diaEste = (f) => new Date(f).toLocaleDateString("sv-SE", { timeZone: "America/New_York" });
/** Cuota americana -> decimal; undefined si no es una cuota. */
export const decimal = (a) => (Math.abs(a) >= 100 ? +(a > 0 ? 1 + a / 100 : 1 - 100 / a).toFixed(3) : undefined);

/* ---------- College: solo cuentan los partidos entre equipos de primera división (FBS) ---------- */
export const temporadaCollege = (d) => (d.getMonth() < 7 ? d.getFullYear() - 1 : d.getFullYear());
export const FBS = "&groups=80&limit=500"; // sin esto ESPN solo da los partidos del top 25
export const URL_FPI = (t) => `https://site.web.api.espn.com/apis/fitt/v3/sports/football/college-football/powerindex?season=${t}&limit=300`;
/** Pronóstico de ESPN para el local y cuándo se calculó. */
export async function pronosticoFpi(id, pedir) {
  const j = await pedir(`https://sports.core.api.espn.com/v2/sports/football/leagues/college-football/events/${id}/competitions/${id}/predictor`);
  const v = j?.homeTeam?.statistics?.find((x) => x.name === "gameProjection")?.value;
  return v == null ? null : { p: v / 100, hecho: new Date(j.lastModified) };
}
