"""Rellena las láminas que estaban «por completar»: ejemplos resueltos (entregas 1, 3 y 4), plantillas y ticket."""
import html
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from integrar import cargar, datos, guardar, reemplazar, seccion  # noqa: E402

s = cargar()
R = datos()
e = lambda t: html.escape(t, quote=False)  # noqa: E731
T1 = 'Tema 1 · Fundamentos de IA generativa'
T3 = 'Tema 3 · Parámetros de generación'
T4 = 'Tema 4 · Validación de resultados'
S1 = 'Salas 1 · Entregas 1 y 2'
S2 = 'Salas 2 · Entregas 3 y 4'

# ---------- 27 · Ejemplo resuelto de la entrega 1 ----------
e1 = f'''<section class="slide" data-titulo="Así se ve una entrega 1 lograda" data-parte="{T1}">
  <header class="cab"><p class="kicker">Tema 1 · Ejemplo resuelto</p><h1>Así se ve una entrega 1 lograda</h1></header>
  <div class="dos-col crece" style="--cols:minmax(0,1fr) 300px;--gap:24px;--alinea:stretch">
    <article class="hoja-doc anim" style="--d:1">
      <p class="hd-tit">Tres usos y dos límites en mi cargo</p>
      <p class="hd-meta">Camila · asistente administrativa en una constructora (ejemplo ficticio)</p>
      <h4>1 · Cómo genera sus respuestas</h4>
      <p>Escribe prediciendo, palabra por palabra, la continuación más probable según los patrones que aprendió de muchísimos textos. No consulta una base de verdades: por eso puede sonar segura y equivocarse.</p>
      <h4>2 · Tipos de IA generativa</h4>
      <p><b>Lenguaje:</b> textos, como correos y resúmenes. <b>Imagen:</b> imágenes desde una descripción. <b>Audio:</b> voz y música. <b>Multimodal:</b> combina, por ejemplo, de una foto a una tabla.</p>
      <h4>3 · Usos y límites en mi semana</h4>
      <table>
        <tr><th></th><th>Tarea de mi cargo</th><th>Ejemplo</th></tr>
        <tr><td class="k">Uso 1</td><td>Responder a un proveedor que pregunta por un pago</td><td>Borrador del correo; reviso la fecha antes de enviar</td></tr>
        <tr><td class="k">Uso 2</td><td>Resumir el instructivo de rendición de gastos</td><td>Seis puntos para dos personas nuevas</td></tr>
        <tr><td class="k">Uso 3</td><td>Ilustrar un aviso sobre el orden de la oficina</td><td>Imagen simple, sin texto adentro</td></tr>
        <tr><td class="k">Límite 1</td><td>Puede inventar datos con seguridad</td><td>El horario de una oficina pública: lo confirmo en su sitio</td></tr>
        <tr><td class="k">Límite 2</td><td>No sabe lo que cambió después de su fecha de corte</td><td>Un requisito de un trámite que cambió este año</td></tr>
      </table>
    </article>
    <div class="lado-rubrica anim" style="--d:2">
      <p class="mini-et">Cómo cumple la rúbrica</p>
      <div class="criterio"><p class="peso">45 %</p><p>Partes 1 y 2: con sus palabras y con los tipos.<span class="cumple">✓</span></p></div>
      <div class="criterio"><p class="peso">45 %</p><p>Parte 3: tareas concretas y límites propios de la IA.<span class="cumple">✓</span></p></div>
      <div class="criterio"><p class="peso">10 %</p><p>Sin nombres, RUT ni montos reales.<span class="cumple">✓</span></p></div>
    </div>
  </div>
  <aside class="notas"><p>Ejemplo ficticio armado para la clase con las tareas de la semana de Camila (práctica autoevaluada del tema 1). Recórrelo con la rúbrica: la parte 1 está en sus palabras; los usos son tareas concretas; los límites son de la IA generativa, no del tiempo ni de la empresa.</p><p>Ojo: pasar a una tabla una ficha con RUT y cuenta bancaria no es un buen uso, por los datos.</p></aside>
</section>'''
s = reemplazar(s, 'Así se ve una entrega 1 lograda', e1)

# ---------- 42 y 75 · Plantillas de entrega ----------
def plantillas(titulo_lam, parte, kicker, n1, t1, n2, t2):
    return f'''<section class="slide" data-titulo="{titulo_lam}" data-parte="{parte}">
  <div class="abre">
    <div class="col">
      <p class="kicker anim">{kicker}</p>
      <h1 class="titulo-xl anim" style="--d:1">Abre tus plantillas</h1>
      <a class="url-grande anim" style="--d:2" href="plantillas/" target="_blank" rel="noopener"><svg class="i"><use href="#i-link"/></svg><span>clase-1-bice.vercel.app/plantillas</span></a>
      <div class="acciones anim" style="--d:3">
        <a class="btn" href="plantillas/entrega-{n1}.docx" download><svg class="i"><use href="#i-download"/></svg><span>Entrega {n1}: {t1}</span></a>
        <a class="btn sec" href="plantillas/entrega-{n2}.docx" download><svg class="i"><use href="#i-download"/></svg><span>Entrega {n2}: {t2}</span></a>
      </div>
    </div>
    <figure class="card qr anim" style="--d:3"><img src="img/qr-plantillas.png" alt="Código QR que abre clase-1-bice.vercel.app/plantillas"><figcaption>o escanéalo con tu celular</figcaption></figure>
  </div>
  <aside class="notas"><p>Plantillas de Word de una página, con las partes exactas de «Lo que entregas». Se abren también en Google Docs. Que cada persona baje la suya antes de entrar a la sala.</p></aside>
</section>'''

s = reemplazar(s, 'Abre tus plantillas: entregas 1 y 2',
               plantillas('Abre tus plantillas: entregas 1 y 2', S1, 'Salas · Entregas 1 y 2', 1, 'ficha', 2, 'prompt'))
s = reemplazar(s, 'Abre tus plantillas: entregas 3 y 4',
               plantillas('Abre tus plantillas: entregas 3 y 4', S2, 'Salas · Entregas 3 y 4', 3, 'configuración', 4, 'validación'))

# ---------- 59 · Ejemplo de la entrega 3 ----------
a25, a100 = R['aviso-25'], R['aviso-100']
consigna = a25['prompt'].replace('máximo 25 palabras', 'máximo __ palabras')
e3 = f'''<section class="slide" data-titulo="Ejemplo: la misma consigna, dos configuraciones" data-parte="{T3}">
  <header class="cab"><p class="kicker">Tema 3 · Ejemplo antes de las salas</p><h1>La misma consigna, dos configuraciones</h1></header>
  <article class="hoja-doc crece anim" style="--d:1">
    <p><b>Objetivo:</b> avisar al equipo por WhatsApp que el viernes hay inventario, para que se lea de un vistazo en el celular. <b>Parámetro: longitud</b>, porque el aviso se lee en el celular y lo importante es el día, la hora y que no hay despachos.</p>
    <p class="mono">{e(consigna)}</p>
    <table>
      <tr><th style="width:18%"></th><th>A · máximo 25 palabras</th><th>B · máximo 100 palabras</th></tr>
      <tr><td class="k">Salida</td><td>{e(a25['texto'])}</td><td>{e(a100['texto']).replace(chr(10)+chr(10), '<br>')}</td></tr>
    </table>
    <p><b>Elijo la A:</b> trae el día, el horario y que no habrá despachos, y se lee sin bajar. La B agrega una indicación que no di (<mark>adelantar las entregas a la mañana</mark>) y es larga para el grupo.</p>
  </article>
  <div class="chat anim" style="--d:2"><svg class="i"><use href="#i-message-circle"/></svg><span>¿Tú cuál elegirías para tu equipo? Escríbelo en el chat.</span></div>
  <p class="fuente">Salidas reales de Gemini (4 Hydrogen, 27-11-2026), cada una en una conversación nueva; solo cambió el largo pedido.</p>
  <aside class="notas"><p>Es la tabla de la entrega 3 resuelta con Andrés (ficticio): objetivo y parámetro arriba, la misma consigna, dos salidas y una elección con una diferencia concreta.</p><p>Si hay tiempo, hazlo en vivo con otra tarea del grupo, cada prueba en una conversación nueva.</p></aside>
</section>'''
s = reemplazar(s, 'Ejemplo: la misma consigna, dos configuraciones', e3)

# ---------- 71 · Ejemplo de la entrega 4 ----------
vac = R['vacaciones']
txt = e(vac['texto'])
f1 = e('tienen derecho a 15 días hábiles de vacaciones (feriado legal) al año')
f2 = e('tras 10 años trabajados (continuos o no, con uno o varios empleadores) sumas un día adicional por cada tres nuevos años de servicio')
assert f1 in txt and f2 in txt
txt = txt.replace(f1, f'<mark>[1] {f1}</mark>').replace(f2, f'<mark>[2] {f2}</mark>')
e4 = f'''<section class="slide" data-titulo="Ejemplo: una respuesta validada" data-parte="{T4}">
  <header class="cab"><p class="kicker">Tema 4 · Ejemplo antes de las salas</p><h1>Una respuesta validada, paso a paso</h1></header>
  <article class="hoja-doc crece anim" style="--d:1">
    <p><b>Consulta:</b> «{e(vac['prompt'])}» · <b>Respuesta de Gemini:</b> {txt}</p>
    <table>
      <tr><th style="width:4%">N.º</th><th style="width:34%">Fuente 1</th><th style="width:34%">Fuente 2</th><th>Decisión</th></tr>
      <tr><td class="k">1</td><td>Código del Trabajo, art. 67: con más de un año de servicio, 15 días hábiles. <a href="https://www.bcn.cl/leychile/navegar?idNorma=207436">bcn.cl/leychile</a></td><td>Dirección del Trabajo: lo mismo, con remuneración íntegra. <a href="https://www.dt.gob.cl/portal/1628/w3-article-60183.html">dt.gob.cl</a></td><td><span class="ok">Mantener</span></td></tr>
      <tr><td class="k">2</td><td>Código del Trabajo, art. 68: de empleadores anteriores solo valen hasta 10 años. <a href="https://www.bcn.cl/leychile/navegar?idNorma=207436">bcn.cl/leychile</a></td><td>Dirección del Trabajo: los 3 nuevos años se cuentan con el empleador actual. <a href="https://www.dt.gob.cl/portal/1628/w3-article-60194.html">dt.gob.cl</a></td><td><span class="corr">Corregir</span>: le faltan dos condiciones</td></tr>
    </table>
    <p><b>Versión corregida:</b> con más de un año de servicio te corresponden 15 días hábiles de vacaciones al año, con remuneración íntegra. Con 10 años de trabajo, con uno o más empleadores, sumas un día por cada tres nuevos años trabajados con tu empleador actual; de empleadores anteriores se reconocen hasta diez años.</p>
  </article>
  <div class="chat anim" style="--d:2"><svg class="i"><use href="#i-message-circle"/></svg><span>¿Qué afirmación revisarías tú? Escríbelo en el chat.</span></div>
  <p class="fuente">Respuesta real de Gemini (4 Hydrogen, 27-11-2026). Fuentes leídas el 27-11-2026: Código del Trabajo (BCN) y Dirección del Trabajo.</p>
  <aside class="notas"><p>Es la entrega 4 resuelta: la respuesta, dos afirmaciones con dos fuentes cada una, la decisión y la versión corregida. La afirmación 1 se mantiene; la 2 se corrige porque omite dos condiciones del feriado progresivo.</p><p>Lo demás de la respuesta (las vacaciones proporcionales) no se verificó, así que no va en la versión corregida.</p></aside>
</section>'''
s = reemplazar(s, 'Ejemplo: una respuesta validada', e4)

# ---------- 83 · Ticket de salida: sin espacio por completar ----------
a, b = seccion(s, 'Ticket de salida')
sec = s[a:b]
viejo = sec[sec.index('  <p class="pc-chip'):sec.index('</p>', sec.index('  <p class="pc-chip')) + 4]
sec = sec.replace(viejo, '  <div class="chat anim" style="--d:3"><svg class="i"><use href="#i-message-circle"/></svg><span>Responde las dos en el chat antes de salir.</span></div>')
sec = sec.replace('<p>Por completar: el formulario del ticket (en el aula o en Google Forms). Mientras tanto, que respondan en el chat.</p>',
                  '<p>Que respondan las dos preguntas en el chat; copia el chat al terminar para leer las respuestas. Si después quieres un formulario, se agrega un enlace aquí.</p>')
s = s[:a] + sec + s[b:]

guardar(s)
print('listo')
