import { Link } from "react-router-dom";
import { Cabezal } from "../Piezas";

const DENTRO = [
  ["Club Elo", "https://clubelo.com", "Fútbol: probabilidad de 1, X y 2, y ranking de clubes."],
  ["FootyStats", "https://footystats.org", "Fútbol: goles, ambos marcan, córners y tarjetas. Gratis solo la Premier 2025/26."],
  ["nfelo", "https://www.nfeloapp.com", "NFL: probabilidad de cada partido y fuerza de cada equipo."],
  ["nflverse", "https://github.com/nflverse/nflverse-data", "NFL: cuotas, calendario y EPA. Sustituye a RBSDM, que no ofrece descarga directa."],
  ["MoneyPuck", "https://moneypuck.com", "Hockey: goles esperados. Uso no comercial."],
  ["PBP Stats", "https://www.pbpstats.com", "NBA: puntos por posesión y ritmo."],
  ["ESPN", "https://www.espn.com", "College: pronóstico FPI. College, NBA y hockey: calendario, resultados y cuotas del mercado."],
  ["Baseball Savant", "https://baseballsavant.mlb.com", "Béisbol: calidad del contacto."],
  ["Cricsheet", "https://cricsheet.org", "Críquet: resultados de todos los partidos T20."],
];
const FUERA = [
  ["Tennis Abstract", "https://www.tennisabstract.com", "Tenis: Elo por superficie. Bloquea la descarga automática."],
  ["FBref", "https://fbref.com", "Fútbol: tablas completas. Bloquea la descarga automática, pero puedes exportar cada tabla a CSV desde su web."],
  ["RBSDM", "https://rbsdm.com", "NFL: eficiencia por equipo, con filtros."],
  ["FanGraphs", "https://www.fangraphs.com/projections", "Béisbol: proyecciones de jugadores."],
  ["KenPom", "https://kenpom.com", "Baloncesto universitario. Tiene parte de pago."],
  ["EvanMiya", "https://evanmiya.com", "Baloncesto universitario: equipos y jugadores. Tiene suscripción."],
  ["Data Golf", "https://datagolf.com", "Golf: modelo propio e historial de cuotas. Tiene parte de pago."],
  ["Oracle's Elixir", "https://oracleselixir.com/tools/downloads", "League of Legends: archivos CSV que puedes descargar a mano."],
];
const Lista = ({ f }: { f: string[][] }) => <ul className="fuentes">{f.map(([n, u, d]) => <li key={n}><a href={u} target="_blank" rel="noreferrer">{n}</a><span>{d}</span></li>)}</ul>;

export function Ayuda() {
  return (
    <>
      <Cabezal><h1>Cómo funciona</h1>
      <p className="entrada">Una apuesta solo compensa si te pagan más de lo que vale. Esta web te dice cuánto vale.</p></Cabezal>
      <ol className="pasos">
        <li><h2>Mira la probabilidad</h2><p>Sale de comparar la fuerza de los dos equipos. Un 80 % quiere decir que, de cada 10 partidos así, se ganan 8 y se pierden 2.</p></li>
        <li><h2>Mira la cuota mínima</h2><p>Es 1 dividido entre la probabilidad. Con un 80 % son 1,25: si te pagan justo eso, a la larga ni ganas ni pierdes.</p></li>
        <li><h2>Compárala con tu casa</h2><p>Si te paga 1,30 o más, compensa. Si te paga 1,15, no, aunque lo normal sea acertar.</p></li>
      </ol>

      <section><h2>Qué significa cada aviso</h2>
        <dl className="avisos">
          <div><dt><span className="sello bien">Compensa</span></dt><dd>El mercado paga al menos un 2 % más de lo justo.</dd></div>
          <div><dt><span className="sello">Sin ventaja</span></dt><dd>Paga más o menos lo justo. La diferencia es menor que el error del cálculo.</dd></div>
          <div><dt><span className="sello mal">No compensa</span></dt><dd>Paga menos de lo justo: a la larga perderías dinero.</dd></div>
          <div><dt><span className="sello ojo">Mira las bajas</span></dt><dd>En college, NBA y hockey el mercado paga de más. Suele haber un motivo que el cálculo no ve, como una lesión o un descanso.</dd></div>
          <div><dt><span className="sello">Sin cuota todavía</span></dt><dd>Aún no hay cuota publicada. Suelen salir uno o dos días antes.</dd></div>
          <div><dt><span className="sello">Mírala en tu casa</span></dt><dd>En fútbol no hay una cuota de referencia: compara la mínima con la de tu casa.</dd></div>
        </dl>
      </section>

      <section><h2>Qué no puede hacer</h2>
        <p className="texto">Ningún pick es seguro. En fútbol, NBA y hockey el cálculo no conoce lesiones, descansos ni alineaciones. En NFL y college solo las nota si ya han movido las cuotas. Y acertar mucho no es ganar dinero: en <Link to="/resultados">Resultados</Link> tienes lo que habría pasado en los últimos 12 meses, con los fallos incluidos.</p>
      </section>

      <section><h2>De dónde salen los datos</h2><p className="texto">Se renuevan solos una vez al día.</p><Lista f={DENTRO} /></section>
      <section><h2>Otras webs útiles</h2><p className="texto">Sus datos no se copian aquí porque lo impiden, son de pago o no dan una descarga abierta.</p><Lista f={FUERA} /></section>
    </>
  );
}
