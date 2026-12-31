import { useState, type ReactNode } from "react";
import { justa, verCuota } from "../calculo";
import { pct, useFormato } from "../comunes";
import { Nivel } from "../Piezas";

/** Elige dos equipos y muestra la cuota justa de cada uno. */
export function Enfrentar<T extends { equipo: string }>({ equipos, calcular, neutral }: {
  equipos: T[]; calcular: (a: T, b: T) => { p: number; detalle: ReactNode }; neutral?: boolean;
}) {
  const formato = useFormato();
  const [a, setA] = useState(equipos[0].equipo);
  const [b, setB] = useState(equipos[1].equipo);
  const lista = [...equipos].sort((x, y) => x.equipo.localeCompare(y.equipo));
  const A = equipos.find((e) => e.equipo === a)!, B = equipos.find((e) => e.equipo === b)!;
  const r = a === b ? null : calcular(A, B);
  const casilla = (n: string, p: number) => <div className="casilla"><span className="signo">{n}</span><span className="cuota"><strong>{verCuota(justa(p), formato)}</strong></span><span className="prob">{pct(p)}</span><Nivel p={p} /></div>;
  const elegir = (t: string, v: string, f: (x: string) => void) => (
    <label>{t}<select value={v} onChange={(e) => { f(e.target.value); }}>{lista.map((e) => <option key={e.equipo}>{e.equipo}</option>)}</select></label>
  );
  return (
    <div className="enfrentar">
      <div className="filtros">{elegir(neutral ? "Primer equipo" : "En casa", a, setA)}{elegir(neutral ? "Segundo equipo" : "Visitante", b, setB)}</div>
      {!r ? <p className="aviso">Elige dos equipos distintos.</p> : (
        <>
          <div className="casillas">
            {casilla(a, r.p)}{casilla(b, 1 - r.p)}
          </div>
          <p className="nota">{r.detalle}</p>
        </>
      )}
    </div>
  );
}
