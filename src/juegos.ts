import { MINIMO, SEGURO, acierta, elegir, opcionesDos, opcionesFutbol, opcionesTenis, valor, type Opcion } from "./calculo";
import { num, pct } from "./comunes";
import type { EnDirecto } from "./directo";
import type { FilaHistorial, Juego, Pasados } from "./tipos";

const hechas = new WeakMap<Juego, Opcion[]>();
/** Todas las apuestas calculadas de un partido, con la cuota real donde la hay. */
export function opcionesDe(j: Juego): Opcion[] {
  let o = hechas.get(j);
  if (!o) {
    o = (j.dep === "futbol" ? opcionesFutbol(...j.g!) : j.dep === "tenis" ? opcionesTenis(j.p[0], j.sets ?? 3) : opcionesDos(j.dep, j.p[0])).map((x) => ({ ...x, cuota: j.q?.[x.cod] }));
    hechas.set(j, o);
  }
  return o;
}
export const opcion = (j: Juego, cod: string) => opcionesDe(j).find((o) => o.cod === cod);
export const pickDe = (j: Juego) => elegir(opcionesDe(j), j.dep === "futbol");
export const firme = (o: Opcion) => o.p >= MINIMO;
export const seguro = (o: Opcion) => o.p >= SEGURO;

const resultado = (o: Opcion) => o.familia === "ganador" || o.familia === "doble";
/** La mejor alternativa de otro tipo: si el pick es de goles, una de resultado, y al revés. */
export function alternativas(j: Juego, cod: string): Opcion[] {
  const pick = opcion(j, cod)!;
  return opcionesDe(j).filter((o) => o.cod !== cod && o.cod !== "X" && o.p >= 0.5 && o.p <= 0.9).sort((a, b) => Number(resultado(a) === resultado(pick)) - Number(resultado(b) === resultado(pick)) || b.p - a.p);
}

const linea = (x: string) => x.replace(".", ",").replace("-", "−");
export function texto(cod: string, l: string, v: string): string {
  const lado = cod[1] === "1" ? l : v;
  if (cod[0] === "H") return `${lado} ${linea(cod.slice(2))}`;
  if (cod[0] === "S") return `${lado} gana algún set`;
  if (cod[0] === "+") return `Más de ${linea(cod.slice(1))} goles`;
  if (cod[0] === "-") return `Menos de ${linea(cod.slice(1))} goles`;
  return { "1": `Gana ${l}`, "2": `Gana ${v}`, X: "Empate", "1X": `${l} gana o empata`, X2: `${v} gana o empata`, "12": "No hay empate", AM: "Ambos marcan", NM: "No marcan los dos" }[cod] ?? cod;
}
export const nombreMercado = (cod: string) => ({ "1": "Gana el local", "2": "Gana el visitante", "1X": "Local gana o empata", X2: "Visitante gana o empata" })[cod] ?? texto(cod, "", "");
export const partidoDe = (j: { l: string; v: string }) => `${j.l} – ${j.v}`;

/** El partido contado en dos o tres frases. */
export function lectura(j: Juego): string {
  const o = pickDe(j), [a, b] = [j.p[0], j.p.at(-1)!], fav = a >= b ? j.l : j.v, dif = Math.abs(a - b);
  const inicio = j.g ? `Se esperan ${num(j.g[0], 1)} goles de ${j.l} y ${num(j.g[1], 1)} de ${j.v}.` : `${fav} parte con un ${pct(Math.max(a, b))} de probabilidad.`;
  const medio = dif < 0.1 ? "Está muy igualado y no hay un favorito claro." : dif < 0.3 ? `${fav} es algo mejor, sin mucha distancia.` : `${fav} es claramente favorito.`;
  return `${inicio} ${medio}${firme(o) ? "" : " Ninguna apuesta llega al 65 %: mejor dejarlo pasar."}`;
}

/** Los deportes americanos guardan su historial con otra forma: aquí se iguala. */
export const filasDe = (d: Pasados, liga: string, igualados = false): FilaHistorial[] => d.partidos.flatMap((x) => {
  const p = Math.max(x.p, 1 - x.p);
  return p < MINIMO && !igualados ? [] : [{ id: x.id, f: x.f, lg: liga, l: d.nombres[x.l] ?? x.l, v: d.nombres[x.v] ?? x.v, c: x.p >= 0.5 ? "1" : "2", p, g: x.g, q: x.c, d: x.d }];
});
export const hora = (f: string) => new Date(f).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
export const dia = (f: string) => new Date(f).toLocaleDateString("es-ES", { weekday: "short", day: "numeric", month: "short" });
export const mismoDia = (f: string, mas = 0) => new Date(f).toDateString() === new Date(Date.now() + mas * 864e5).toDateString();

/** Lo que paga el mercado frente a lo justo. Menos de un 2 % arriba o abajo está dentro del error del cálculo. */
export function veredicto(j: Juego, o: Opcion): [clase: string, texto: string] {
  if (!o.cuota) return ["neutro", "Mírala en tu casa"];
  const ev = valor(o.p, o.cuota);
  if (ev < -0.02) return ["mal", "No compensa"];
  if (ev <= 0.02) return ["neutro", "Sin ventaja"];
  // El cálculo no sabe de bajas ni alineaciones: si la casa paga de más, suele ser por eso.
  return j.dep === "nfl" ? ["bien", "Compensa"] : ["ojo", "Mira las bajas"];
}

export interface Estado { fase: "previo" | "vivo" | "fin" | "otro"; reloj: string; g?: [number, number]; ok?: boolean }
/** En qué punto está un partido y, si ha terminado, si entró la apuesta. */
export function estadoDe(j: Juego, cod: string, vivo?: EnDirecto): Estado {
  if (vivo && vivo.estado !== "previo") return { fase: vivo.estado, reloj: vivo.reloj, g: vivo.estado === "otro" ? undefined : vivo.g, ok: vivo.vale ? acierta(cod, vivo.g) : undefined };
  return new Date(j.fecha).getTime() > Date.now() ? { fase: "previo", reloj: hora(j.fecha) } : { fase: "otro", reloj: "Ya ha empezado" };
}
/** Deportes con algún partido que pueda estar en juego ahora: solo de esos se pide el marcador. */
export const enMarcha = (js: Juego[]) => [...new Set(js.filter((j) => { const t = Date.now() - new Date(j.fecha).getTime(); return t > -6e5 && t < 864e5; }).map((j) => j.dep))];
