# FamilyPicks

Web de uso personal con probabilidades y cuotas justas por deporte, y un boleto
que calcula el valor esperado contra la cuota de tu casa de apuestas.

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

`.github/workflows/datos.yml` lo ejecuta cada día a las 12:17 UTC y sube el resultado
a `master`, con lo que Vercel publica la web en https://family-picks-roan.vercel.app.
Antes de tocar el proyecto en tu PC, haz `git pull`. Si una fuente falla, la tarea
queda en rojo en la pestaña Actions.

La web tiene cuatro secciones: **Picks** (`/`), **Deportes** (`/futbol`, `/nba/equipos`…; cada deporte y sus vistas se definen en `src/paginas/Deporte.tsx`), **Resultados** (`/resultados`, los últimos 12 meses contra ESPN) y **Cómo funciona**.

| Sección | Fuente | Qué es |
|---|---|---|
| Picks (portada) | Club Elo, nfelo y las estimaciones propias de college, NBA y hockey | Lo que llega al 65 % o más. `public/data/picks.json` guarda también el historial de aciertos y fallos: no lo borres |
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

FootyStats usa por defecto su clave pública `example` (Premier 2025/26). Con una
clave de pago, crea `.env.local` con `FOOTYSTATS_KEY` y `FOOTYSTATS_SEASON_ID`.

## La versión anterior

El panel de picks con Supabase está en el commit `b1a7672`. Para recuperarlo:
`git checkout b1a7672 -- src index.html package.json package-lock.json README.md`.
`supabase/`, `docs/` y `design-system/` son de esa versión y la web actual no los usa.

18+. Son estimaciones, no garantías.
