"""Datos del relator en la presentación (pedido del 21-12-2026). Se aplica sobre el index.html ya armado:

1. Lámina de espera al inicio: solo EMPO en grande, «Empezamos en breve» (img/empo-empezamos-en-breve.webp).
2. Portada: título del relator y sus enlaces (LinkedIn, GitHub, correo e Instagram de EVA).
3. Lámina del equipo: ficha del relator con su foto (img/equipo-diego.jpg), la primera.

Se puede aplicar más de una vez. Uso directo:  python datos/relator.py   (parcha index.html)
Desde un armador:  import relator; html = relator.aplicar(html)
"""
import re
import sys
from pathlib import Path

SVG = lambda cuerpo: f'<svg viewBox="0 0 24 24" aria-hidden="true">{cuerpo}</svg>'
I_LINKEDIN = SVG('<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"/><rect width="4" height="12" x="2" y="9"/><circle cx="4" cy="4" r="2"/>')
I_GITHUB = SVG('<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"/><path d="M9 18c-4.51 2-5-2-7-2"/>')
I_MAIL = SVG('<rect width="20" height="16" x="2" y="4" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>')
I_INSTAGRAM = SVG('<rect width="20" height="20" x="2" y="2" rx="5" ry="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"/><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"/>')

RELATOR_VIEJO = '<div><p class="meta-et">Relator</p><p class="meta-tx">Diego Ojeda Cifuentes</p></div>'
RELATOR_NUEVO = ('<div><p class="meta-et">Relator</p><p class="meta-tx">Diego Ojeda Cifuentes</p>'
                 '<p class="meta-sub">Licenciado en Ciencias Jurídicas, PUCV<br>Derecho e IA</p></div>')
CONTACTO = f'''    <div class="rel-contacto anim" style="--d:4">
      <a href="https://www.linkedin.com/in/diegoojedac/" target="_blank" rel="noopener">{I_LINKEDIN}<span>linkedin.com/in/diegoojedac</span></a>
      <a href="https://github.com/dojedacifuentes" target="_blank" rel="noopener">{I_GITHUB}<span>github.com/dojedacifuentes</span></a>
      <a href="mailto:dojedacifuentes@gmail.com">{I_MAIL}<span>dojedacifuentes@gmail.com</span></a>
      <a class="rel-eva" href="https://www.instagram.com/eva.proyecto01/" target="_blank" rel="noopener">{I_INSTAGRAM}<span>Contenido educativo sobre IA: <b>@eva.proyecto01</b></span></a>
    </div>
'''
ENLACE_CSS = '<link rel="stylesheet" href="css/relator.css">\n'


def portada(s):
    if 'rel-contacto' in s:
        return s
    assert s.count(RELATOR_VIEJO) == 1, s.count(RELATOR_VIEJO)
    i = s.index(RELATOR_VIEJO)
    s = s[:i] + RELATOR_NUEVO + s[i + len(RELATOR_VIEJO):]
    j = s.index('</div>\n', i + len(RELATOR_NUEVO)) + len('</div>\n')   # cierre de .portada-meta
    return s[:j] + CONTACTO + s[j:]


def lamina_espera(parte, cuando='antes de la hora de inicio'):
    return f'''<section class="slide espera" data-titulo="Empezamos en breve" data-parte="{parte}" data-pie="no">
  <figure class="espera-empo"><img src="img/empo-empezamos-en-breve.webp" width="1106" height="618" alt="EMPO, medio dormido, toma café. Texto: «Empezamos en breve»."></figure>
  <aside class="notas"><p><b>Tiempo:</b> {cuando}.</p><p>Lámina de espera mientras se conectan los participantes. Saludar y pedir que escriban en el chat desde dónde se conectan.</p><p>El GIF de EMPO con café se hizo con ChatGPT Images 2.6 a partir del EMPO real (14-12-2026).</p></aside>
</section>'''


def espera(s):
    if 'class="slide espera"' in s:
        return s
    m = re.search(r'<section class="slide[^>]*data-parte="([^"]*)"', s)
    i = s.rfind('\n', 0, m.start()) + 1     # si la lámina va precedida de un comentario en su línea, se respeta
    s = s[:m.start()] + lamina_espera(m.group(1)) + '\n\n' + s[m.start():]
    # La clase 3 traía el mismo GIF, pequeño, en su lámina de bienvenida: ya no hace falta.
    return re.sub(r'\s*<figure class="v7-cafe[^>]*>.*?</figure>', '', s, count=1, flags=re.S)


MONO = '<span class="eq-mono" aria-hidden="true">DO</span>'   # ficha del 21-12 por la mañana, antes de tener la foto
FOTO = '<img src="img/equipo-diego.jpg" alt="Diego Ojeda, relator">'


def equipo(s):
    s = s.replace(MONO, FOTO)
    if 'eq-p rel' in s or 'class="eq ' not in s:
        return s
    m = re.search(r'<div class="eq ([^"]*)">\s*', s)
    v3 = ' v3-eq' if 'eq-p v3-eq' in s else ''
    ficha = (f'<figure class="eq-p rel{v3} anim" style="--d:1.5"><span class="eq-foto"><img src="img/equipo-diego.jpg" alt="Diego Ojeda, relator"></span>'
             '<figcaption><b>Diego Ojeda</b><span class="eq-rol">Relator</span></figcaption></figure>')
    s = s[:m.start()] + f'<div class="eq eq-6 {m.group(1)}">' + s[m.start() + len(f'<div class="eq {m.group(1)}">'):m.end()] + ficha + s[m.end():]
    for a, b in [('Presenta al equipo: Natalia y Liss, coordinación;', 'Preséntate como relator y presenta al equipo: Natalia y Liss, coordinación;'),
                 ('Presenta al equipo: coordinación (Natalia y Liss)', 'Preséntate como relator y presenta al equipo: coordinación (Natalia y Liss)'),
                 ('presentación del equipo: coordinación (Natalia y Liss)', 'presentación del relator (Diego) y del equipo: coordinación (Natalia y Liss)')]:
        s = s.replace(a, b)
    return s


def aplicar(s):
    s = equipo(portada(espera(s)))
    if 'css/relator.css' not in s:
        ancla = '<link rel="stylesheet" href="css/equipo.css">\n'
        assert s.count(ancla) == 1
        s = s.replace(ancla, ancla + ENLACE_CSS, 1)
    return s


if __name__ == '__main__':
    p = Path(__file__).resolve().parent.parent / 'index.html'
    antes = p.read_text(encoding='utf-8')
    despues = aplicar(antes)
    if despues != antes:
        p.write_bytes(despues.encode('utf-8'))
    n = len(re.findall(r'<section class="slide', despues))
    print('index.html:', 'sin cambios' if despues == antes else 'datos del relator aplicados', f'({n} láminas)', file=sys.stdout)
