export interface PartidoFutbol { id: string; liga: string; fecha: string; local: string; visitante: string; p: [number, number, number] }
export interface ClubElo { actualizado: string; partidos: PartidoFutbol[]; clubes: { puesto: number; club: string; pais: string; elo: number }[] }
export interface Footy { actualizado: string; prueba: boolean; temporada: string; equipos: { equipo: string; pj: number; goles: number; over25: number; btts: number; corners: number; tarjetas: number; xgf: number; xgc: number }[] }
export type Deporte = "futbol" | "nfl" | "college" | "nba" | "hockey";
/** Partido con dos resultados posibles. El mercado va en cuota americana: [local, visitante]. */
export interface Partido { id: string; fecha: string; local: string; visitante: string; nombres: [string, string]; p: [number, number]; mercado: [number, number] | null; casa?: string; neutral?: boolean }
/** Pronóstico contra resultado. p: gana el local; g: [local, visitante]; c: cuota del favorito; d: apuntado por la web antes de empezar. */
export interface Pasado { id: string; f: string; l: string; v: string; p: number; g: [number, number] | null; c?: number; d?: 1 }
export interface Pasados { actualizado: string; nombres: Record<string, string>; partidos: Pasado[] }
export interface Nfl {
  actualizado: string;
  partidos: (Omit<Partido, "nombres"> & { semana: number; total: number | null })[];
  equipos: { equipo: string; elo: number; puntos: number; pase: number | null; carrera: number | null }[];
}
export interface College {
  actualizado: string; temporada: string; partidos: (Partido & { detalle: string })[];
  equipos: { equipo: string; fpi: number; ganados: number; perdidos: number; ataque: number | null; defensa: number | null; especiales: number | null }[];
}
export interface EquipoNhl { equipo: string; pj: number; xgPct: number; xgf: number; xgc: number; gf: number; gc: number }
export interface Hockey { actualizado: string; temporada: string; equipos: EquipoNhl[]; partidos: Partido[] }
export interface EquipoNba { equipo: string; pj: number; ataque: number; defensa: number; neto: number; ritmo: number }
export interface Nba { actualizado: string; temporada: string; equipos: EquipoNba[]; partidos: Partido[] }
export interface Beisbol { actualizado: string; temporada: string; equipos: { equipo: string; woba: number; xwoba: number; wobaC: number; xwobaC: number; dif: number }[] }
export interface Criquet { actualizado: string; partidos: number; hasta: string; acierto: number; medidos: number; equipos: { equipo: string; elo: number; pj: number; victorias: number; ultimo: string }[] }

/** Deportes con pronóstico propio de cada partido. */
export type DeportePick = Deporte | "tenis";
/** Un partido de pronosticos.json. p: [1, X, 2] o [1, 2]; g: goles esperados; q: cuota real por código de apuesta; dicen: lo que calcula cada fuente. */
export interface Juego {
  id: string; espn: string; dep: DeportePick; liga: string; fecha: string; l: string; v: string; esc?: (string | null)[]; detalle?: string; neutral?: boolean;
  p: number[]; g?: [number, number]; sets?: number; q?: Record<string, number>; casa?: string; forma?: [string, string]; elo?: [number, number];
  dicen: { mercado?: number[]; modelo?: number[]; clubelo?: number[] };
}
export interface Pronosticos { actualizado: string; juegos: Juego[] }
/** Un pick terminado o apuntado. c: código de apuesta; g: marcador (en tenis, sets); q: cuota real; d: apuntado antes de empezar. */
export interface FilaHistorial { id: string; f: string; lg: string; l: string; v: string; c: string; p: number; g: [number, number] | null; q?: number; d?: 1 }
export interface Medida { nombre: string; n: number; ok: number; prev: number; nq: number; saldo: number | null }
export interface ResumenDeporte extends Omit<Medida, "nombre"> {
  brier: number; logloss: number; racha: { ok: boolean; n: number; mejor: number }; luces: string;
  tramos: Medida[]; mercados: Medida[]; ligas: Medida[]; equipos: (Medida & { liga: string })[]; meses: Medida[]; dias: Medida[];
}
export interface Resumen { actualizado: string; meses: Partial<Record<DeportePick, string[]>>; deportes: Partial<Record<DeportePick | "todos", ResumenDeporte>> }

export interface Pick {
  id: string; partidoId: string; deporte: Deporte; competicion: string; fecha: string; local: string; visitante: string;
  lado: 1 | 2; equipo: string; fuente: string; tipo: "gana" | "doble"; p: number; cuota?: number; casa?: string; neutral?: boolean;
}
export interface Picks { actualizado: string; picks: Pick[]; historial: (Pick & { acierto: boolean | null; goles?: [number, number] })[] }

/** Una casilla marcada: lo que se pasa al boleto. */
export interface Marca { id: string; signo: string; seleccion: string; partido: string; p: number; cuota?: number; casa?: string; fuente: string }
