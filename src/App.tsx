import { useEffect, useMemo, useState } from "react";
import { NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Boleto } from "./Boleto";
import { Contexto } from "./comunes";
import type { Formato } from "./calculo";
import type { Marca } from "./tipos";
import { PaginaPicks } from "./paginas/Picks";
import { Futbol } from "./paginas/Futbol";
import { PaginaNfl } from "./paginas/Nfl";
import { PaginaHockey } from "./paginas/Hockey";
import { PaginaNba } from "./paginas/Nba";
import { PaginaBeisbol, PaginaCriquet } from "./paginas/Otros";
import { Fuentes } from "./paginas/Fuentes";

const SECCIONES = [["/", "Picks"], ["/futbol", "Fútbol"], ["/nfl", "NFL"], ["/nba", "NBA"], ["/hockey", "Hockey"], ["/beisbol", "Béisbol"], ["/criquet", "Críquet"], ["/fuentes", "Fuentes"]];

export default function App() {
  const [marca, marcar] = useState<Marca | null>(null);
  const [formato, setFormato] = useState<Formato>(() => (localStorage.getItem("formato") === "americana" ? "americana" : "decimal"));
  const { pathname } = useLocation();
  useEffect(() => { localStorage.setItem("formato", formato); }, [formato]);
  useEffect(() => { marcar(null); window.scrollTo(0, 0); document.title = `${SECCIONES.find(([a]) => a === pathname)?.[1] ?? "Picks"} | FamilyPicks`; }, [pathname]);
  const ctx = useMemo(() => ({ marca, marcar, formato }), [marca, formato]);
  return (
    <Contexto.Provider value={ctx}>
      <header className="cabecera"><div>
        <NavLink to="/" className="nombre"><svg viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="6" /><path d="m9 16.5 5 5L23.5 11" /></svg>FamilyPicks</NavLink>
        <nav aria-label="Deportes">{SECCIONES.map(([a, t]) => <NavLink key={a} to={a} end>{t}</NavLink>)}</nav>
        <label className="formato">Cuotas
          <select value={formato} onChange={(e) => setFormato(e.target.value as Formato)}>
            <option value="decimal">2,10</option><option value="americana">+110</option>
          </select>
        </label>
      </div></header>
      <div className={pathname === "/fuentes" ? "cuerpo solo" : "cuerpo"}>
        <main>
          <Routes>
            <Route path="/" element={<PaginaPicks />} />
            <Route path="/futbol" element={<Futbol />} />
            <Route path="/nfl" element={<PaginaNfl />} />
            <Route path="/nba" element={<PaginaNba />} />
            <Route path="/hockey" element={<PaginaHockey />} />
            <Route path="/beisbol" element={<PaginaBeisbol />} />
            <Route path="/criquet" element={<PaginaCriquet />} />
            <Route path="/fuentes" element={<Fuentes />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {pathname !== "/fuentes" && <Boleto />}
      </div>
      <footer><div>
        <p><strong>Solo para mayores de edad.</strong> Son estimaciones, no garantías: las casas de apuestas ganan a la larga.</p>
        <p>Si el juego te preocupa, en EE. UU. puedes llamar gratis al <a href="tel:18004262537">1-800-GAMBLER</a>.</p>
      </div></footer>
    </Contexto.Provider>
  );
}
