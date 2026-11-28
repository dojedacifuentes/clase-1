"""Integra en index.html las portadillas 02 a 05 hechas en pruebas/portadilla-0N.html (intervención del 27-11-2026).

    python datos/paso-portadillas.py 02 04        # solo esas
    python datos/paso-portadillas.py              # las cuatro que tengan su página de prueba

Toma de la página de prueba la <section> que trae data-exp="portadilla-0N", quita los «../» de las rutas, comprueba
que su vista original sea la misma lámina de ahora y la pone en lugar de la actual. Agrega las líneas de cabecera.
Se puede correr más de una vez.
"""
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from integrar import cargar, guardar, seccion  # noqa: E402

RAIZ = Path(__file__).resolve().parent.parent
TITULOS = {
    '02': 'Tema 2 · Prompts efectivos',
    '03': 'Salas 1 · Entregas 1 y 2',
    '04': 'Tema 3 · Parámetros de generación',
    '05': 'Tema 4 · Validación de resultados',
}
norm = lambda t: re.sub(r'\s+', ' ', t).strip()


def integrar(s, n):
    prueba = RAIZ / 'pruebas' / f'portadilla-{n}.html'
    if not prueba.exists():
        print(n, 'sin página de prueba: se salta')
        return s
    pr = prueba.read_text(encoding='utf-8')
    k = pr.index(f'data-exp="portadilla-{n}"')
    a = pr.rindex('<section', 0, k)
    b = pr.index('</section>', k) + len('</section>')
    nuevo = pr[a:b].replace('../', '')
    titulo = TITULOS[n]
    ia, ib = seccion(s, titulo)
    viejo = s[ia:ib]
    if f'data-exp="portadilla-{n}"' in viejo:
        print(n, 'ya integrada: se reemplaza por la versión de la página de prueba')
    else:
        cuerpo = viejo[viejo.index('>') + 1:viejo.rindex('</section>')]
        cuerpo = re.sub(r'<aside class="notas">.*?</aside>', '', cuerpo, flags=re.S)
        vo = nuevo[nuevo.index('<div class="vista-original">'):nuevo.index('<div class="vista-exp"')]
        if norm(cuerpo) not in norm(vo):
            raise SystemExit(f'{n}: la vista original no coincide con la lámina actual; revisar antes de integrar')
    s = s[:ia] + nuevo + s[ib:]
    css = f'<link rel="stylesheet" href="css/exp-portadilla-{n}.css">\n'
    js = f'<script src="js/exp-portadilla-{n}.js" defer></script>\n'
    if css not in s:
        ancla = '<link rel="stylesheet" href="css/exp-aula.css">\n'
        s = s.replace(ancla, ancla + css, 1)
    if js not in s:
        ancla = '<script src="js/exp-aula.js" defer></script>\n'
        s = s.replace(ancla, ancla + js, 1)
    print(n, 'integrada en «' + titulo + '»')
    return s


if __name__ == '__main__':
    pedidas = sys.argv[1:] or list(TITULOS)
    s = cargar()
    for n in pedidas:
        s = integrar(s, n)
    guardar(s)
    print('láminas:', len(re.findall(r'<section class="slide', s)))
