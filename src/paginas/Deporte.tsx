import type { ComponentType } from "react";
import { NavLink, Navigate, useParams } from "react-router-dom";
import { MarcadoresDe } from "../Marcadores";
import { Cabezal } from "../Piezas";
import { PaginaCollege } from "./College";
import { Futbol } from "./Futbol";
import { PaginaHockey } from "./Hockey";
import { PaginaNba } from "./Nba";
import { PaginaNfl } from "./Nfl";
import { PaginaBeisbol, PaginaCriquet } from "./Otros";

export type Id = "futbol" | "nfl" | "college" | "nba" | "hockey" | "beisbol" | "criquet";
interface Seccion { nombre: string; titulo: string; Pagina: ComponentType<{ vista: string }>; vistas: [ruta: string, texto: string][] }
/** Cada deporte y sus vistas. La vista "" es la que se abre primero. */
export const SECCIONES: Record<Id, Seccion> = {
  futbol: { nombre: "Fútbol", titulo: "Fútbol", Pagina: Futbol, vistas: [["", "Partidos"], ["goles", "Goles y córners"], ["ranking", "Ranking"]] },
  nfl: { nombre: "NFL", titulo: "NFL", Pagina: PaginaNfl, vistas: [["", "Partidos"], ["equipos", "Equipos"]] },
  college: { nombre: "College", titulo: "College (NCAA)", Pagina: PaginaCollege, vistas: [["", "Partidos"], ["equipos", "Equipos"]] },
  nba: { nombre: "NBA", titulo: "NBA", Pagina: PaginaNba, vistas: [["", "Partidos"], ["comparar", "Comparar"], ["equipos", "Equipos"]] },
  hockey: { nombre: "Hockey", titulo: "Hockey (NHL)", Pagina: PaginaHockey, vistas: [["", "Partidos"], ["comparar", "Comparar"], ["equipos", "Equipos"]] },
  beisbol: { nombre: "Béisbol", titulo: "Béisbol (MLB)", Pagina: PaginaBeisbol, vistas: [["", "Equipos"]] },
  criquet: { nombre: "Críquet", titulo: "Críquet T20", Pagina: PaginaCriquet, vistas: [["", "Comparar"], ["ranking", "Ranking"]] },
};
export const esDeporte = (x: string | undefined): x is Id => !!x && Object.keys(SECCIONES).includes(x);
/** La calculadora solo acompaña a las vistas con casillas que marcar. */
export const conCalculadora = (id: string, vista = "") => (esDeporte(id) && id !== "beisbol" && (vista === "" || vista === "comparar"));

export function PaginaDeporte() {
  const { deporte, vista = "" } = useParams();
  if (!esDeporte(deporte)) return <Navigate to="/" replace />;
  const { titulo, vistas, Pagina } = SECCIONES[deporte];
  if (!vistas.some(([v]) => v === vista)) return <Navigate to={`/${deporte}`} replace />;
  return (
    <>
      <Cabezal><h1>{titulo}</h1>
      {vistas.length > 1 && <nav className="pestanas vistas" aria-label={`Secciones de ${titulo}`}>{vistas.map(([v, t]) => <NavLink key={v} to={`/${deporte}${v && `/${v}`}`} end>{t}</NavLink>)}</nav>}</Cabezal>
      {vista === "" && (deporte === "nba" || deporte === "futbol") && <MarcadoresDe key={`vivo-${deporte}`} deporte={deporte} />}
      <Pagina key={deporte} vista={vista} />
    </>
  );
}
