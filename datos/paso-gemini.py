"""Integra la guillotina (54), el multiverso (55) y la batalla de prompts (35). Se puede correr más de una vez."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from integrar import cabecera, cargar, datos, envolver, guardar, parrafos, reemplazar  # noqa: E402

s = cargar()
s = cabecera(s, css=['exp-guillotina.css', 'exp-multiverso.css', 'exp-batalla.css'],
             js=['datos-gemini.js', 'exp-guillotina.js', 'exp-multiverso.js', 'exp-batalla.js'])

s = envolver(
    s, 'Longitud: el tope corta, la instrucción orienta', 'guillotina', 'Tema 3 · Laboratorio de longitud',
    'La guillotina: cortar no es resumir',
    '<p><b>La guillotina</b> (Q y W mueven el tope, R reinicia). A la izquierda, la respuesta real de Gemini al '
    'instructivo de rendición, cortada por un tope de salida: baja el tope y mira qué reglas se pierden y cómo queda '
    'cortada a mitad de frase. A la derecha, la respuesta real al mismo pedido con «en máximo 50 palabras»: conserva '
    'las seis reglas. Pregunta al chat: ¿cuál le mandarías a las personas nuevas?</p>')

s = envolver(
    s, 'Iteración: regenerar o ajustar', 'multiverso', 'Tema 3 · Laboratorio de iteración',
    'El multiverso de las respuestas',
    '<p><b>El multiverso</b> (G regenera, D marca las diferencias, A ajusta el pedido, R reinicia). Son tres respuestas '
    'reales de Gemini al mismo pedido, cada una en una conversación nueva. Pide en el chat cuál enviarían y márcala con '
    '«Elegir esta». Después ajusta el pedido: cambia una parte (día y hora arriba, dudas a Andrés) y cambia la '
    'respuesta.</p>')

if 'data-titulo="De la versión 1 a la versión 2"' in s:
    R = datos()
    t1 = parrafos(
        R['agua-vago']['texto'],
        marcas=[('hoy', 'mal'), ('[Hora de inicio]', 'mal'), ('[Hora de término]', 'mal'),
                ('[motivo, ej: trabajos de mantención / corte programado en el sector]', 'mal')],
        vinetas=['Juntar agua con anticipación para consumo básico y uso de baños.',
                 'Mantener las llaves cerradas durante el corte para evitar inconvenientes al restablecerse el servicio.'],
        negritas=['AVISO DE CORTE DE AGUA 🚰'])
    t2 = parrafos(
        R['agua-completo']['texto'],
        marcas=[('Asunto:', 'bien'), ('este viernes', 'bien'), ('entre las 9:00 y las 13:00 horas', 'bien'),
                ('trabajos de mantención', 'bien')],
        vinetas=['Juntar agua previamente para consumo o uso básico.', 'Utilizar los sanitarios antes de las 9:00 horas.',
                 'Mantener las llaves bien cerradas durante el corte.'])
    nuevo = f'''<section class="slide" data-titulo="Batalla de prompts" data-parte="Tema 2 · Prompts efectivos">
  <header class="cab"><p class="kicker">Tema 2 · De la versión 1 a la versión 2</p><h1>Batalla de prompts</h1></header>
  <div class="bat crece" data-exp="batalla">
    <article class="bat-col v1">
      <p class="bat-et"><span class="bat-n">1</span> Versión 1</p>
      <p class="bat-prompt">«Haz un aviso del corte de agua.»</p>
      <div class="bat-resp"><p class="bat-et-r">Respuesta de Gemini</p><div class="bat-txt">{t1}</div></div>
    </article>
    <div class="bat-vs" aria-hidden="true">VS</div>
    <article class="bat-col v2">
      <p class="bat-et"><span class="bat-n">2</span> Versión 2</p>
      <p class="bat-prompt"><span class="tag c-ceo">Rol</span> Actúa como asistente administrativo de una constructora. <span class="tag c-fr">Contexto</span> Debo avisar al equipo que el viernes no habrá agua en la oficina de 9:00 a 13:00 por mantención. <span class="tag c-bl">Tarea</span> Redacta el aviso <span class="tag c-en">Formato</span> como correo con asunto, en máximo 80 palabras y con 3 recomendaciones en viñetas. <span class="tag c-gr">Restricciones</span> Tono cordial; no inventes datos que no te di.</p>
      <div class="bat-resp"><p class="bat-et-r">Respuesta de Gemini</p><div class="bat-txt">{t2}</div></div>
    </article>
  </div>
  <div class="bat-pie">
    <div class="chat"><svg class="i"><use href="#i-message-circle"/></svg><span>¿Cuál gana? Vota 1 o 2 en el chat antes de destapar.</span></div>
    <div class="bat-porque"><p><b>Versión 1:</b> la IA rellenó lo que no le dijiste. Inventó «hoy» y dejó el horario y el motivo entre corchetes.</p><p><b>Versión 2:</b> respeta el día, el horario y el motivo, con asunto y tres viñetas.</p></div>
    <button type="button" class="btn-inst bat-explicar solo-web">Ver por qué <kbd>E</kbd></button>
  </div>
  <p class="fuente">Respuestas reales de Gemini (4 Hydrogen, 27-11-2026), copiadas tal cual, cada una en una conversación nueva.</p>
  <aside class="notas"><p><b>Batalla</b> (1 y 2 destapan cada respuesta, E explica, R reinicia). Lee las dos versiones y pide que voten en el chat cuál dará mejor respuesta, antes de destapar.</p><p>La versión 1 obligó a la IA a adivinar: inventó «hoy» y dejó corchetes. La versión 2 trae rol, contexto, tarea, formato y restricciones. Para la entrega 2: la versión 2 corrige lo que falló en la 1, y las dos líneas dicen qué cambió.</p><p>Si quieres, hazlo también en vivo en Gemini con una tarea del grupo.</p></aside>
</section>'''
    s = reemplazar(s, 'De la versión 1 a la versión 2', nuevo)

guardar(s)
print('listo')
