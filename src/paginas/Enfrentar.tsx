import { useState, type ReactNode } from "react";
import { Casilla, Reparto, useBoleto } from "../comunes";

/** Elige dos equipos y muestra la cuota justa de cada uno. */
export function Enfrentar<T extends { equipo: string }>({ equipos, calcular, fuente, neutral }: {
  equipos: T[]; calcular: (a: T, b: T) => { p: number; detalle: ReactNode }; fuente: string; neutral?: boolean;
}) {
  const { marcar } = useBoleto();
  const [a, setA] = useState(equipos[0].equipo);
  const [b, setB] = useState(equipos[1].equipo);
  const lista = [...equipos].sort((x, y) => x.equipo.localeCompare(y.equipo));
  const A = equipos.find((e) => e.equipo === a)!, B = equipos.find((e) => e.equipo === b)!;
  const r = a === b ? null : calcular(A, B);
  const base = { partido: neutral ? `${a} contra ${b}` : `${b} en ${a}`, fuente };
  const elegir = (t: string, v: string, f: (x: string) => void) => (
    <label>{t}<select value={v} onChange={(e) => { f(e.target.value); marcar(null); }}>{lista.map((e) => <option key={e.equipo}>{e.equipo}</option>)}</select></label>
  );
  return (
    <div className="enfrentar">
      <div className="filtros">{elegir(neutral ? "Primer equipo" : "En casa", a, setA)}{elegir(neutral ? "Segundo equipo" : "Visitante", b, setB)}</div>
      {!r ? <p className="aviso">Elige dos equipos distintos.</p> : (
        <>
          <div className="casillas dos">
            <Casilla {...base} id={`${a}-${b}-1`} signo={a} seleccion={`Gana ${a}`} p={r.p} />
            <Casilla {...base} id={`${a}-${b}-2`} signo={b} seleccion={`Gana ${b}`} p={1 - r.p} />
            <Reparto p={[r.p, 1 - r.p]} />
          </div>
          <p className="nota">{r.detalle}</p>
        </>
      )}
    </div>
  );
}
