# Web de cuotas justas: identidad (desde 2026-12-29)

Anula a MASTER.md en color, tipografía y logo. El código manda: `src/estilos.css`.

**Idea:** un marcador de luces. Una luz es un partido: encendida acierta, apagada falla. Los fallos siempre se ven, también en el logo.

| Uso | Claro | Oscuro |
|---|---|---|
| Franja y menú (ciruela) | `#4e1343` / `#3c0d33` | `#3f1036` / `#2d0a26` |
| Luces (ámbar), solo sobre ciruela | `#ffd23f` | `#ffd23f` |
| Botones y selección | `#6d1b5d` | `#ffd23f` |
| Fondo / papel | `#f8f4f7` / `#fff` | `#160a13` / `#23121f` |

- **Verde y rojo** solo significan acierto y fallo (o compensa y no compensa). Nunca son color de marca. Siempre van con texto.
- **Logo:** F de 3 × 5 luces, 8 encendidas y 7 apagadas (`Logo` en `src/Piezas.tsx`, `public/favicon.svg`). Siempre sobre ciruela.
- **Letra:** Archivo. Títulos anchos (122 %), texto normal, cifras estrechas (88 %).
- **Formas:** lo que se pulsa es redondo; los paneles llevan 14 px y no tienen sombra.
- **Luces:** tablón de los últimos 600 picks (`Luces`), 20 por pick (`Veinte`), 10 por casilla. Siempre son datos, nunca adorno.
