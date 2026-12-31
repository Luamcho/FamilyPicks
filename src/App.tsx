import { useEffect, useMemo, useState } from "react";
import { Link, NavLink, Navigate, Route, Routes, useLocation } from "react-router-dom";
import { Analisis } from "./Analisis";
import { Boleto } from "./Boleto";
import { useCombinada } from "./combinada";
import { Contexto } from "./comunes";
import type { Formato } from "./calculo";
import { Icono, Logo } from "./Piezas";
import type { Marca } from "./tipos";
import { Asistente } from "./paginas/Asistente";
import { Ayuda } from "./paginas/Ayuda";
import { PaginaCombinada } from "./paginas/Combinada";
import { PaginaDeporte, SECCIONES, conCalculadora, esDeporte, type Id } from "./paginas/Deporte";
import { PaginaEnVivo } from "./paginas/EnVivo";
import { PaginaPicks } from "./paginas/Picks";
import { Resultados } from "./paginas/Resultados";

const TITULOS: Record<string, string> = { "": "Pronósticos", combinada: "Combinada", "en-vivo": "En vivo", resultados: "Resultados", asistente: "Asistente", "como-funciona": "Cómo funciona" };
/** Páginas que aprovechan todo el ancho; el resto se lee mejor en una columna. */
const ANCHAS = ["", "combinada", "en-vivo"];

export default function App() {
  const [marca, marcar] = useState<Marca | null>(null);
  const [formato, setFormato] = useState<Formato>(() => (localStorage.getItem("formato") === "americana" ? "americana" : "decimal"));
  const { pathname } = useLocation();
  const [raiz, vista] = pathname.split("/").slice(1);
  const deporte = esDeporte(raiz) ? raiz : null;
  const pagina = deporte ? SECCIONES[deporte].nombre : TITULOS[raiz] ?? "Pronósticos";
  const enCombinada = useCombinada().length;
  useEffect(() => { localStorage.setItem("formato", formato); }, [formato]);
  useEffect(() => { marcar(null); }, [pathname]);
  // Dentro de Resultados se cambia de deporte sin perder el sitio.
  useEffect(() => { window.scrollTo(0, 0); document.title = `${pagina} | FamilyPicks`; }, [raiz, pagina]);
  const ctx = useMemo(() => ({ marca, marcar, formato }), [marca, formato]);
  const calculadora = conCalculadora(raiz, vista);
  const resto = <>
    <Link to="/futbol" className={deporte ? "active" : undefined} aria-current={deporte ? "true" : undefined}><Icono de="futbol" />Deportes</Link>
    <NavLink to="/asistente"><Icono de="asistente" />Asistente</NavLink>
    <NavLink to="/como-funciona"><Icono de="ayuda" />Cómo funciona</NavLink>
  </>;
  return (
    <Contexto.Provider value={ctx}>
      <a href="#contenido" className="saltar">Ir al contenido</a>
      <header className="cabecera">
        <div>
          <Link to="/" className="nombre"><Logo />FamilyPicks</Link>
          <nav className="principal" aria-label="Principal">
            <NavLink to="/" end><Icono de="picks" />Pronósticos</NavLink>
            <NavLink to="/combinada" aria-label={enCombinada ? `Combinada, ${enCombinada} en la lista` : undefined}><Icono de="combinada" />Combinada{enCombinada > 0 && <b className="cuenta">{enCombinada}</b>}</NavLink>
            <NavLink to="/en-vivo"><Icono de="directo" />En vivo</NavLink>
            <NavLink to="/resultados"><Icono de="resultados" />Resultados</NavLink>
            <div className="resto">{resto}</div>
            <details key={pathname} className="mas" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}><summary className={deporte || raiz === "asistente" || raiz === "como-funciona" ? "active" : undefined}><Icono de="menu" />Más</summary><div>{resto}</div></details>
          </nav>
          <label className="formato">Cuotas
            <select value={formato} onChange={(e) => setFormato(e.target.value as Formato)}>
              <option value="decimal">2,10</option><option value="americana">+110</option>
            </select>
          </label>
        </div>
        {deporte && <nav className="deportes" aria-label="Deportes"><div>{(Object.keys(SECCIONES) as Id[]).map((d) => <NavLink key={d} to={`/${d}`}><Icono de={d} />{SECCIONES[d].nombre}</NavLink>)}</div></nav>}
      </header>
      <div className={calculadora ? "cuerpo" : ANCHAS.includes(raiz) ? "cuerpo ancho" : "cuerpo solo"}>
        <main id="contenido" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<PaginaPicks />} />
            <Route path="/combinada" element={<PaginaCombinada />} />
            <Route path="/en-vivo" element={<PaginaEnVivo />} />
            <Route path="/asistente" element={<Asistente />} />
            <Route path="/resultados/:deporte?" element={<Resultados />} />
            <Route path="/como-funciona" element={<Ayuda />} />
            <Route path="/fuentes" element={<Navigate to="/como-funciona" replace />} />
            <Route path="/:deporte/:vista?" element={<PaginaDeporte />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        {calculadora && <Boleto />}
      </div>
      <Analisis />
      <footer><div>
        <p className="nombre"><Logo />FamilyPicks</p>
        <p><strong>Solo para mayores de edad.</strong> Son estimaciones, no garantías: las casas de apuestas ganan a la larga.</p>
        <p>Si el juego te preocupa, en EE. UU. puedes llamar gratis al <a href="tel:18004262537">1-800-GAMBLER</a>.</p>
      </div></footer>
    </Contexto.Provider>
  );
}
