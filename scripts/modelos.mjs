// Los dos modelos propios: goles esperados en fútbol y Elo en tenis. Aprenden partido a partido, así que
// basta guardar su estado (scripts/estado/*.json) y cada pronóstico usa solo lo que se sabía antes.
// Los ajustes se eligieron con partidos de 2025 y se comprobaron con los 12 meses siguientes.

/** Ligas de ESPN que se siguen: solo las que tienen partidos de sobra para aprender. */
export const LIGAS = {
  700: "Premier League", 3914: "Championship", 3915: "League One", 3916: "League Two", 3917: "National League", 8097: "Superliga femenina inglesa",
  740: "LaLiga", 3921: "LaLiga 2", 20956: "Liga F", 730: "Serie A", 3931: "Serie B italiana", 720: "Bundesliga", 3927: "2. Bundesliga", 710: "Ligue 1", 3926: "Ligue 2", 20955: "Liga femenina francesa",
  715: "Liga Portugal", 725: "Eredivisie", 3933: "Eerste Divisie", 19945: "Eredivisie femenina", 3901: "Liga belga", 3946: "Superliga turca", 3955: "Superliga griega", 735: "Premiership escocesa", 3940: "Championship escocesa",
  3907: "Bundesliga austriaca", 3913: "Superliga danesa", 3945: "Allsvenskan", 3960: "Eliteserien", 3939: "Liga rusa",
  775: "Champions League", 776: "Europa League", 20296: "Conference League",
  770: "MLS", 4002: "USL Championship", 19915: "USL League One", 8301: "NWSL", 23633: "Superliga USL femenina", 760: "Liga MX", 3932: "Expansión MX",
  3928: "Liga de Guatemala", 3943: "Liga de El Salvador", 3929: "Liga de Honduras", 4005: "Liga de Costa Rica",
  745: "Liga argentina", 3903: "Primera Nacional", 3904: "Primera B argentina", 630: "Brasileirão", 4007: "Brasileirão B", 650: "Liga colombiana", 670: "Liga 1 de Perú", 660: "LigaPro Ecuador", 680: "Liga uruguaya",
  3934: "Liga paraguaya", 620: "Liga boliviana", 640: "Liga chilena", 3949: "Liga venezolana",
  21231: "Liga saudí", 750: "J1 League", 8376: "Superliga china", 3906: "A-League", 18992: "A-League femenina", 3937: "Liga sudafricana", 8316: "Superliga india", 18505: "Liga india",
};
const DIA = 864e5;

/* ---------- Fútbol: ataque y defensa de cada equipo, en logaritmos ---------- */
const F = { inicio: 0.04, fin: 0.02, tau: 10, liga: 0.004, parada: 0.75, escala: 1.1, minimo: 10 };
export const estadoVacio = () => ({ hechos: [], equipos: {}, ligas: {} });
const tope = (x) => Math.max(-2.5, Math.min(2.5, x)); // una goleada no enseña más que un 3-0

function equipo(e, id, f) {
  const t = (e.equipos[id] ??= { a: 0, d: 0, n: 0, u: f, r: "" });
  if (new Date(f) - new Date(t.u) > 45 * DIA) { t.a *= F.parada; t.d *= F.parada; t.u = f; } // tras un parón largo, más cerca de la media
  return t;
}
const golesDe = (g, H, A, neutral) => { const c = neutral ? 0 : g.h / 2; return [Math.exp(g.mu + c + F.escala * (H.a - A.d)), Math.exp(g.mu - c + F.escala * (A.a - H.d))]; };

/** Goles esperados, o null si algún equipo no ha jugado bastante. m: { f, lg, h, a, neutral } */
export function predecirFutbol(e, m) {
  const g = e.ligas[m.lg], [H, A] = [m.h, m.a].map((id) => equipo(e, id, m.f));
  if (!g || H.n < F.minimo || A.n < F.minimo) return null;
  return { g: golesDe(g, H, A, m.neutral), forma: [H.r, A.r] };
}
/** Aprende de un partido terminado. m además lleva g: [goles local, goles visitante]. */
export function aprenderFutbol(e, m) {
  const g = (e.ligas[m.lg] ??= { mu: Math.log(1.3), h: 0.22, n: 0 }), [H, A] = [m.h, m.a].map((id) => equipo(e, id, m.f));
  const [gl, gv] = golesDe(g, H, A, m.neutral), el = tope(m.g[0] - gl), ev = tope(m.g[1] - gv);
  const k = (t) => F.fin + (F.inicio - F.fin) * Math.exp(-t.n / F.tau), kh = k(H), ka = k(A), kl = Math.max(F.liga, 0.5 / (++g.n + 20));
  H.a += kh * el; A.d -= ka * el; A.a += ka * ev; H.d -= kh * ev;
  g.mu += (kl * (el + ev)) / 2.7;
  if (!m.neutral) g.h += (kl * (el - ev)) / 1.35;
  const letra = (x) => (x > 0 ? "G" : x < 0 ? "P" : "E"), dif = m.g[0] - m.g[1];
  H.r = (H.r + letra(dif)).slice(-5); A.r = (A.r + letra(-dif)).slice(-5);
  for (const t of [H, A]) { t.n++; t.u = m.f; }
}

/* ---------- Tenis: Elo por circuito ---------- */
const T = { K: 140, o: 5, e: 0.35, s: 450, minimo: 10 };
function jugador(e, id, f) {
  const t = (e.equipos[id] ??= { e: 1500, n: 0, u: f, r: "" });
  if (new Date(f) - new Date(t.u) > 90 * DIA) { t.e += (1500 - t.e) * 0.05; t.u = f; }
  return t;
}
/** m: { f, c: "m" | "w", h, a } */
export function predecirTenis(e, m) {
  const [H, A] = [m.h, m.a].map((id) => jugador(e, m.c + id, m.f));
  return H.n < T.minimo || A.n < T.minimo ? null : { p: 1 / (1 + 10 ** ((A.e - H.e) / T.s)), forma: [H.r, A.r], elo: [Math.round(H.e), Math.round(A.e)] };
}
export function aprenderTenis(e, m) {
  const [H, A] = [m.h, m.a].map((id) => jugador(e, m.c + id, m.f)), gana = m.g[0] > m.g[1] ? 1 : 0;
  const d = gana - 1 / (1 + 10 ** ((A.e - H.e) / T.s)), k = (t) => T.K / (t.n + T.o) ** T.e, kh = k(H), ka = k(A);
  H.e += kh * d; A.e -= ka * d;
  H.r = (H.r + (gana ? "G" : "P")).slice(-5); A.r = (A.r + (gana ? "P" : "G")).slice(-5);
  for (const t of [H, A]) { t.n++; t.u = m.f; }
}

/** Texto compacto del estado, sin quien lleva más de año y medio sin jugar. */
export function guardarEstado(e, hoy) {
  const red = (o) => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, typeof v === "number" ? +v.toFixed(4) : v]));
  const vivos = Object.entries(e.equipos).filter(([, t]) => hoy - new Date(t.u) < 550 * DIA).map(([k, t]) => [k, red(t)]);
  return JSON.stringify({ hechos: e.hechos, ligas: Object.fromEntries(Object.entries(e.ligas).map(([k, v]) => [k, red(v)])), equipos: Object.fromEntries(vivos) });
}
