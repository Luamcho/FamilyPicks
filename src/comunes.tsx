import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { justa, verCuota, type Formato } from "./calculo";
import type { Marca } from "./tipos";

interface Ctx { marca: Marca | null; marcar: (m: Marca | null) => void; formato: Formato }
export const Contexto = createContext<Ctx>({ marca: null, marcar: () => {}, formato: "decimal" });
export const useBoleto = () => useContext(Contexto);

const cache = new Map<string, unknown>();
export function useDatos<T>(archivo: string): { datos: T | null; error: boolean } {
  const [datos, setDatos] = useState<T | null>((cache.get(archivo) as T) ?? null);
  const [error, setError] = useState(false);
  useEffect(() => {
    if (cache.has(archivo)) return;
    let vivo = true;
    fetch(`/data/${archivo}.json`)
      .then((r) => { if (!r.ok) throw new Error(); return r.json(); })
      .then((j) => { cache.set(archivo, j); if (vivo) setDatos(j); })
      .catch(() => vivo && setError(true));
    return () => { vivo = false; };
  }, [archivo]);
  return { datos, error };
}

export function Espera({ error }: { error: boolean }) {
  return <p className="aviso" role="status">{error ? "No hay datos guardados de esta fuente. Ejecuta «npm run datos» en la carpeta del proyecto y recarga la página." : "Cargando datos…"}</p>;
}

export function Origen({ nombre, url, actualizado, children }: { nombre: string; url: string; actualizado: string; children?: ReactNode }) {
  const horas = (Date.now() - new Date(actualizado).getTime()) / 3600e3;
  const cuando = new Date(actualizado).toLocaleString("es-ES", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" });
  return (
    <p className="origen">
      Datos de <a href={url} target="_blank" rel="noreferrer">{nombre}</a>, descargados el {cuando}.{" "}
      {horas > 36 && <strong>Tienen más de un día: ejecuta «npm run datos» para renovarlos. </strong>}
      {children}
    </p>
  );
}

/** Una casilla de la quiniela: cuota justa y probabilidad. Al marcarla pasa al boleto. */
export function Casilla({ accion, ...m }: Marca & { accion?: boolean }) {
  const { marca, marcar, formato } = useBoleto();
  const activa = marca?.id === m.id;
  return (
    <button type="button" className="casilla" aria-pressed={activa} onClick={() => marcar(activa ? null : m)}
      aria-label={`${m.seleccion}: cuota justa ${verCuota(justa(m.p), formato)}, probabilidad ${pct(m.p)}`}>
      <span className="signo">{m.signo}</span>
      <span className="cuota">{verCuota(justa(m.p), formato)}</span>
      <span className="prob">{accion ? (activa ? "En tu boleto" : "Llevar al boleto") : pct(m.p)}</span>
    </button>
  );
}

export function Reparto({ p }: { p: number[] }) {
  const clases = p.length === 3 ? ["uno", "equis", "dos"] : ["uno", "dos"];
  return <div className="reparto" aria-hidden>{p.map((x, i) => <i key={i} className={clases[i]} style={{ flexGrow: x }} />)}</div>;
}

export const pct = (x: number, d = 0) => `${(x * 100).toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d })} %`;
export const num = (x: number | null, d = 0) => (x == null ? "–" : x.toLocaleString("es-ES", { minimumFractionDigits: d, maximumFractionDigits: d }));
export const signo = (x: number | null, d = 1) => (x == null ? "–" : `${x > 0 ? "+" : ""}${num(x, d)}`);

export interface Columna<T> { clave: keyof T & string; titulo: string; ver?: (v: T) => ReactNode; menorPrimero?: boolean }
export function Tabla<T extends object>({ filas, columnas, orden, nombre, limite, buscar }: { filas: T[]; columnas: Columna<T>[]; orden: keyof T & string; nombre: string; limite?: number; buscar?: string }) {
  const [por, setPor] = useState<{ k: keyof T & string; asc: boolean }>({ k: orden, asc: !!columnas.find((c) => c.clave === orden)?.menorPrimero });
  const [q, setQ] = useState("");
  const [todas, setTodas] = useState(false);
  const vistas = useMemo(() => {
    const t = llano(q);
    return filas
      .filter((f) => !t || columnas.slice(0, 3).some((c) => typeof f[c.clave] === "string" && llano(String(f[c.clave])).includes(t)))
      .sort((a, b) => {
        const x = a[por.k], y = b[por.k];
        if (x == null) return 1;
        if (y == null) return -1;
        const d = typeof x === "string" ? String(x).localeCompare(String(y), "es") : Number(x) - Number(y);
        return por.asc ? d : -d;
      });
  }, [filas, columnas, por, q]);
  const corte = limite && !todas && !q ? limite : vistas.length;
  return (
    <>
      {buscar && <input className="buscar" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder={buscar} aria-label={buscar} />}
      <div className="marco-tabla" tabIndex={0} role="region" aria-label={nombre}>
        <table>
          <thead><tr>{columnas.map((c) => (
            <th key={c.clave} aria-sort={por.k === c.clave ? (por.asc ? "ascending" : "descending") : "none"}>
              <button type="button" onClick={() => setPor((p) => ({ k: c.clave, asc: p.k === c.clave ? !p.asc : !!c.menorPrimero || typeof filas[0]?.[c.clave] === "string" }))}>
                {c.titulo}<span aria-hidden>{por.k === c.clave ? (por.asc ? " ▲" : " ▼") : ""}</span>
              </button>
            </th>))}</tr></thead>
          <tbody>{vistas.slice(0, corte).map((f, i) => <tr key={i}>{columnas.map((c) => <td key={c.clave}>{c.ver ? c.ver(f) : String(f[c.clave] ?? "–")}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {vistas.length === 0 && <p className="aviso">Nada coincide con «{q}».</p>}
      {corte < vistas.length && <button type="button" className="secundario" onClick={() => setTodas(true)}>Ver los {vistas.length}</button>}
    </>
  );
}
export const llano = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();
