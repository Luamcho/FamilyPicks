import { Link } from "react-router-dom";
import { Cabezal } from "../Piezas";

const DENTRO = [
  ["ESPN", "https://www.espn.com", "Todos los deportes: calendario, marcadores, resultados y cuotas del mercado. En college, también el pronóstico FPI."],
  ["Club Elo", "https://clubelo.com", "Fútbol: ranking de clubes y una segunda opinión sobre cada partido."],
  ["FootyStats", "https://footystats.org", "Fútbol: goles, ambos marcan, córners y tarjetas. Gratis solo la Premier 2025/26."],
  ["nfelo", "https://www.nfeloapp.com", "NFL: probabilidad de cada partido y fuerza de cada equipo."],
  ["nflverse", "https://github.com/nflverse/nflverse-data", "NFL: cuotas, calendario y EPA. Sustituye a RBSDM, que no ofrece descarga directa."],
  ["MoneyPuck", "https://moneypuck.com", "Hockey: goles esperados. Uso no comercial."],
  ["PBP Stats", "https://www.pbpstats.com", "NBA: puntos por posesión y ritmo."],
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
      <p className="entrada">Cada partido trae su pick, la probabilidad de que salga y la cuota a la que se paga ahora.</p></Cabezal>
      <ol className="pasos">
        <li><h2>Mira la probabilidad</h2><p>Es lo que se espera que pase si el partido se jugara muchas veces. Un 80 % quiere decir que, de cada 10 partidos así, se ganan 8 y se pierden 2.</p></li>
        <li><h2>Mira la cuota</h2><p>Es lo que se paga ahora por cada unidad apostada. Cambia hasta que empieza el partido, y aquí se actualiza sola.</p></li>
        <li><h2>Mira desde cuánto compensa</h2><p>Ya viene calculado al lado. Si tu casa paga menos que esa cifra, a la larga se pierde dinero, aunque lo normal sea acertar.</p></li>
      </ol>

      <section><h2>Qué significa cada aviso</h2>
        <dl className="avisos">
          <div><dt><span className="sello bien">Compensa</span></dt><dd>El mercado paga al menos un 2 % más de lo justo.</dd></div>
          <div><dt><span className="sello">Sin ventaja</span></dt><dd>Paga más o menos lo justo. La diferencia es menor que el error del cálculo.</dd></div>
          <div><dt><span className="sello mal">No compensa</span></dt><dd>Paga menos de lo justo: a la larga perderías dinero.</dd></div>
          <div><dt><span className="sello ojo">Mira las bajas</span></dt><dd>El mercado paga más de lo que dice el cálculo. Suele haber un motivo que el cálculo no ve, como una lesión o un descanso.</dd></div>
          <div><dt><span className="sello">Aún sin cuota</span></dt><dd>Todavía no la han publicado. En NBA y hockey suele salir uno o dos días antes.</dd></div>
        </dl>
      </section>

      <section><h2>Cómo se calcula cada deporte</h2>
        <dl className="avisos">
          <div><dt>Fútbol</dt><dd>Con cuotas publicadas manda el mercado, quitando el margen de la casa: en 17.500 partidos acertó más que nuestro cálculo. De ahí salen los goles esperados y todas las apuestas. Sin cuotas, se usan los goles de los últimos partidos de cada equipo.</dd></div>
          <div><dt>Tenis</dt><dd>Un nivel propio para cada tenista (Elo), con los resultados de los circuitos masculino y femenino.</dd></div>
          <div><dt>NFL</dt><dd>La probabilidad de nfelo.</dd></div>
          <div><dt>College</dt><dd>El pronóstico de ESPN corregido con el mercado, que pesa más.</dd></div>
          <div><dt>NBA y hockey</dt><dd>El rendimiento de cada equipo esta temporada y la ventaja de jugar en casa.</dd></div>
          <div><dt>Hándicaps y sets</dt><dd>Se deducen de la probabilidad de ganar y se han comprobado con el último año de partidos.</dd></div>
        </dl>
      </section>

      <section><h2>Cómo se mueven las cuotas</h2>
        <p className="texto">Son las de DraftKings, que publica ESPN. Con la página abierta se revisan solas: cada 2 minutos las de los partidos de hoy y mañana, y cada 10 las demás. ▲ quiere decir que ahora paga más que al abrir; ▼, que paga menos. En fútbol y college también se recalcula la probabilidad con cada cambio, y el pick se mantiene mientras siga por encima del 65 %.</p>
        <p className="texto">Las que llevan ≈ son aproximadas: ESPN no publica todas las apuestas (por ejemplo, «más de 1,5 goles»), así que se estiman con las del mismo partido. El tenis no tiene cuotas.</p>
      </section>

      <section><h2>Qué no puede hacer</h2>
        <p className="texto">Ningún pick es seguro. En tenis, NBA y hockey el cálculo no conoce lesiones, descansos ni alineaciones. En fútbol, NFL y college solo las nota si ya han movido las cuotas. Y acertar mucho no es ganar dinero: en <Link to="/">Pronósticos</Link>, arriba del todo, tienes el acierto y el saldo de los últimos 12 meses, con los fallos incluidos.</p>
      </section>

      <section><h2>De dónde salen los datos</h2><p className="texto">Los pronósticos se renuevan solos dos veces al día; las cuotas y los marcadores, mientras miras la página.</p><Lista f={DENTRO} /></section>
      <section><h2>Otras webs útiles</h2><p className="texto">Sus datos no se copian aquí porque lo impiden, son de pago o no dan una descarga abierta.</p><Lista f={FUERA} /></section>
    </>
  );
}
