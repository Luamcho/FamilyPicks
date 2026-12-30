import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Boleto } from "./Boleto";
import { Contexto } from "./comunes";
import type { Formato } from "./calculo";
import { Icono } from "./Piezas";
import type { Marca } from "./tipos";
import { Ayuda } from "./paginas/Ayuda";
import { PaginaDeporte, SECCIONES, conCalculadora, esDeporte, type Id } from "./paginas/Deporte";
import { PaginaPicks } from "./paginas/Picks";
import { Resultados } from "./paginas/Resultados";

export default function App() {
  const [marca, marcar] = useState<Marca | null>(null);
  const [formato, setFormato] = useState<Formato>(() => (localStorage.getItem("formato") === "americana" ? "americana" : "decimal"));
  const { pathname } = useLocation();
  const [raiz, vista] = pathname.split("/").slice(1);
  const deporte = esDeporte(raiz) ? raiz : null;
  const pagina = deporte ? SECCIONES[deporte].nombre : raiz === "resultados" ? "Resultados" : raiz === "como-funciona" ? "Cómo funciona" : "Picks";
  useEffect(() => { localStorage.setItem("formato", formato); }, [formato]);
  useEffect(() => { marcar(null); }, [pathname]);
  // Dentro de Resultados se cambia de deporte sin perder el sitio.
  useEffect(() => { window.scrollTo(0, 0); document.title = `${pagina} | FamilyPicks`; }, [raiz, pagina]);
  const ctx = useMemo(() => ({ marca, marcar, formato }), [marca, formato]);
  const calculadora = conCalculadora(raiz, vista);
  return (
    <Contexto.Provider value={ctx}>
      <a href="#contenido" className="saltar">Ir al contenido</a>
      <header className="cabecera">
        <div>
          <Link to="/" className="nombre"><svg viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="6" /><path d="m9 16.5 5 5L23.5 11" /></svg>FamilyPicks</Link>
          <nav className="principal" aria-label="Principal">
            <NavLink to="/" end><Icono de="picks" />Picks</NavLink>
            <Link to="/futbol" className={deporte ? "active" : undefined} aria-current={deporte ? "true" : undefined}><Icono de="futbol" />Deportes</Link>
            <NavLink to="/resultados"><Icono de="resultados" />Resultados</NavLink>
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
      <div className={calculadora ? "cuerpo" : "cuerpo solo"}>
        <main id="contenido" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<PaginaPicks />} />
            <Route path="/resultados/:deporte?" element={<Resultados />} />
            <Route path="/como-funciona" element={<Ayuda />} />
            <Route path="/fuentes" element={<Navigate to="/como-funciona" replace />} />
            <Route path="/:deporte/:vista?" element={<PaginaDeporte />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {calculadora && <Boleto />}
      </div>
      <footer><div>
        <p><strong>Solo para mayores de edad.</strong> Son estimaciones, no garantías: las casas de apuestas ganan a la larga.</p>
        <p>Si el juego te preocupa, en EE. UU. puedes llamar gratis al <a href="tel:18004262537">1-800-GAMBLER</a>.</p>
      </div></footer>
    </Contexto.Provider>
  );
}
