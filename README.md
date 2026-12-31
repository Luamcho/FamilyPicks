# FamilyPicks

Web de uso personal con pronósticos de fútbol, tenis, NFL, college, NBA y hockey:
probabilidad y cuota de cada apuesta, marcador en directo y el
acierto real de los últimos 12 meses.

## Uso

```bash
npm install
npm run dev      # http://localhost:5173 (renueva los datos si tienen más de 6 horas)
npm run datos    # fuerza la descarga de todos los datos
npm run build    # datos + tsc + vite build -> dist/
```

## Cómo funciona

`scripts/actualizar-datos.mjs` descarga cada fuente y la guarda en
`public/data/*.json`. La web solo lee esos archivos: no hay servidor ni cuentas.
Si una fuente falla, se conserva su último archivo bueno.

`.github/workflows/datos.yml` lo ejecuta cada día a las 00:17 y a las 12:17 UTC y sube el resultado
a `master`, con lo que Vercel publica la web en https://family-picks-roan.vercel.app.
Antes de tocar el proyecto en tu PC, haz `git pull`. Si una fuente falla, la tarea
queda en rojo en la pestaña Actions.

Secciones: **Pronósticos** (`/`), **En vivo**, **Directos** (`/directos`: el canal de cada partido, con enlace a la web oficial de la cadena), **Deportes** (`/futbol`, `/nba/equipos`…; cada deporte y sus vistas se definen en `src/paginas/Deporte.tsx`), y **Cómo funciona**. El análisis de un partido se abre en cualquiera con `?partido=<id>`.

Las cuotas se actualizan en el navegador (`src/cuotas.ts`): las de DraftKings que publica ESPN, cada 2 minutos las de las próximas 36 horas y cada 10 las demás. Las marcadas con ≈ son estimadas, porque ESPN no publica esa apuesta.

| Sección | Fuente | Qué es |
|---|---|---|
| Pronósticos | ESPN + las fuentes de abajo | `scripts/pronosticos.mjs` une todos los deportes en `pronosticos.json`. Un pick es lo que llega al 65 % |
| En vivo, directos y estadísticas | ESPN | Se piden desde el navegador (`src/directo.ts`), sin servidor. La versión en español de ESPN va minutos por detrás: de ella solo se cogen textos. La telemetría de cada deporte se define en `TELEMETRIA`; si ESPN no mide un partido, se dice y no se estima |
| Fútbol | ESPN | Cuotas sin margen; donde no las hay, modelo propio de goles (`scripts/modelos.mjs`) |
| Tenis | ESPN | Elo propio por circuito (`scripts/modelos.mjs`) |
| Fútbol | Club Elo | Probabilidad 1X2 y ranking, leídos de su página |
| Fútbol | FootyStats | Goles, ambos marcan, córners y tarjetas |
| NFL | nfelo + nflverse | Probabilidad del modelo; cuotas, calendario y EPA |
| College | ESPN | `college()` en `src/calculo.ts`: pronóstico FPI corregido con las cuotas del mercado. Los partidos contra equipos que no son FBS se ven, pero no cuentan como picks |
| NBA | PBP Stats + ESPN | Estimación propia: `nba()` en `src/calculo.ts`; calendario, resultados y cuotas de ESPN |
| Hockey | MoneyPuck + ESPN | Estimación propia: `hockey()` en `src/calculo.ts` (uso no comercial); lo demás, de ESPN |
| Béisbol | Baseball Savant | wOBA y xwOBA por equipo |
| Críquet | Cricsheet | Elo propio, calculado en el script (ODC-By) |

`public/data/pasados-{nba,hockey,nfl,college}.json` compara el último año de pronósticos con los resultados
de ESPN. La tarea diaria apunta los partidos nuevos, rellena los resultados y quita lo que pasa de un
año. Si cambias las fórmulas de `src/calculo.ts`, rehazlos con `npm run pasados -- nba` (o `hockey`,
que descarga unos 130 MB, `nfl` o `college`). Los picks de NBA y hockey piden liga regular y 10 partidos
jugados por equipo, porque es lo único que se ha comprobado.

El fútbol y el tenis guardan su historial en `public/data/historial/<deporte>-AAAA-MM.json`, y `resumen.json`
reúne el acierto de todo. `scripts/estado/` es la memoria de los modelos: la tarea la actualiza con cada resultado,
no la borres. `node scripts/modelos-inicio.mjs` la rehace desde cero junto con los 12 meses de historial (descarga
mucho; úsalo solo si cambias las fórmulas). `public/data/picks.json` es el historial de la portada anterior: tampoco se borra.

FootyStats usa por defecto su clave pública `example` (Premier 2025/26). Con una
clave de pago, crea `.env.local` con `FOOTYSTATS_KEY` y `FOOTYSTATS_SEASON_ID`.

## La versión anterior

El panel de picks con Supabase está en el commit `b1a7672`. Para recuperarlo:
`git checkout b1a7672 -- src index.html package.json package-lock.json README.md`.
`supabase/`, `docs/` y `design-system/` son de esa versión y la web actual no los usa.

18+. Son estimaciones, no garantías.
