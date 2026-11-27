# IA generativa y prompt básico · Taller 1 · Presentación web

Presentación del taller 1 del curso *Inteligencia artificial (IA) generativa para entornos laborales* (Módulo 1,
aprendizajes esperados 1 a 4, Empoderatech): 4 horas y 86 láminas, con reloj de clase, salas con cuenta regresiva y las
cuatro prácticas evaluadas del aula. Es un sitio estático: se publica en Vercel sin paso de compilación.

Estado: **borrador**. Seis láminas son espacios con título para completar (27, 35, 42, 59, 71 y 75) y las imágenes de
los temas 3 y 4 y de las misiones 1, 3 y 4 son provisorias.

## Recorrido

| Hora | Bloque | Min | Láminas |
|---|---|---|---|
| 18:00 | Apertura: bienvenida, aula, dinámica, reglas, normas y Gemini | 15 | 1–12 |
| 18:15 | Tema 1 · Fundamentos de IA generativa | 20 | 13–27 |
| 18:35 | Tema 2 · Prompts efectivos | 20 | 28–36 |
| 18:55 | Salas 1 · Entregas 1 (15 min) y 2 (25 min) | 40 | 37–44 |
| 19:35 | Plenaria 1 | 10 | 45–46 |
| 19:45 | Receso | 20 | 47 |
| 20:05 | Tema 3 · Parámetros de generación | 20 | 48–59 |
| 20:25 | Tema 4 · Validación de resultados | 20 | 60–71 |
| 20:45 | Salas 2 · Entregas 3 (20 min) y 4 (25 min) | 45 | 72–77 |
| 21:30 | Plenaria 2 | 15 | 78–79 |
| 21:45 | Cierre: síntesis, lo que queda del módulo, próxima clase y ticket | 15 | 80–86 |

Los temas 1 y 2 son las láminas de la clase de muestra «IA generativa y prompts efectivos» (17-11-2026), con sus
imágenes y notas. Los temas 3 y 4 siguen la misma estructura con el contenido del aula. La actividad 2 usa la
[planilla de prompts](https://taller-clase2-self.vercel.app/).

## Cómo se presenta

| Acción | Teclado | Pantalla táctil |
|---|---|---|
| Lámina (o paso) siguiente o anterior | → ← (también espacio, Av Pág, Re Pág o la rueda del mouse) | Deslizar a la izquierda o a la derecha |
| Primera o última lámina | Inicio, Fin | — |
| Todas las láminas | O | Botón de cuadrícula |
| Notas del relator | N | Botón de libreta |
| Pantalla completa | F | Botón de pantalla completa |
| Temporizador de la lámina (contra el reloj o cuenta regresiva) | T | Clic en el reloj |
| Reloj de la clase: pausar o reanudar, ajustar un minuto | P, + y − | Botones del reloj |

- **Reloj de la clase** (arriba al centro, solo en la web): un único reloj continuo de 4 horas que no se reinicia al
  cambiar de lámina. Muestra cuánto queda del bloque en pantalla, contado desde que se entró a ese bloque. Parte al
  avanzar desde la portada; se ajusta con −1 / +1, se pausa con P y se reinicia con ↺. Sigue contando aunque se recargue
  la página.
- **Salas:** cada ronda tiene dos cuentas regresivas, una por entrega (15 y 25 minutos; luego 20 y 25). La cuenta sigue
  corriendo aunque se cambie de lámina.
- **Ventana del relator:** abre la misma dirección con `?notas` en otra ventana. Las dos se mueven juntas y comparten
  el reloj; en la videollamada se comparte solo la ventana principal.
- La dirección guarda la lámina (`#12`), así que se puede retomar o compartir una lámina exacta.

## Verla en local

```bash
npx http-server . -p 3112 -c-1
```

Luego abre `http://localhost:3112`.

## Publicarla en Vercel

1. En Vercel, **Add New → Project** e importa este repositorio.
2. **Framework Preset:** `Other`. **Build Command:** vacío. **Output Directory:** `.` (la raíz).
3. **Deploy.**

`.vercelignore` deja fuera de la publicación este README y la lista de imágenes.

## Exportar a PPTX y PDF

Con las herramientas de la skill `presentacion-web-clase`:

```bash
python ~/.claude/skills/presentacion-web-clase/scripts/exportar.py .
```

Deja en `salida/` (fuera del repositorio) el PPTX, el PDF, las capturas y una hoja de contactos.

## Archivos

| Archivo | Qué contiene |
|---|---|
| `index.html` | Las láminas, las ventanas emergentes y la configuración de la clase (título, pie y plan de tiempos). |
| `css/marca.css` | Colores, letras y arcos de la marca. |
| `css/motor.css` y `js/motor.js` | El motor de la presentación: no se editan por clase. |
| `css/clase.css` | Estilos propios de esta clase: espacios por completar y láminas de entrega. |
| `img/` | Imágenes de la clase, logos y QR. |
| `IMAGENES.md` | Lo que debe mostrar cada imagen provisoria, para generarla. |
| `fonts/` | Varela Round y Montserrat (licencia SIL OFL, ver `OFL-*.txt`). |

## Créditos

- Imágenes: generadas con Google Flow (Nano Banana) para la clase de muestra, salvo el logo de Empoderatech y la captura
  del artículo de Vaswani y otros (2017). Las de los temas 3 y 4 y las de las misiones 1, 3 y 4 son provisorias.
- Íconos de [Lucide](https://lucide.dev) (licencia ISC).
- Marca Empoderatech: noche `#00060F`, frambuesa `#BE3455`, celeste `#3D9BE9` y grafito `#40444B`; títulos en Varela
  Round y texto en Montserrat.
