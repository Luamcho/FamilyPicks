import { useSyncExternalStore } from "react";

/** Selecciones de la combinada: una por partido, guardadas en este navegador. */
export interface Seleccion { id: string; cod: string }
export const TOPE = 8;
const CLAVE = "combinada", oyentes = new Set<() => void>();
function leer(): Seleccion[] {
  try { const x: unknown = JSON.parse(localStorage.getItem(CLAVE) ?? "[]"); return Array.isArray(x) ? x.filter((s) => typeof s?.id === "string" && typeof s?.cod === "string").slice(0, TOPE) : []; }
  catch { return []; }
}
let lista = leer();
export function poner(xs: Seleccion[]) {
  lista = xs.slice(0, TOPE);
  localStorage.setItem(CLAVE, JSON.stringify(lista));
  oyentes.forEach((f) => f());
}
export const quitar = (id: string) => poner(lista.filter((s) => s.id !== id));
/** Añade el partido, cambia su apuesta si ya estaba o lo quita si era la misma. */
export function alternar(s: Seleccion) {
  const ya = lista.find((x) => x.id === s.id);
  if (ya?.cod === s.cod) quitar(s.id);
  else poner(ya ? lista.map((x) => (x.id === s.id ? s : x)) : [...lista, s]);
}
export const useCombinada = () => useSyncExternalStore((f) => { oyentes.add(f); return () => { oyentes.delete(f); }; }, () => lista);
