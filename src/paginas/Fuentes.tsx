const DENTRO = [
  ["Club Elo", "https://clubelo.com", "Fútbol: probabilidad de 1, X y 2, y ranking de clubes."],
  ["FootyStats", "https://footystats.org", "Fútbol: goles, ambos marcan, córners y tarjetas. Gratis solo la Premier 2025/26."],
  ["nfelo", "https://www.nfeloapp.com", "NFL: probabilidad de cada partido y fuerza de cada equipo."],
  ["nflverse", "https://github.com/nflverse/nflverse-data", "NFL: cuotas, calendario y EPA. Sustituye a RBSDM, que no ofrece descarga directa."],
  ["MoneyPuck", "https://moneypuck.com", "Hockey: goles esperados. Uso no comercial."],
  ["PBP Stats", "https://www.pbpstats.com", "NBA: puntos por posesión y ritmo."],
  ["ESPN", "https://www.espn.com", "NBA y hockey: calendario, resultados y cuotas del mercado."],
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

export function Fuentes() {
  return (
    <>
      <h1>De dónde sale cada dato</h1>
      <section><h2>Dentro de esta web</h2><Lista f={DENTRO} /></section>
      <section><h2>Solo con enlace</h2><p className="entrada">Son útiles, pero sus datos no se copian aquí porque lo impiden, son de pago o no dan una descarga abierta.</p><Lista f={FUERA} /></section>
    </>
  );
}
