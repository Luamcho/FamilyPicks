export interface PartidoFutbol { id: string; liga: string; fecha: string; local: string; visitante: string; p: [number, number, number] }
export interface ClubElo { actualizado: string; partidos: PartidoFutbol[]; clubes: { puesto: number; club: string; pais: string; elo: number }[] }
export interface Footy { actualizado: string; prueba: boolean; temporada: string; equipos: { equipo: string; pj: number; goles: number; over25: number; btts: number; corners: number; tarjetas: number; xgf: number; xgc: number }[] }
export interface Nfl {
  actualizado: string;
  acierto: { desde: number; n: number; saldo: number; tramos: { desde: number; n: number; prev: number; real: number }[] };
  partidos: { id: string; fecha: string; semana: number; dia: string; hora: string; local: string; visitante: string; p: [number, number]; mercado: [number, number] | null; total: number | null }[];
  equipos: { equipo: string; elo: number; puntos: number; pase: number | null; carrera: number | null }[];
}
export interface EquipoNhl { equipo: string; pj: number; xgPct: number; xgf: number; xgc: number; gf: number; gc: number }
export interface Hockey { actualizado: string; temporada: string; equipos: EquipoNhl[] }
export interface EquipoNba { equipo: string; pj: number; ataque: number; defensa: number; neto: number; ritmo: number }
export interface Nba { actualizado: string; temporada: string; equipos: EquipoNba[] }
export interface Beisbol { actualizado: string; temporada: string; equipos: { equipo: string; woba: number; xwoba: number; wobaC: number; xwobaC: number; dif: number }[] }
export interface Criquet { actualizado: string; partidos: number; hasta: string; acierto: number; medidos: number; equipos: { equipo: string; elo: number; pj: number; victorias: number; ultimo: string }[] }

export interface Pick {
  id: string; partidoId: string; deporte: "futbol" | "nfl"; competicion: string; fecha: string; local: string; visitante: string;
  lado: 1 | 2; equipo: string; fuente: string; tipo: "gana" | "doble"; p: number; cuota?: number;
}
export interface Picks { actualizado: string; picks: Pick[]; historial: (Pick & { acierto: boolean | null; goles?: [number, number] })[] }

/** Una casilla marcada: lo que se pasa al boleto. */
export interface Marca { id: string; signo: string; seleccion: string; partido: string; p: number; cuota?: number; fuente: string }
