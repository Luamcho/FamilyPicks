import { useEffect, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Analisis } from "./Analisis";
import { FormatoCuota } from "./comunes";
import type { Formato } from "./calculo";
import { Icono, Logo } from "./Piezas";
import { Ayuda } from "./paginas/Ayuda";
import { PaginaDeporte, SECCIONES, esDeporte, type Id } from "./paginas/Deporte";
import { PaginaDirectos } from "./paginas/Directos";
import { PaginaEnVivo } from "./paginas/EnVivo";
import { PaginaPicks } from "./paginas/Picks";

const TITULOS: Record<string, string> = { "": "Pronósticos", "en-vivo": "En vivo", directos: "Directos", "como-funciona": "Cómo funciona" };
/** Páginas que aprovechan todo el ancho; el resto se lee mejor en una columna. */
const ANCHAS = ["", "en-vivo", "directos"];

export default function App() {
  const [formato, setFormato] = useState<Formato>(() => (localStorage.getItem("formato") === "americana" ? "americana" : "decimal"));
  const { pathname } = useLocation();
  const [raiz] = pathname.split("/").slice(1);
  const deporte = esDeporte(raiz) ? raiz : null;
  const pagina = deporte ? SECCIONES[deporte].nombre : TITULOS[raiz] ?? "Pronósticos";
  useEffect(() => { localStorage.setItem("formato", formato); }, [formato]);
  useEffect(() => { window.scrollTo(0, 0); document.title = `${pagina} | FamilyPicks`; }, [raiz, pagina]);
  return (
    <FormatoCuota.Provider value={formato}>
      <a href="#contenido" className="saltar">Ir al contenido</a>
      <header className="cabecera">
        <div>
          <Link to="/" className="nombre"><Logo />FamilyPicks</Link>
          <nav className="principal" aria-label="Principal">
            <NavLink to="/" end><Icono de="picks" />Pronósticos</NavLink>
            <NavLink to="/en-vivo"><Icono de="directo" />En vivo</NavLink>
            <NavLink to="/directos"><Icono de="tele" />Directos</NavLink>
            <Link to="/futbol" className={deporte ? "active" : undefined} aria-current={deporte ? "true" : undefined}><Icono de="futbol" />Deportes</Link>
            <NavLink to="/como-funciona"><Icono de="ayuda" />Cómo funciona</NavLink>
          </nav>
          <label className="formato">Cuotas
            <select value={formato} onChange={(e) => setFormato(e.target.value as Formato)}>
              <option value="decimal">2,10</option><option value="americana">+110</option>
            </select>
          </label>
        </div>
        {deporte && <nav className="deportes" aria-label="Deportes"><div>{(Object.keys(SECCIONES) as Id[]).map((d) => <NavLink key={d} to={`/${d}`}><Icono de={d} />{SECCIONES[d].nombre}</NavLink>)}</div></nav>}
      </header>
      <div className={ANCHAS.includes(raiz) ? "cuerpo ancho" : "cuerpo"}>
        <main id="contenido" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<PaginaPicks />} />
            <Route path="/en-vivo" element={<PaginaEnVivo />} />
            <Route path="/directos" element={<PaginaDirectos />} />
            <Route path="/como-funciona" element={<Ayuda />} />
            <Route path="/fuentes" element={<Navigate to="/como-funciona" replace />} />
            <Route path="/:deporte/:vista?" element={<PaginaDeporte />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
      <Analisis />
      <footer><div>
        <p className="nombre"><Logo />FamilyPicks</p>
        <p><strong>Solo para mayores de edad.</strong> Son estimaciones, no garantías: las casas de apuestas ganan a la larga.</p>
        <p>Si el juego te preocupa, en EE. UU. puedes llamar gratis al <a href="tel:18004262537">1-800-GAMBLER</a>.</p>
      </div></footer>
    </FormatoCuota.Provider>
  );
}
