import { useEffect, useState } from "react";
import { justa, leerCuota, valor, verCuota } from "./calculo";
import { pct, signo, useBoleto } from "./comunes";

/** Calculadora de valor: probabilidad de la casilla marcada (o escrita a mano) contra la cuota de la casa. */
export function Boleto() {
  const { marca, marcar, formato } = useBoleto();
  const [prob, setProb] = useState("50");
  const [cuota, setCuota] = useState("");
  useEffect(() => {
    if (!marca) return;
    setProb((marca.p * 100).toFixed(1).replace(".", ","));
    setCuota(marca.cuota ? verCuota(marca.cuota, formato) : "");
    // Solo al cambiar de casilla: cambiar de formato no debe borrar lo escrito.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [marca]);

  const p = Number(prob.replace(",", ".")) / 100;
  const pOk = p > 0 && p < 1;
  const c = leerCuota(cuota);
  const ev = pOk && c ? valor(p, c) : null;
  return (
    <aside className={marca ? "boleto marcado" : "boleto"} aria-label="Calculadora de valor">
      <h2>{marca ? marca.seleccion : "Tu boleto"}</h2>
      <p className="boleto-sub">{marca ? <>{marca.partido}. Probabilidad: {marca.fuente}.</> : "Marca una casilla o escribe tu propia probabilidad."}</p>
      <label>Probabilidad (%)
        <input inputMode="decimal" value={prob} onChange={(e) => setProb(e.target.value)} aria-invalid={!pOk} />
      </label>
      <label>Cuota de tu casa
        <input value={cuota} onChange={(e) => setCuota(e.target.value)} placeholder="2,10 o +110" aria-invalid={cuota !== "" && !c} />
      </label>
      {marca?.cuota && <p className="nota">Cuota de {marca.casa ?? "mercado"}; comprueba la actual en tu casa.</p>}
      <dl>
        <div><dt>Cuota justa</dt><dd>{pOk ? verCuota(justa(p), formato) : "–"}</dd></div>
        <div><dt>Acierto mínimo para no perder</dt><dd>{c ? pct(1 / c, 1) : "–"}</dd></div>
      </dl>
      <div className={`resultado ${ev == null ? "" : ev > 0 ? "sube" : "baja"}`} role="status">
        {!pOk ? <p>La probabilidad tiene que estar entre 0 y 100.</p>
          : cuota && !c ? <p>No entiendo esa cuota. Escríbela como 2,10 o como +110.</p>
          : ev == null ? <p>Escribe la cuota de tu casa para ver el valor esperado.</p>
          : <><strong>{signo(ev * 100)} %</strong><p>{ev > 0
              ? "Valor esperado positivo, solo si la probabilidad es correcta. Si es mayor del 10 %, sospecha antes del dato que de la casa."
              : "Con esta probabilidad, a la larga perderías dinero."}</p></>}
      </div>
      {marca && <button type="button" className="secundario" onClick={() => marcar(null)}>Quitar la marca</button>}
    </aside>
  );
}
