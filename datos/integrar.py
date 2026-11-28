"""Ayudas para integrar experiencias en index.html (intervención del 27-11-2026).

envolver(): deja el contenido original de una lámina en .vista-original y agrega la .vista-exp.
cabecera(): agrega los <link> y <script> de una experiencia, una sola vez.
"""
import html
import json
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
IDX = RAIZ / 'index.html'


def cargar():
    return IDX.read_text(encoding='utf-8')


def guardar(s):
    IDX.write_text(s, encoding='utf-8')


def cabecera(s, css=(), js=()):
    ancla_css = '<link rel="stylesheet" href="css/exp-temperatura.css">\n'
    ancla_js = '<script src="js/exp-temperatura.js" defer></script>\n'
    for c in css:
        l = f'<link rel="stylesheet" href="css/{c}">\n'
        if l not in s:
            s = s.replace(ancla_css, ancla_css + l, 1)
            ancla_css = l
    for j in js:
        l = f'<script src="js/{j}" defer></script>\n'
        if l not in s:
            s = s.replace(ancla_js, ancla_js + l, 1)
            ancla_js = l
    return s


def seccion(s, titulo):
    i = s.index(f'data-titulo="{titulo}"')
    a = s.rindex('<section', 0, i)
    b = s.index('</section>', i) + len('</section>')
    return a, b


def envolver(s, titulo, exp, kicker, h1, notas_extra):
    a, b = seccion(s, titulo)
    sec = s[a:b]
    if 'vista-exp' in sec:
        return s
    cab_fin = sec.index('>') + 1
    n_ini = sec.index('  <aside class="notas">')
    original = sec[cab_fin:n_ini].strip('\n')
    original = '\n'.join('  ' + l if l.strip() else l for l in original.split('\n'))
    notas = sec[n_ini:].replace('<aside class="notas">', '<aside class="notas">' + notas_extra, 1)
    nuevo = (sec[:cab_fin] + '\n  <div class="vista-original">\n' + original + '\n  </div>\n'
             f'  <div class="vista-exp" data-exp="{exp}">\n'
             f'    <header class="cab"><p class="kicker">{kicker}</p><h1>{h1}</h1></header>\n'
             '  </div>\n' + notas)
    return s[:a] + nuevo + s[b:]


def reemplazar(s, titulo, nuevo):
    a, b = seccion(s, titulo)
    return s[:a] + nuevo + s[b:]


def parrafos(texto, marcas=(), vinetas=(), negritas=()):
    out = []
    for p in texto.split('\n\n'):
        t = html.escape(p, quote=False)
        for frag, clase in marcas:
            f = html.escape(frag, quote=False)
            if f in t:
                t = t.replace(f, f'<span class="marca {clase}">{f}</span>', 1)
        clase = ' class="vineta"' if p in vinetas else ''
        if p in negritas:
            t = f'<b>{t}</b>'
        out.append(f'<p{clase}>{t}</p>')
    return ''.join(out)


def datos():
    return json.loads((RAIZ / 'datos' / 'gemini-respuestas.json').read_text(encoding='utf-8'))['respuestas']
