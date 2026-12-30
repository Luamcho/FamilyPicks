import { useEffect, useLayoutEffect, useState } from "react";
import { justa, leerCuota, valor, verCuota } from "./calculo";
import { pct, signo, useBoleto } from "./comunes";
import { Icono } from "./Piezas";

/** Calculadora de valor: probabilidad de lo marcado (o escrita a mano) contra la cuota de la casa. */
export function Boleto() {
  const { marca, marcar, formato } = useBoleto();
  const [prob, setProb] = useState("");
  const [cuota, setCuota] = useState("");
  // Antes de pintar: si no, al cerrar se ve un instante la cifra anterior.
  useLayoutEffect(() => {
    setProb(marca ? (marca.p * 100).toFixed(1).replace(".", ",") : "");
    setCuota(marca?.cuota ? verCuota(marca.cuota, formato) : "");
    // Solo al cambiar de casilla: cambiar de formato no debe borrar lo escrito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marca]);
  useEffect(() => {
    if (!marca) return;
    const tecla = (e: KeyboardEvent) => e.key === "Escape" && marcar(null);
    window.addEventListener("keydown", tecla);
    return () => window.removeEventListener("keydown", tecla);
  }, [marca, marcar]);

  const p = Number(prob.replace(",", ".")) / 100;
  const pOk = p > 0 && p < 1;
  const c = leerCuota(cuota);
  const ev = pOk && c ? valor(p, c) : null;
  // El mismo margen del 2 % que usan los picks: por debajo es ruido, no ventaja.
  const clase = ev == null ? "" : ev > 0.02 ? "sube" : ev < -0.02 ? "baja" : "igual";
  return (
    <aside className={marca ? "boleto marcado" : "boleto"} aria-label="Calculadora de valor">
      <div className="boleto-cab">
        <h2>{marca ? marca.seleccion : "Calculadora"}</h2>
        {marca && <button type="button" className="cerrar" aria-label="Cerrar" onClick={() => marcar(null)}><Icono de="cerrar" /></button>}
      </div>
      <p className="boleto-sub">{marca ? <>{marca.partido}. Probabilidad: {marca.fuente}.</> : "Comprueba si una apuesta compensa. Elige un partido o escribe tus números."}</p>
      <label>Probabilidad (%)
        <input inputMode="decimal" value={prob} onChange={(e) => setProb(e.target.value)} placeholder="75" aria-invalid={prob !== "" && !pOk} />
      </label>
      <label>Cuota de tu casa
        <input value={cuota} onChange={(e) => setCuota(e.target.value)} placeholder="2,10 o +110" aria-invalid={cuota !== "" && !c} />
      </label>
      {marca?.cuota && <p className="nota">Cuota de {marca.casa ?? "mercado"}; comprueba la actual en tu casa.</p>}
      <div className={`resultado ${clase}`} role="status">
        {prob && !pOk ? <p>La probabilidad tiene que estar entre 0 y 100.</p>
          : cuota && !c ? <p>No entiendo esa cuota. Escríbela como 2,10 o como +110.</p>
          : ev == null ? <p>{pOk ? "Escribe la cuota de tu casa para ver si compensa." : "Aquí verás cuánto ganarías o perderías de media."}</p>
          : <><strong>{signo(ev * 100)} %</strong><p>{clase === "sube"
              ? "Compensa, solo si la probabilidad es correcta. Si pasa del 10 %, sospecha antes del dato que de la casa."
              : clase === "igual" ? "Sin ventaja: la diferencia es menor que el error del cálculo."
              : "No compensa: con esta probabilidad, a la larga perderías dinero."}</p></>}
      </div>
      <dl>
        <div><dt>Cuota mínima</dt><dd>{pOk ? verCuota(justa(p), formato) : "–"}</dd></div>
        <div><dt>Acierto mínimo para no perder</dt><dd>{c ? pct(1 / c, 1) : "–"}</dd></div>
      </dl>
    </aside>
  );
}
