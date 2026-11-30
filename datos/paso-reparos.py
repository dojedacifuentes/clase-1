"""Reparos del relator a la presentación (29-11-2026). Aplica los cambios a index.html.

Cada paso busca la lámina por su data-titulo y no hace nada si el cambio ya está (se puede correr de nuevo).
Las respuestas de Gemini que se muestran salen tal cual de datos/gemini-respuestas.json (27-11-2026).

  python datos/paso-reparos.py
"""
import html
import json
import re

from integrar import cargar, guardar, seccion

RESP = json.loads((__import__('pathlib').Path(__file__).resolve().parent / 'gemini-respuestas.json')
                  .read_text(encoding='utf-8'))['respuestas']
PARTE1 = 'Tema 1 · Fundamentos de IA generativa'
PARTE2 = 'Tema 2 · Prompts efectivos'
PARTE3 = 'Tema 3 · Parámetros de generación'
PARTE4 = 'Tema 4 · Validación de resultados'
SALAS1 = 'Salas 1 · Entregas 1 y 2'
SALAS2 = 'Salas 2 · Entregas 3 y 4'


def esc(t):
    return html.escape(t, quote=False)


def parrafos(t):
    return ''.join(f'<p>{esc(p)}</p>' for p in t.split('\n\n') if p.strip())


def palabras(t):
    return len(re.findall(r"[A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9][A-Za-zÁÉÍÓÚÜÑáéíóúüñ0-9:.,$%-]*", t))


def hay(s, titulo):
    return f'data-titulo="{titulo}"' in s


def reemplazar(s, titulo, nuevo):
    a, b = seccion(s, titulo)
    a = s.rindex('\n', 0, a) + 1           # incluye el comentario de la lámina, si está en la línea anterior
    previo = s.rfind('<!--', 0, a)
    if previo != -1 and s[previo:a].strip().endswith('-->') and '\n' not in s[previo:a].strip():
        a = previo
    return s[:a] + nuevo.strip('\n') + s[b:]


def antes(s, titulo, nuevo):
    a, _ = seccion(s, titulo)
    previo = s.rfind('<!--', 0, a)
    if previo != -1 and '\n' not in s[previo:a].strip() and s[previo:a].strip().endswith('-->'):
        a = previo
    return s[:a] + nuevo.strip('\n') + '\n\n' + s[a:]


def despues(s, titulo, nuevo):
    _, b = seccion(s, titulo)
    return s[:b] + '\n\n' + nuevo.strip('\n') + s[b:]


def quitar(s, titulo):
    a, b = seccion(s, titulo)
    previo = s.rfind('<!--', 0, a)
    if previo != -1 and '\n' not in s[previo:a].strip() and s[previo:a].strip().endswith('-->'):
        a = previo
    while s[b:b + 1] == '\n':
        b += 1
    return s[:a] + s[b:]


def giro(ico, titulo, frente, dorso_t, dorso, d, chip=''):
    chip_html = f'<span class="gs-chip {chip[0]}">{chip[1]}</span>' if chip else ''
    q = f'<span class="giro-q">{frente}</span>' if frente else ''
    return (f'    <button type="button" class="giro anim" style="--d:{d}"><span class="giro-int">\n'
            f'      <span class="cara frente"><span class="giro-ico">{ico}</span><span class="giro-t">{titulo}</span>{q}'
            f'<span class="giro-pista"><svg class="i"><use href="#i-repeat"/></svg>Clic para girar</span></span>\n'
            f'      <span class="cara dorso">{chip_html}<span class="giro-t">{dorso_t}</span><span class="giro-d">{dorso}</span></span>\n'
            f'    </span></button>\n')


# ───────────────────────────── TEMA 1 ─────────────────────────────

L15_INTEL = f'''<!-- 15 · ¿Cuál de estos es inteligente? (reparo 29-11: plantear que la inteligencia es difícil de definir) -->
<section class="slide" data-titulo="¿Qué es ser inteligente?" data-parte="{PARTE1}">
  <header class="cab"><p class="kicker">Tema 1 · Antes de la IA, la inteligencia</p><h1>¿Cuál de estos es inteligente?</h1></header>
  <div class="grid-4 intel crece">
{giro('🧮', 'Una calculadora', 'Multiplica números enormes en un instante.', 'Calcula, pero…', 'Si inteligencia es resolver rápido, sí. Pero no sabe qué está sumando ni para qué.', 1)}{giro('🐕', 'Un perro', 'Entiende tu tono de voz y aprende rutinas.', 'Aprende, pero…', 'Si inteligencia es aprender y adaptarse, sí. Pero no podría hacer tu planilla.', 2)}{giro('🗺️', 'El GPS del celular', 'Busca la ruta más rápida y la cambia si hay taco.', 'Planifica, pero…', 'Si inteligencia es resolver problemas, sí. Pero solo sabe de calles y tiempos.', 3)}{giro('✨', 'Gemini', 'Escribe un correo en segundos.', 'Escribe, pero…', 'Si inteligencia es usar el lenguaje, parece. Pero predice palabras probables y puede inventar.', 4)}  </div>
  <div class="banda anim" style="--d:5"><span class="ico-b">🤔</span><p><b>Depende de qué llames inteligencia.</b> Ni los expertos se ponen de acuerdo: Legg y Hutter reunieron unas 70 definiciones.</p></div>
  <p class="fuente">Fuente: Legg y Hutter (2007), «A collection of definitions of intelligence».</p>
  <aside class="notas"><p>Plantea el problema antes de dar nombres: pregunta en el chat cuál de los cuatro es inteligente y gira cada tarjeta cuando lleguen dos o tres respuestas.</p><p>Cada uno parece inteligente según una definición distinta: resolver rápido, aprender, planificar o usar el lenguaje. Ninguna definición los deja contentos a todos.</p><p>Remate: ni los expertos se ponen de acuerdo; Legg y Hutter (2007) reunieron unas 70 definiciones de inteligencia y concluyeron que no hay una estándar. Entonces, ¿qué estamos llamando «inteligencia artificial»? Eso responde la lámina siguiente.</p></aside>
</section>'''

L15_TECNICO = f'''<!-- 16 · En sentido técnico, la IA de hoy es machine learning (era la lámina «¿Qué es la inteligencia artificial?») -->
<section class="slide" data-titulo="En sentido técnico, IA es machine learning" data-parte="{PARTE1}">
  <figure class="media-der"><img src="img/ia-red-neuronal.jpg" alt="Visualización de una red neuronal: nodos en capas unidos por líneas de luz"></figure>
  <div class="col ancho-txt">
    <p class="kicker anim">Tema 1 · En sentido técnico</p>
    <h1 class="anim" style="--d:1">Lo que hoy llamamos IA es machine learning</h1>
    <p class="lead anim" style="--d:2">Suena poco romántico, pero el nombre nació como una metáfora para atraer financiamiento: lo de <b>«inteligente»</b> es más marketing que realidad tecnológica.</p>
    <div class="destacado anim" style="--d:3"><svg class="i"><use href="#i-cpu"/></svg><p>Hoy, en sentido estricto, «IA» alude a <b>machine learning</b>: algoritmos que aprenden de los datos.</p></div>
    <p class="humor anim" style="--d:4">😄 No es magia ni un cerebro: son matemáticas con muchísimos ejemplos.</p>
  </div>
  <p class="fuente">Fuente: McCarthy, Minsky, Rochester y Shannon (1955/2006), propuesta del proyecto de Dartmouth.</p>
  <aside class="notas"><p>La etiqueta «inteligencia artificial» nació como metáfora para atraer financiamiento, en una época sin datos ni cómputo suficientes para los algoritmos de machine learning. El término aparece en la primera frase de la propuesta que McCarthy, Minsky, Rochester y Shannon firmaron el 31 de agosto de 1955 para un estudio de verano en Dartmouth.</p><p>Idea clave: hoy, en sentido estricto, «IA» es machine learning.</p><p>Pregunta al chat: ¿qué IA usaste esta semana sin darte cuenta?</p></aside>
</section>'''

L15_ML = f'''<!-- 17 · Machine learning, en simple (reparo 29-11: el esquema antes del laboratorio) -->
<section class="slide" data-titulo="Machine learning, en simple" data-parte="{PARTE1}">
  <header class="cab"><p class="kicker">Tema 1 · Machine learning, en simple</p><h1>¿Qué es el machine learning?</h1><p class="lead">En vez de escribirle las reglas, le muestras <b>ejemplos</b> y la máquina encuentra los patrones.</p></header>
  <div class="ml-esq crece">
    <div class="ml-fila anim" style="--d:2">
      <p class="ml-et">Programa tradicional</p>
      <div class="ml-caja"><span class="ml-ico">✍️</span><b>Reglas</b><span>las escribe una persona</span><span class="ml-ej">«Si dice "gratis", es spam»</span></div>
      <span class="ml-mas" aria-hidden="true">+</span>
      <div class="ml-caja"><span class="ml-ico">📩</span><b>Datos</b><span>un correo nuevo</span></div>
      <span class="ml-flecha" aria-hidden="true"></span>
      <div class="ml-caja res"><span class="ml-ico">✅</span><b>Respuesta</b><span>spam o no spam</span></div>
    </div>
    <div class="ml-fila clave anim" style="--d:3">
      <p class="ml-et">Machine learning</p>
      <div class="ml-caja"><span class="ml-ico">📚</span><b>Ejemplos</b><span>miles de correos ya marcados «spam» o «no spam»</span></div>
      <span class="ml-flecha" aria-hidden="true"></span>
      <div class="ml-caja"><span class="ml-ico">🔁</span><b>Entrenamiento</b><span>busca lo que se repite</span></div>
      <span class="ml-flecha" aria-hidden="true"></span>
      <div class="ml-caja res"><span class="ml-ico">🧩</span><b>Modelo</b><span>las reglas las encontró la máquina</span></div>
      <span class="ml-flecha" aria-hidden="true"></span>
      <div class="ml-caja res2"><span class="ml-ico">🔮</span><b>Predicción</b><span>correo nuevo: 97 % spam (ejemplo)</span></div>
    </div>
  </div>
  <p class="fuente">Fuente: Google (2026d), «¿Qué es el aprendizaje automático?».</p>
  <aside class="notas"><p>Compara las dos filas. En un programa tradicional, una persona escribe las reglas («si dice gratis, es spam»). En machine learning, le das miles de ejemplos ya marcados y el entrenamiento encuentra las reglas solo: el resultado es un modelo que predice. El 97 % es un ejemplo.</p><p>Pregunta al chat: ¿dónde te topas con machine learning? Pista: tu correo, tu banco, tu app de música.</p><p>Google lo define como «el proceso de entrenar un software, llamado modelo, para que realice predicciones útiles o genere contenido […] a partir de datos» (Google, 2026d).</p><p>En la lámina siguiente lo entrenan ustedes.</p></aside>
</section>'''

GEN_SN = f'''<!-- 23 · ¿Es IA generativa? (reparo 29-11: era «¿Qué es (y qué no es) la IA generativa?»; ahora se aplica lo aprendido) -->
<section class="slide" data-titulo="¿Es IA generativa?" data-parte="{PARTE1}">
  <header class="cab"><p class="kicker">Tema 1 · Aplícalo · Vota en el chat antes de girar</p><h1>¿Es IA generativa o no?</h1></header>
  <div class="grid-3 gen-sn crece">
{giro('📩', 'Tu correo manda una promoción a spam', '', 'Clasifica', 'Lo mismo que el filtro que entrenaste: decide entre dos categorías.', 1, ('no', 'IA, pero no generativa'))}{giro('✍️', 'Gemini redacta el acta con tus notas de la reunión', '', 'Crea un texto nuevo', 'Con lo que le diste. Antes de enviarla, la revisas tú.', 2, ('si', 'Sí, IA generativa'))}{giro('🧮', 'La planilla suma la columna de montos', '', 'Es una fórmula', 'Alguien la escribió y siempre hace lo mismo: no aprende de datos.', 3, ('nada', 'No es IA'))}{giro('🎬', 'Netflix te sugiere una serie', '', 'Recomienda', 'Elige algo que ya existe, según lo que has visto.', 4, ('no', 'IA, pero no generativa'))}{giro('🖼️', 'Canva crea la imagen para el afiche de reciclaje', '', 'Genera una imagen nueva', 'A partir de tu descripción. Igual revisas qué puedes publicar.', 5, ('si', 'Sí, IA generativa'))}{giro('🔓', 'Tu celular se desbloquea con tu cara', '', 'Reconoce', 'Compara tu rostro con el que guardó: no crea nada nuevo.', 6, ('no', 'IA, pero no generativa'))}  </div>
  <div class="banda anim" style="--d:7"><span class="ico-b">💡</span><p><b>Genera algo nuevo:</b> texto, imagen, audio o código. Propone borradores; no es una persona, ni un buscador, ni infalible. <b>La IA propone, tú decides.</b></p></div>
  <p class="fuente">Fuentes: Google (s. f.-f), «¿Qué es la IA multimodal?»; Miao y Holmes (2024), UNESCO; National Institute of Standards and Technology (2024).</p>
  <aside class="notas"><p>Aplica lo del tema con casos de oficina. Para cada uno pide en el chat «sí», «IA pero no generativa» o «no es IA», y gira la tarjeta. Usa los tipos de la lámina «Tipos de IA»: clasifica, reconoce, recomienda o genera.</p><p>Cierra con lo que antes estaba en esta lámina: la IA generativa es un asistente para borradores (redactar, resumir, ordenar y reformular), como Gemini, ChatGPT o Copilot. No es una persona (no entiende ni tiene intenciones), no es un buscador (no siempre consulta fuentes), no es infalible (puede inventar con total seguridad) y no es tu reemplazo (no conoce tu oficina ni tu criterio). La IA propone, tú decides.</p></aside>
</section>'''

MITO = f'''<!-- 24 · Mito o realidad (reparo 29-11: afirmaciones menos obvias) -->
<section class="slide" data-titulo="¿Mito o realidad?" data-parte="{PARTE1}">
  <header class="cab"><p class="kicker">Interactivo · Vota en el chat: 👍 realidad o 👎 mito</p><h1>¿Mito o realidad?</h1></header>
  <div class="grid-3 crece">
    <article class="card contra-reloj anim" style="--d:1" data-segundos="15">
      <p class="mini-et">Afirmación 1</p>
      <p class="frase">«Si le pides la fuente, la fuente existe.»</p>
      <div class="respuesta" hidden><p class="veredicto-chip chip-no">Mito</p><p class="explica">También puede inventar referencias. A un abogado de Nueva York lo sancionaron por citar fallos que ChatGPT inventó.</p></div>
    </article>
    <article class="card contra-reloj anim" style="--d:2" data-segundos="15">
      <p class="mini-et">Afirmación 2</p>
      <p class="frase">«Si no sabe algo, te dice "no sé".»</p>
      <div class="respuesta" hidden><p class="veredicto-chip chip-no">Mito (casi siempre)</p><p class="explica">Tiende a adivinar: su entrenamiento premia dar una respuesta más que reconocer que no sabe.</p></div>
    </article>
    <article class="card contra-reloj anim" style="--d:3" data-segundos="15">
      <p class="mini-et">Afirmación 3</p>
      <p class="frase">«Lo que escribes en Gemini puede leerlo una persona.»</p>
      <div class="respuesta" hidden><p class="veredicto-chip chip-si">Realidad</p><p class="explica">Revisores humanos pueden leer conversaciones para mejorar el servicio. No pegues datos personales ni de tu empresa.</p></div>
    </article>
  </div>
  <p class="fuente">Fuentes: Mata v. Avianca (2023); OpenAI (2025), «Por qué alucinan los modelos de lenguaje»; Google (2026a), «Centro de privacidad de las Apps con Gemini».</p>
  <aside class="notas"><p>Lee la afirmación y haz clic en su reloj: tienen 15 segundos para votar en el chat con 👍 o 👎. Al terminar, la respuesta aparece sola (un clic en el reloj la muestra antes).</p><p>1. Mata v. Avianca (Nueva York, 2023): un abogado presentó un escrito con fallos inventados por ChatGPT y fue sancionado. Pedir la fuente no basta: hay que abrirla.</p><p>2. OpenAI explica que los modelos alucinan en parte porque el entrenamiento y las evaluaciones premian adivinar en vez de reconocer la duda.</p><p>3. Google indica que revisores humanos, también de empresas proveedoras, leen una parte de los chats (desvinculados de la cuenta) y pide: «No ingreses información confidencial que no quieras que vea un revisor». Se controla en Configuración, «Historial de Gemini». Por eso las entregas van con datos inventados.</p></aside>
</section>'''

CREADO = f'''<!-- 25 · ¿Cómo se creó el modelo? (reparo 29-11: antes de verlo por dentro) -->
<section class="slide" data-titulo="¿Cómo se creó el modelo?" data-parte="{PARTE1}">
  <header class="cab"><p class="kicker">Tema 1 · Antes de verlo por dentro</p><h1>¿Cómo se creó el modelo que vamos a abrir?</h1></header>
  <div class="etapas de-4 crece">
    <article class="card etapa anim" style="--d:1"><p class="etapa-n">1</p><h3>Una lista de nombres</h3><p class="txt">1.357 nombres en español. Aprende con 1.221 y guarda 136 para comprobar.</p></article>
    <div class="etapa-flecha no-pptx" aria-hidden="true"></div>
    <article class="card etapa anim" style="--d:2"><p class="etapa-n">2</p><h3>Parte al azar</h3><p class="txt">Sus 7.232 números (parámetros) parten al azar: cada letra es una apuesta entre 28.</p></article>
    <div class="etapa-flecha no-pptx" aria-hidden="true"></div>
    <article class="card etapa anim" style="--d:3"><p class="etapa-n">3</p><h3>Practica y se corrige</h3><p class="txt">Ve «joa», apuesta por la letra que sigue y, si falla, ajusta un poco cada número. 750 rondas.</p></article>
    <div class="etapa-flecha no-pptx" aria-hidden="true"></div>
    <article class="card etapa clave anim" style="--d:4"><p class="etapa-n">4</p><h3>Aprende patrones</h3><p class="txt">No guarda la lista: guarda lo que se repite. Después de «joaq», le da 91 % a la «u».</p></article>
  </div>
  <div class="banda anim" style="--d:5"><span class="ico-b">🎯</span><p><b>Por eso predice lo probable, no lo verdadero.</b> Gemini aprendió con la misma idea, con muchísimos más textos y números.</p></div>
  <p class="fuente">El mini-GPT de la lámina siguiente, entrenado para este curso: 750 rondas de 96 nombres. Las cifras salen de su entrenamiento y de su cálculo.</p>
  <aside class="notas"><p>Antes de abrirlo, cuenta cómo se hizo, en cuatro pasos.</p><p>1. Una lista de 1.357 nombres en español; se guardan 136 aparte para comprobar con nombres que nunca vio. 2. Sus 7.232 números parten al azar: al principio, cada letra es una apuesta entre 28 símbolos. 3. Practica 750 rondas: ve el comienzo de un nombre, apuesta por la letra que sigue y, cuando falla, cada número se corrige un poco hacia la respuesta correcta. 4. Se detuvo cuando todavía acertaba en los nombres que no había visto: si seguía, empezaba a memorizar la lista.</p><p>Por eso aprendió patrones: después de «joaq» le da 91 % a la «u» (es un cálculo real del modelo). Y por eso predice lo probable, no lo verdadero: puede inventar nombres que suenan bien. Gemini aprendió con la misma idea, a una escala muchísimo mayor.</p></aside>
</section>'''


# ───────────────────────────── TEMA 2 ─────────────────────────────

def l_prompt():
    r = RESP['aviso-25']
    return f'''<!-- 31 · ¿Qué es un prompt? (reparo 29-11: la definición y algo gráfico) -->
<section class="slide" data-titulo="¿Qué es un prompt?" data-parte="{PARTE2}">
  <header class="cab"><p class="kicker">Tema 2 · Definición</p><h1>¿Qué es un prompt?</h1></header>
  <div class="def-prompt crece">
    <div class="chat-maq anim" style="--d:1">
      <p class="cm-barra"><i></i><i></i><i></i><span>Gemini</span></p>
      <div class="cm-burbuja tu"><span class="cm-et">Tu prompt</span>{esc(r['prompt'])}</div>
      <div class="cm-burbuja ia"><span class="cm-et">Lo que responde</span>{esc(r['texto'])}</div>
      <p class="cm-nota">Pedido y respuesta reales (Gemini, {r['fecha'][8:10]}-{r['fecha'][5:7]}-{r['fecha'][:4]}).</p>
    </div>
    <div class="def-col">
      <div class="def-caja anim" style="--d:2"><p class="def-et">Prompt <span>· instrucción</span></p><p class="def-tx">Lo que le escribes a una IA generativa para pedirle algo: <b>tu pedido</b> y <b>lo que le das</b> para hacerlo.</p></div>
      <p class="def-tipos anim" style="--d:3"><span class="dt-et">Puede ser</span><span>una pregunta</span><span>una orden</span><span>un texto con datos</span><span>una imagen o un archivo</span></p>
      <div class="banda anim" style="--d:4"><span class="ico-b">✨</span><p>De tu prompt depende <b>todo</b> lo que responde.</p></div>
    </div>
  </div>
  <p class="fuente">Fuente: Google (2026c), «Glosario sobre aprendizaje automático».</p>
  <aside class="notas"><p>Después de las respuestas del chat, la definición: un prompt es lo que le escribes a la IA generativa para pedirle algo, con lo que le das para hacerlo. En español, «instrucción». El glosario de Google la define como «cualquier texto que se ingresa como entrada en un modelo de lenguaje grande para condicionar el modelo y que se comporte de una manera determinada».</p><p>Señala la conversación: arriba, el prompt (quién eres, qué necesitas, para dónde y de qué largo); abajo, lo que respondió Gemini. Es un pedido real del 27-11.</p><p>Un prompt puede ser una pregunta, una orden, un texto con datos o incluso una imagen o un archivo que adjuntas.</p></aside>
</section>'''


COLEGA = f'''<!-- 32 · Un colega nuevo (reparo 29-11: la imagen después de la definición) -->
<section class="slide" data-titulo="La IA, como un colega nuevo" data-parte="{PARTE2}">
  <div class="split">
    <figure class="media alta hud anim" style="--foco:64% 50%"><img src="img/colega-agenda.jpg" alt="Colega nuevo, confundido frente al calendario mientras su jefa se aleja apurada"></figure>
    <div class="col">
      <p class="kicker anim" style="--d:1">Tema 2 · Una analogía</p>
      <h1 class="anim" style="--d:2">La IA es como un colega nuevo</h1>
      <p class="lead anim" style="--d:3">Rapidísimo y con ganas… pero <b>no conoce tu oficina</b> ni lo que tienes en la cabeza.</p>
      <p class="txt anim" style="--d:4">Si te dicen «Agéndame con ellos la próxima semana»: ¿con quiénes?, ¿qué día?, ¿presencial o en línea? 🤔</p>
      <div class="banda anim" style="--d:5"><span class="ico-b">✨</span><p>Mientras más claro el pedido, mejor la respuesta.</p></div>
    </div>
  </div>
  <aside class="notas"><p>Analogía del colega nuevo: es rápido, pero no conoce tu oficina ni lo que tienes en la cabeza.</p><p>Lee «Agéndame con ellos la próxima semana» y pregunta qué le falta. La lámina siguiente lo muestra: de cuántas maneras se puede entender.</p></aside>
</section>'''


# ───────────────────────────── TEMA 3 ─────────────────────────────

def l_longitud():
    cols = []
    for k, (clave, maximo) in enumerate((('aviso-25', 25), ('aviso-a', 60), ('aviso-100', 100)), start=1):
        t = RESP[clave]['texto']
        n = palabras(t)
        cols.append(f'    <article class="lon-col paso"><p class="lon-max">«máximo {maximo} palabras»</p>'
                    f'<div class="lon-barra" aria-hidden="true"><i style="--w:{n}%"></i><b style="--tope:{maximo}%"></b></div>'
                    f'<p class="lon-n"><b>{n}</b> palabras</p><div class="lon-tx">{parrafos(t)}</div></article>')
    corte = RESP['gastos-largo']['texto'][:600]
    fin = corte[corte.rfind('Ojo con'):]  # cómo queda cortada con el tope simulado de 150 tokens
    return f'''<!-- 56 · Longitud (reparo 29-11: «no se entiende»; ahora, el mismo pedido con tres largos) -->
<section class="slide" data-titulo="Longitud: el largo se pide" data-parte="{PARTE3}">
  <header class="cab"><p class="kicker">Tema 3 · Longitud</p><h1>Longitud: el largo se pide en el prompt</h1></header>
  <div class="lon-pedido anim" style="--d:1"><span class="lon-et">El mismo pedido</span><p>«…Redacta un aviso para el grupo de WhatsApp del equipo: el viernes 5 de diciembre hacemos inventario de 14:00 a 18:00 y en ese horario no habrá despachos. Tono cercano, <mark>máximo 25 · 60 · 100 palabras</mark>.»</p></div>
  <div class="lon-cols crece">
{chr(10).join(cols)}
  </div>
  <div class="lon-tope paso"><span class="lon-tij" aria-hidden="true">✂</span><p><b>¿Y el «tope de salida» de AI Studio?</b> No resume: corta donde se acaba, aunque sea a mitad de frase. <span class="lon-corte">«…{esc(fin)}<em>✂</em>»</span></p></div>
  <p class="fuente">Respuestas reales de Gemini (27-11-2026), cada una en una conversación nueva; el tope es simulado (150 tokens). Fuentes: Google (2026b); Microsoft (2026).</p>
  <aside class="notas"><p>Avanza con la flecha → y aparece una respuesta a la vez. Es el mismo pedido de Andrés; solo cambia el largo que se pide: 25, 60 o 100 palabras.</p><p>Pregunta al chat antes de cada una: ¿cuántas palabras creen que usó? Gemini respetó el máximo sin llenarlo: es un techo, no una meta. Y con 100 no dice nada nuevo: agrega relleno. Para WhatsApp, la de 25 basta.</p><p>Último paso: el tope de salida de AI Studio o la API no es lo mismo. No resume: corta donde se acaban los tokens. Con el instructivo de rendición, un tope de 150 tokens deja la respuesta a mitad de frase y con 1 de sus 6 reglas.</p><p>Ejemplo de Camila (ficticio): necesita el resumen de un contrato para la columna «Observaciones» de su planilla, donde caben dos líneas. Pide «un resumen» y recibe tres párrafos; luego pide «máximo 30 palabras, en una sola frase».</p><p>«Ver lámina original» no existe aquí: la versión anterior (la guillotina) está en js/exp-guillotina.js, sin usar.</p></aside>
</section>'''


def l_iteracion():
    vers = []
    for k, clave in enumerate(('aviso-a', 'aviso-b', 'aviso-c'), start=1):
        t = RESP[clave]['texto'].split('\n\n')[1]   # el segundo párrafo: ahí está lo que cambia
        vers.append(f'<li><span>{k}</span><p>«…{esc(t)}»</p></li>')
    aj = RESP['aviso-ajustado']['texto']
    partes = aj.split('\n\n')
    resp = (f'<p><mark>{esc(partes[0])}</mark></p><p>{esc(partes[1])}</p>'
            f'<p>{esc(partes[2].replace("Cualquier duda, por favor consulten directamente con Andrés.", ""))}'
            f'<mark>Cualquier duda, por favor consulten directamente con Andrés.</mark></p>')
    return f'''<!-- 57 · Iteración (reparo 29-11: «no se entiende»; ahora, regenerar y ajustar lado a lado) -->
<section class="slide" data-titulo="Iteración: otra versión o un ajuste" data-parte="{PARTE3}">
  <header class="cab"><p class="kicker">Tema 3 · Iteración</p><h1>Iteración: otra versión o un ajuste</h1></header>
  <div class="ite-pedido anim" style="--d:1"><span class="lon-et">El pedido</span><p>«…Redacta un aviso para el grupo de WhatsApp del equipo: el viernes 5 de diciembre hacemos inventario de 14:00 a 18:00 y no habrá despachos. Tono cercano, máximo 60 palabras.»</p></div>
  <div class="ite crece">
    <div class="ite-col paso">
      <p class="ite-et">🔁 Regenerar<span>El mismo pedido, en una conversación nueva. Cambian las palabras:</span></p>
      <ol class="ite-vers">{''.join(vers)}</ol>
      <p class="ite-pie">Te da opciones: tú eliges la que te sirve.</p>
    </div>
    <div class="ite-col clave paso">
      <p class="ite-et">✍️ Ajustar el pedido<span>Cambias una parte y vuelves a pedir:</span></p>
      <p class="ite-agrega"><b>Se agregó</b>«Pon el día y la hora en la primera línea y termina diciendo que las dudas se las hagan a Andrés.»</p>
      <div class="ite-resp">{resp}</div>
      <p class="ite-pie">Te da lo que necesitas.</p>
    </div>
  </div>
  <p class="fuente">Respuestas reales de Gemini (27-11-2026), cada una en una conversación nueva (se muestra el segundo párrafo de las tres primeras). Fuentes: Microsoft (2026); Google (s. f.-b).</p>
  <aside class="notas"><p>Avanza con la flecha →. Primero, regenerar: tres respuestas reales al mismo pedido, cada una en una conversación nueva. El saludo y la fecha son casi iguales; cambia el segundo párrafo. Pide en el chat cuál enviarían.</p><p>Después, ajustar: se agregó una sola instrucción (día y hora arriba, dudas a Andrés) y la respuesta cambió justo ahí (lo marcado).</p><p>Ejemplo de Andrés (ficticio): tiene un buen prompt para el aviso de inventario. Regenera dos veces y se queda con la versión que pone la hora en la primera línea, porque su equipo lee el grupo en el celular.</p><p>Cada prueba, en una conversación nueva: así la respuesta anterior no influye. La versión anterior (el multiverso) está en js/exp-multiverso.js, sin usar.</p></aside>
</section>'''


OTROS = f'''<!-- 61 · Otros ajustes: el modelo y el nivel de razonamiento (reparo 29-11) -->
<section class="slide" data-titulo="Otros ajustes: modelo y razonamiento" data-parte="{PARTE3}">
  <header class="cab"><p class="kicker">Tema 3 · Otros dos ajustes</p><h1>El modelo y el nivel de razonamiento</h1></header>
  <div class="otros-g crece">
    <figure class="otros-cap anim" style="--d:1"><img src="img/gemini-modelos.png" alt="Captura real del selector de Gemini: Automático, Ayuda en tu día a día (4 Hydrogen), Análisis más detallado (4 Neon), Código y trabajo complejo (4 Carbon) y Nivel de razonamiento: Bajo, Medio y Alto"><figcaption>Captura real del selector de Gemini (29-11-2026, cuenta del relator, plan Pro). En la cuenta gratuita, el chat muestra solo «Automático».</figcaption></figure>
    <div class="otros">
      <article class="card otro anim" style="--d:2">
        <h3>🧠 El modelo</h3>
        <p class="txt">Cambia quién responde. Según Google:</p>
        <ul class="otro-ops">
          <li><b>Hydrogen</b><span>Rápido y capaz: el día a día.</span></li>
          <li><b>Neon</b><span>Análisis más profundos y trabajos complejos.</span></li>
          <li><b>Carbon</b><span>El más potente: código y problemas largos.</span></li>
        </ul>
      </article>
      <article class="card otro clave anim" style="--d:3">
        <h3>⏱️ Nivel de razonamiento</h3>
        <p class="txt">Cuánto razona antes de responder.</p>
        <ul class="otro-ops">
          <li><b>Bajo</b><span>Respuestas rápidas y breves, para preguntas simples.</span></li>
          <li><b>Medio</b><span>Equilibra rapidez y profundidad.</span></li>
          <li><b>Alto</b><span>Pedidos complejos de varios pasos. Tarda más.</span></li>
        </ul>
      </article>
    </div>
  </div>
  <div class="banda anim" style="--d:4"><span class="ico-b">💡</span><p><b>En la cuenta gratuita, «Automático» elige por ti</b> el modelo y el razonamiento. Lo que siempre controlas: el prompt, el largo y la iteración.</p></div>
  <p class="fuente">Fuentes: captura real de la app de Gemini (29-11-2026); Google (s. f.-a), «Acerca de los modelos de Gemini»; Google (s. f.-d), «Gemini thinking».</p>
  <aside class="notas"><p>Además de temperatura, longitud e iteración, la app de Gemini tiene dos ajustes en el menú junto al cuadro de texto: el modelo y el nivel de razonamiento. La captura es de la cuenta del relator, con plan Pro: por eso Carbon aparece con candado (es del plan Ultra).</p><p>El modelo, según Google: Hydrogen es rápido y capaz, para el día a día; Neon, para análisis más profundos y trabajos complejos (planes Pro y Ultra); Carbon, el más potente, para programación avanzada y problemas difíciles y largos (Ultra). El nivel de razonamiento: en un modelo con razonamiento, Gemini razona internamente antes de responder. Bajo da respuestas rápidas y breves; Medio equilibra; Alto se toma su tiempo con pedidos complejos de varios pasos. Los modelos más avanzados y los niveles más altos gastan más del cupo de uso.</p><p>En la cuenta gratuita no se elige a mano: el chat muestra «Automático», que elige el modelo y el nivel según cada pedido. Para la entrega 3 cuentan temperatura, longitud o iteración, como pide el aula.</p></aside>
</section>'''


# ───────────────────────────── TEMA 4 ─────────────────────────────

ENLACE = f'''<!-- 74 · Pídele el enlace y verifícalo (reparo 29-11: después de la lectura lateral) -->
<section class="slide" data-titulo="Pídele el enlace y verifícalo" data-parte="{PARTE4}">
  <header class="cab"><p class="kicker">Tema 4 · Un atajo para verificar</p><h1>Pídele que busque en internet y te dé el enlace</h1></header>
  <div class="enl crece">
    <div>
      <div class="enl-prompt anim" style="--d:1"><span class="cm-et">Agrégalo a tu prompt</span><p>«Usa la Búsqueda de Google. Después de cada dato, pon el enlace exacto de la página de donde lo sacaste. Si no encuentras una fuente, dilo.»</p></div>
      <p class="enl-nota anim" style="--d:2">En Gemini, el botón <b>«Fuentes»</b> muestra los enlaces que usó. Con el enlace a mano, la lectura lateral parte al tiro.</p>
    </div>
    <ol class="enl-pasos">
      <li class="anim" style="--d:2"><span class="en-n">1</span><p><b>Abre cada enlace</b><span>¿Existe la página? ¿De quién es?</span></p></li>
      <li class="anim" style="--d:3"><span class="en-n">2</span><p><b>Busca el dato en la página</b><span>¿Dice lo mismo que la IA, con el mismo número y fecha?</span></p></li>
      <li class="clave anim" style="--d:4"><span class="en-n">3</span><p><b>Lectura lateral</b><span>¿Quién está detrás? ¿Lo confirma otra fuente independiente?</span></p></li>
    </ol>
  </div>
  <div class="banda anim" style="--d:5"><span class="ico-b">🔗</span><p><b>Un enlace no es una prueba hasta que lo abres:</b> Google advierte que Gemini puede equivocarse, incluso al citar sus fuentes.</p></div>
  <p class="fuente">Fuentes: Google (s. f.-c), «Cómo ver las fuentes relacionadas de las Apps con Gemini»; Google (s. f.-e), «Información sobre las respuestas de las Apps con Gemini»; Wineburg y McGrew (2018).</p>
  <aside class="notas"><p>Atajo para la entrega 4: si le pides que use la Búsqueda de Google y que ponga el enlace de cada dato, verificas directo sobre esas páginas, con la lectura lateral. En Gemini, el botón «Fuentes», al final o dentro de la respuesta, abre los enlaces que usó; no todas las respuestas lo traen.</p><p>Tres pasos: abre cada enlace (¿existe?, ¿de quién es?); busca el dato en la página (¿dice lo mismo, con el mismo número y fecha?); y haz lectura lateral (¿quién está detrás?, ¿lo confirma otra fuente independiente?).</p><p>Google advierte que Gemini puede presentar datos imprecisos como hechos, incluso sobre cómo cita sus fuentes. El enlace ahorra la búsqueda, no la verificación.</p></aside>
</section>'''


# ───────────────────────────── SALAS ─────────────────────────────

SALAS1_TRABAJO = f'''<!-- 46 · A trabajar: entregas 1 y 2 (reparo 29-11: una sola cuenta para las dos) -->
<section class="slide" data-titulo="A trabajar: entregas 1 y 2" data-parte="{SALAS1}">
  <div class="dos-col crece" style="--cols:minmax(0,1fr) 470px;--gap:44px;--alinea:center">
    <div class="col">
      <p class="kicker anim">Salas · Entregas 1 y 2</p>
      <h1 class="anim" style="--d:1">A trabajar: entregas 1 y 2</h1>
      <div class="dos-ent anim" style="--d:2">
        <div class="de-ent"><p class="de-t"><span>1</span>Tres usos y dos límites</p><ul><li>Con tus palabras: cómo funciona y qué tipos hay.</li><li>Tres usos y dos límites de tu cargo, con ejemplos.</li></ul></div>
        <div class="de-ent"><p class="de-t"><span>2</span>Tu plantilla de prompt</p><ul><li>Versión 1 con [rol], [contexto], [tarea] y [formato].</li><li>Versión 2, respuesta final y dos líneas.</li><li>Últimos 5 minutos: revisión cruzada con los tres criterios.</li></ul></div>
      </div>
      <div class="chat anim" style="--d:3"><svg class="i"><use href="#i-message-circle"/></svg><span>Primero la 1, después la 2. ¿Te trabaste? Escribe en el chat.</span></div>
    </div>
    <div class="cuenta anim" style="--d:2" data-minutos="40" data-rotulo="Entregas 1 y 2" data-sonido></div>
  </div>
  <aside class="notas"><p>Una sola cuenta de 40 minutos para las dos entregas. Abre las salas e inicia la cuenta (clic o tecla T). Pasa por las salas.</p><p>Hacia el minuto 15, avisa por difusión que pasen a la entrega 2. Cuando falten 5 minutos, avisa: es la revisión cruzada con los tres criterios.</p><p>Al terminar: la ficha de la entrega 1 en una página, sin datos reales, y la plantilla de la entrega 2 con su respuesta final.</p></aside>
</section>'''

SALAS2_TRABAJO = f'''<!-- 82 · A trabajar: entregas 3 y 4 (reparo 29-11: una sola cuenta para las dos) -->
<section class="slide" data-titulo="A trabajar: entregas 3 y 4" data-parte="{SALAS2}">
  <div class="dos-col crece" style="--cols:minmax(0,1fr) 470px;--gap:44px;--alinea:center">
    <div class="col">
      <p class="kicker anim">Salas · Entregas 3 y 4</p>
      <h1 class="anim" style="--d:1">A trabajar: entregas 3 y 4</h1>
      <div class="dos-ent anim" style="--d:2">
        <div class="de-ent"><p class="de-t"><span>3</span>Dos configuraciones</p><ul><li>Objetivo y parámetro, arriba de la tabla.</li><li>Misma consigna, conversación nueva en cada prueba.</li><li>Las dos salidas y tu elección.</li></ul></div>
        <div class="de-ent"><p class="de-t"><span>4</span>Valida tu respuesta</p><ul><li>Dos afirmaciones, dos fuentes cada una, con enlace.</li><li>Al menos un error, dato sin respaldo o sesgo.</li><li>Últimos 5 minutos: revisión cruzada con los tres criterios.</li></ul></div>
      </div>
      <div class="chat anim" style="--d:3"><svg class="i"><use href="#i-message-circle"/></svg><span>Primero la 3, después la 4. ¿Te trabaste? Escribe en el chat.</span></div>
    </div>
    <div class="cuenta anim" style="--d:2" data-minutos="45" data-rotulo="Entregas 3 y 4" data-sonido></div>
  </div>
  <aside class="notas"><p>Una sola cuenta de 45 minutos para las dos entregas. Abre las salas e inicia la cuenta (clic o tecla T).</p><p>Hacia el minuto 20, avisa por difusión que pasen a la entrega 4. Cuando falten 5 minutos, avisa: es la revisión cruzada.</p></aside>
</section>'''


def donde_sube(n1, n2, t1, t2, tema1, tema2, parte, num):
    return f'''<!-- {num} · ¿Dónde se suben las entregas {n1} y {n2}? (reparo 29-11) -->
<section class="slide" data-titulo="¿Dónde se suben las entregas {n1} y {n2}?" data-parte="{parte}">
  <header class="cab"><p class="kicker">Salas · Al terminar</p><h1>¿Dónde se suben las entregas {n1} y {n2}?</h1></header>
  <div class="donde-sube crece">
    <figure class="ds-captura anim" style="--d:1"><div class="ds-barra"><i></i><i></i><i></i><span>formacion.empoderatech.com</span></div><img src="img/aula-entrega-zoom.jpg" alt="Captura real del aula: «Entrega y revisión docente: Tres usos y dos límites en tu cargo», con «Cómo se sube» y el botón «Agregar entrega»"><figcaption>Captura real del aula, vista de estudiante: así se ven las cuatro (aquí, la entrega 1)</figcaption></figure>
    <div class="ds-rutas">
      <div class="ds-ruta anim" style="--d:2"><p class="de-t"><span>{n1}</span>{t1}</p><p class="ds-camino"><b>Módulo 1</b><i>→</i><b>{tema1}</b><i>→</i>«Entrega y revisión docente»</p></div>
      <div class="ds-ruta anim" style="--d:3"><p class="de-t"><span>{n2}</span>{t2}</p><p class="ds-camino"><b>Módulo 1</b><i>→</i><b>{tema2}</b><i>→</i>«Entrega y revisión docente»</p></div>
      <p class="ds-pasos anim" style="--d:4">Ahí: <b>«Agregar entrega»</b> → adjunta tu PDF o Word → <b>«Guardar cambios»</b>.</p>
    </div>
  </div>
  <aside class="notas"><p>Cada entrega se sube en su tema, en «Entrega y revisión docente», justo debajo de su práctica evaluada: pulsa «Agregar entrega», adjunta el archivo y pulsa «Guardar cambios». Es el paso 4 de «El aula: dónde está cada entrega».</p><p>La nota, la rúbrica y el comentario llegan en la misma tarea, en hasta 3 días hábiles. Sin datos reales: un archivo con datos reales queda en 0 puntos y se reenvía.</p></aside>
</section>'''


# ───────────────────────────── REFERENCIAS ─────────────────────────────
# Las obras de Google sin fecha y las de 2026 llevan letra por orden alfabético del título (APA 7). Con las nuevas,
# la antigua «Google (s. f.-a)» (IA multimodal) pasa a ser «(s. f.-f)» y la antigua «Google (2026)» (estrategias de
# diseño de instrucciones), «(2026b)».
NUEVAS = {
    'modelos': 'Google. (s. f.-a). <i>Acerca de los modelos de Gemini</i>. Ayuda de Aplicaciones con Gemini. https://support.google.com/gemini/answer/18648722?hl=es-419',
    'fuentes': 'Google. (s. f.-c). <i>Cómo ver las fuentes relacionadas de las Apps con Gemini</i>. Ayuda de Aplicaciones con Gemini. https://support.google.com/gemini/answer/14143489?hl=es-419',
    'thinking': 'Google. (s. f.-d). <i>Gemini thinking</i>. Google AI Studio. https://aistudio.google.com/docs/thinking',
    'respuestas': 'Google. (s. f.-e). <i>Información sobre las respuestas de las Apps con Gemini</i>. Ayuda de Aplicaciones con Gemini. https://support.google.com/gemini/answer/16279220?hl=es-419',
    'privacidad': 'Google. (2026a, 19 de noviembre). <i>Centro de privacidad de las Apps con Gemini</i>. Ayuda de Aplicaciones con Gemini. https://support.google.com/gemini/answer/13594961?hl=es-419',
    'glosario': 'Google. (2026c, 11 de abril). <i>Glosario sobre aprendizaje automático</i>. Google for Developers. https://developers.google.com/machine-learning/glossary?hl=es-419',
    'aa': 'Google. (2026d, 27 de enero). <i>¿Qué es el aprendizaje automático?</i> Google for Developers. https://developers.google.com/machine-learning/intro-to-ml/what-is-ml?hl=es-419',
    'legg': 'Legg, S. y Hutter, M. (2007). A collection of definitions of intelligence. En B. Goertzel y P. Wang (Eds.), <i>Advances in artificial general intelligence: Concepts, architectures and algorithms</i> (pp. 17–24). IOS Press. https://doi.org/10.48550/arXiv.0706.3639',
    'mccarthy': 'McCarthy, J., Minsky, M. L., Rochester, N. y Shannon, C. E. (2006). A proposal for the Dartmouth summer research project on artificial intelligence, August 31, 1955. <i>AI Magazine, 27</i>(4), 12. https://doi.org/10.1609/aimag.v27i4.1904 (Obra original de 1955)',
}


def remapear(s):
    """Letras nuevas de las citas de Google en el texto de las láminas (solo sobre el contenido anterior)."""
    if 'Google. (s. f.-a). <i>¿Qué es la IA multimodal?</i>' not in s:
        return s, False
    return s.replace('Google (s. f.-a)', 'Google (s. f.-f)').replace('Google (2026)', 'Google (2026b)'), True


def referencias(s):
    if hay(s, 'Referencias (1 de 3)'):
        return s, False
    a1, b1 = seccion(s, 'Referencias (1 de 2)')
    a2, b2 = seccion(s, 'Referencias (2 de 2)')
    viejas = re.findall(r'<li>(.*?)</li>', s[a1:b1] + s[a2:b2], flags=re.S)

    def vieja(pref):
        m = [x for x in viejas if x.startswith(pref)]
        assert len(m) == 1, pref
        return m[0]

    lista = [
        vieja('Anthropic. (s. f.)'), vieja('Anthropic. (2026)'), vieja('Associated Press'), vieja('Caulfield'),
        vieja('Código del Trabajo'), vieja('Dirección del Trabajo. (s. f.-a)'), vieja('Dirección del Trabajo. (s. f.-b)'),
        NUEVAS['modelos'], vieja('Google. (s. f.-b)'), NUEVAS['fuentes'], NUEVAS['thinking'], NUEVAS['respuestas'],
        vieja('Google. (s. f.-a)').replace('Google. (s. f.-a)', 'Google. (s. f.-f)', 1),
        NUEVAS['privacidad'],
        vieja('Google. (2026, 13 de octubre)').replace('Google. (2026, 13 de octubre)', 'Google. (2026b, 13 de octubre)', 1),
        NUEVAS['glosario'], NUEVAS['aa'],
        vieja('Kranzberg'), NUEVAS['legg'], vieja('Ley 17.336'), vieja('Mata v. Avianca'), NUEVAS['mccarthy'], vieja('Miao'),
        vieja('Microsoft. (2026). '), vieja('Microsoft. (2026, 13 de mayo)'),
        vieja('National Institute'), vieja('Noticias ONU'), vieja('OpenAI. (s. f.-a)'), vieja('OpenAI. (s. f.-b)'),
        vieja('OpenAI. (2025'), vieja('OpenAI. (2026)'), vieja('U.S. Copyright'), vieja('Vaswani'), vieja('Wineburg'),
        vieja('Imágenes:').rstrip('.') + '. Capturas reales del aula del curso y del selector de Gemini (cuenta del relator).',
    ]
    assert len(lista) == len(viejas) + len(NUEVAS), (len(lista), len(viejas))
    partes = [lista[:12], lista[12:25], lista[25:]]
    bloques = []
    for k, items in enumerate(partes, start=1):
        filas = '\n'.join(f'    <li>{x}</li>' for x in items)
        bloques.append(f'''<!-- 9{k} · Referencias ({k} de 3) -->
<section class="slide" data-titulo="Referencias ({k} de 3)" data-parte="Cierre">
  <header class="cab"><p class="kicker">Fuentes · {k} de 3</p><h1>Referencias</h1></header>
  <ul class="refs">
{filas}
  </ul>
</section>''')
    s = reemplazar(s, 'Referencias (1 de 2)', '\n\n'.join(bloques))
    s = quitar(s, 'Referencias (2 de 2)')
    return s, True


# ───────────────────────────── PLANTILLAS EN LÍNEA ─────────────────────────────
# Las cuatro plantillas se completan en el navegador (plantillas/entrega-N.html) y se descargan en Word o PDF.

def plantillas_en_linea(s):
    hecho = False
    for n1, n2, e1, e2 in ((1, 2, 'ficha', 'prompt'), (3, 4, 'configuración', 'validación')):
        viejo = (f'<a class="btn" href="plantillas/entrega-{n1}.docx" download><svg class="i"><use href="#i-download"/></svg><span>Entrega {n1}: {e1}</span></a>\n'
                 f'        <a class="btn sec" href="plantillas/entrega-{n2}.docx" download><svg class="i"><use href="#i-download"/></svg><span>Entrega {n2}: {e2}</span></a>')
        if viejo not in s:
            continue
        nuevo = (f'<a class="btn" href="plantillas/entrega-{n1}.html" target="_blank" rel="noopener"><svg class="i"><use href="#i-pen-line"/></svg><span>Entrega {n1}: {e1}</span></a>\n'
                 f'        <a class="btn sec" href="plantillas/entrega-{n2}.html" target="_blank" rel="noopener"><svg class="i"><use href="#i-pen-line"/></svg><span>Entrega {n2}: {e2}</span></a>')
        s = s.replace(viejo, nuevo, 1)
        titulo = f'Abre tus plantillas: entregas {n1} y {n2}'
        a, b = seccion(s, titulo)
        sec = s[a:b]
        sec = sec.replace('<h1 class="titulo-xl anim" style="--d:1">Abre tus plantillas</h1>',
                          '<h1 class="titulo-xl anim" style="--d:1">Abre tus plantillas</h1>\n'
                          '      <p class="lead anim" style="--d:2">Complétalas en línea y <b>descárgalas en Word o PDF</b>, listas para subir al aula.</p>', 1)
        sec = sec.replace('<aside class="notas"><p>Plantillas de Word de una página, con las partes exactas de «Lo que entregas». Se abren también en Google Docs. Que cada persona baje la suya antes de entrar a la sala.</p></aside>',
                          '<aside class="notas"><p>Cada plantilla se completa en línea, en el navegador, con las partes exactas de «Lo que entregas», y se descarga en Word o en PDF de una página, lista para subir en «Entrega y revisión docente». Lo que escriben queda solo en su navegador: no se envía a ningún lado. Cada página dice también dónde se sube.</p><p>Quien prefiera Word o Google Docs tiene la plantilla en blanco en la misma página. Que cada persona abra la suya antes de entrar a la sala.</p></aside>', 1)
        s = s[:a] + sec + s[b:]
        hecho = True
    return s, hecho


# ───────────────────────────── APLICAR ─────────────────────────────

def aplicar():
    s = cargar()
    hecho = []
    s, ok = remapear(s)
    if ok:
        hecho.append('citas de Google con letras nuevas (APA)')
    if 'data-titulo="¿Qué es el machine learning?" data-parte="Tema 1 · Fundamentos de IA generativa">\n  <div class="vista-original">' in s:
        s = s.replace('data-titulo="¿Qué es el machine learning?" data-parte="Tema 1 · Fundamentos de IA generativa">\n  <div class="vista-original">',
                      'data-titulo="Entrena tu filtro" data-parte="Tema 1 · Fundamentos de IA generativa">\n  <div class="vista-original">', 1)
        hecho.append('16 (laboratorio) → data-titulo «Entrena tu filtro»')
    if 'css/reparos.css' not in s:
        s = s.replace('<link rel="stylesheet" href="css/clase.css">\n',
                      '<link rel="stylesheet" href="css/clase.css">\n<link rel="stylesheet" href="css/reparos.css">\n', 1)
        hecho.append('css/reparos.css en la cabecera')

    # Tema 1
    if hay(s, '¿Qué es la inteligencia artificial?'):
        s = reemplazar(s, '¿Qué es la inteligencia artificial?', L15_INTEL + '\n\n' + L15_TECNICO + '\n\n' + L15_ML)
        hecho.append('15 → inteligencia, sentido técnico y machine learning')
    if hay(s, '¿Qué es (y qué no es) la IA generativa?'):
        s = reemplazar(s, '¿Qué es (y qué no es) la IA generativa?', GEN_SN)
        hecho.append('22 → ¿Es IA generativa?')
    if '«Si la IA lo dice con seguridad, es porque es verdad.»' in s:
        s = reemplazar(s, '¿Mito o realidad?', MITO)
        hecho.append('23 → mito o realidad nuevo')
    if not hay(s, '¿Cómo se creó el modelo?'):
        s = antes(s, '¿Cómo funciona?', CREADO)
        hecho.append('antes de 24 → cómo se creó el modelo')

    # Tema 2: la lámina del espacio de posibilidades cambia de título; antes van la definición y el colega
    if 'data-titulo="¿Qué es un prompt?" data-parte="Tema 2 · Prompts efectivos">\n  <div class="vista-original">' in s:
        a, b = seccion(s, '¿Qué es un prompt?')
        sec = s[a:b]
        sec = sec.replace('data-titulo="¿Qué es un prompt?"', 'data-titulo="Lo que no le dices, lo adivina"', 1)
        sec = sec.replace('<header class="cab"><p class="kicker">Tema 2 · ¿Qué es un prompt?</p><h1>¿Qué es un prompt?</h1></header>\n  </div>',
                          '<header class="cab"><p class="kicker">Tema 2 · Un pedido vago</p><h1>Lo que no le dices, lo adivina</h1></header>\n  </div>', 1)
        s = s[:a] + sec + s[b:]
        s = antes(s, 'Lo que no le dices, lo adivina', l_prompt() + '\n\n' + COLEGA)
        hecho.append('después de 29 → definición de prompt y el colega; el espacio de posibilidades cambia de título')

    # Tema 3
    if hay(s, 'Longitud: el tope corta, la instrucción orienta'):
        s = reemplazar(s, 'Longitud: el tope corta, la instrucción orienta', l_longitud())
        hecho.append('54 → longitud con tres largos')
    if hay(s, 'Iteración: regenerar o ajustar'):
        s = reemplazar(s, 'Iteración: regenerar o ajustar', l_iteracion())
        hecho.append('55 → iteración lado a lado')

    if not hay(s, 'Otros ajustes: modelo y razonamiento'):
        s = despues(s, 'Iteración: otra versión o un ajuste', OTROS)
        hecho.append('después de 55 → otros ajustes: modelo y razonamiento')

    # Tema 4
    if not hay(s, 'Pídele el enlace y verifícalo'):
        s = despues(s, 'Lectura lateral', ENLACE)
        hecho.append('después de 67 → pídele el enlace')

    # Salas: una sola cuenta por ronda y dónde se sube cada entrega
    if hay(s, 'A trabajar: entrega 1'):
        s = reemplazar(s, 'A trabajar: entrega 1', SALAS1_TRABAJO)
        s = quitar(s, 'A trabajar: entrega 2')
        hecho.append('43 y 44 → una sola cuenta de 40 min')
    if hay(s, 'A trabajar: entrega 3'):
        s = reemplazar(s, 'A trabajar: entrega 3', SALAS2_TRABAJO)
        s = quitar(s, 'A trabajar: entrega 4')
        hecho.append('76 y 77 → una sola cuenta de 45 min')
    if not hay(s, '¿Dónde se suben las entregas 1 y 2?'):
        s = despues(s, 'Abre tus plantillas: entregas 1 y 2',
                    donde_sube(1, 2, 'Tres usos y dos límites en tu cargo', 'Una plantilla para la tarea que más repites',
                               'Tema 1 · Fundamentos de IA generativa', 'Tema 2 · Prompts efectivos', SALAS1, 45))
        hecho.append('después de 42 → dónde se suben 1 y 2')
    if not hay(s, '¿Dónde se suben las entregas 3 y 4?'):
        s = despues(s, 'Abre tus plantillas: entregas 3 y 4',
                    donde_sube(3, 4, 'La configuración de una tarea de tu cargo', 'Valida antes de usarlo en tu trabajo',
                               'Tema 3 · Parámetros de generación', 'Tema 4 · Validación de resultados', SALAS2, 81))
        hecho.append('después de 75 → dónde se suben 3 y 4')

    s, ok = plantillas_en_linea(s)
    if ok:
        hecho.append('42 y 75 → plantillas para completar en línea (Word o PDF)')
    s, ok = referencias(s)
    if ok:
        hecho.append('referencias en tres láminas, con las fuentes nuevas')
    s = renumerar(s)
    guardar(s)
    print('\n'.join(hecho) or 'sin cambios: todo estaba aplicado')


def renumerar(s):
    """Pone al día el número de los comentarios «<!-- N · … -->» que encabezan cada lámina."""
    partes = s.split('<section class="slide')
    out = [partes[0]]
    for n, p in enumerate(partes[1:], start=1):
        previo = out[-1]
        m = re.search(r'<!-- (\d+[a-z]?) · ([^\n]*?)-->\n$', previo)
        if m:
            out[-1] = previo[:m.start()] + f'<!-- {n} · {m.group(2)}-->\n'
        out.append(p)
    return '<section class="slide'.join(out)


if __name__ == '__main__':
    aplicar()
