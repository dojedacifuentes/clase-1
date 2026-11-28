"""Versiones «una tinta blanco» de dos logos animados del kit (logo-animado-empoderatech/svg).

El kit trae el logo principal sobre oscuro: disco negro, interruptor gris, barra y punto frambuesa. La portada usa el
logo una tinta blanco (img/etech-logo-blanco.svg): disco blanco con el interruptor calado. Aquí se cambian solo los
colores, con la misma geometría y la misma animación:
  disco #000000 → blanco · interruptor #282828 → noche #00060F (hace de calado) · barra, punto y onda → blanco.

    python datos/logo-blanco.py     # deja img/etech-logo-latido-blanco.svg y img/etech-logo-encendido-blanco.svg
"""
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
KIT = RAIZ.parent / 'logo-animado-empoderatech' / 'svg'
CAMBIOS = [
    ('fill="#000000"', 'fill="#FFFFFF"'),
    ('stroke="#282828"', 'stroke="#00060F"'),
    ('fill="#282828"', 'fill="#00060F"'),
    ('fill="#BE3455"', 'fill="#FFFFFF"'),
    ('stroke="#BE3455"', 'stroke="#FFFFFF"'),
]

for pieza in ('latido', 'encendido'):
    s = (KIT / f'etech-logo-{pieza}-sobre-oscuro.svg').read_text(encoding='utf-8')
    for a, b in CAMBIOS:
        assert a in s, (pieza, a)
        s = s.replace(a, b)
    s = s.replace(f'logo animado: {pieza}', f'logo animado: {pieza} (una tinta blanco)')
    destino = RAIZ / 'img' / f'etech-logo-{pieza}-blanco.svg'
    destino.write_text(s, encoding='utf-8')
    print('listo:', destino.relative_to(RAIZ))
