// Lo que comparten actualizar-datos.mjs y pasados.mjs.
export const MIN_PARTIDOS = 10; // con menos partidos jugados en la temporada el cálculo no está comprobado
export const UN_ANO = 365 * 864e5;
/** Siglas de ESPN que no coinciden con las de PBP Stats, MoneyPuck y nfelo. */
export const ALIAS = {
  nba: { GS: "GSW", NO: "NOP", NY: "NYK", SA: "SAS", UTAH: "UTA", WSH: "WAS" },
  hockey: { LA: "LAK", NJ: "NJD", SJ: "SJS", TB: "TBL", UTAH: "UTA" },
  nfl: { WSH: "WAS" },
};
export const diaEste = (f) => new Date(f).toLocaleDateString("sv-SE", { timeZone: "America/New_York" });
/** Cuota americana -> decimal; undefined si no es una cuota. */
export const decimal = (a) => (Math.abs(a) >= 100 ? +(a > 0 ? 1 + a / 100 : 1 - 100 / a).toFixed(3) : undefined);
