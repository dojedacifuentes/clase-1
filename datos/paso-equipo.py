"""Lámina 2 nueva: el equipo del taller (pedido del 30-11-2026). Fotos y cargos de la carpeta del equipo en Drive.

Va después de la portada; el gancho del taco pasa a ser la lámina 3. Se puede correr más de una vez.
"""
import importlib.util
from pathlib import Path

from integrar import cargar, guardar

spec = importlib.util.spec_from_file_location('reparos', Path(__file__).with_name('paso-reparos.py'))
reparos = importlib.util.module_from_spec(spec)
spec.loader.exec_module(reparos)

GENTE = [('natalia', 'Natalia', 'Coordinación', ''), ('liss', 'Liss', 'Coordinación', ''),
         ('kervy', 'Kervy', 'Facilitadora', ' fac'), ('luis', 'Luis', 'Facilitador', ' fac'),
         ('anyeli', 'Anyeli', 'Administrativo', ' adm')]
fig = '\n'.join(
    f'    <figure class="eq-p{c} anim" style="--d:{i + 2}"><span class="eq-foto"><img src="img/equipo-{a}.jpg" alt="{n}, {r}"></span>'
    f'<figcaption><b>{n}</b><span class="eq-rol">{r}</span></figcaption></figure>'
    for i, (a, n, r, c) in enumerate(GENTE))
LAMINA = f'''<!-- 2 · El equipo (30-11: presentación del equipo, fotos y cargos de su carpeta en Drive) -->
<section class="slide" data-titulo="El equipo" data-parte="Apertura">
  <header class="cab"><p class="kicker anim">Bienvenida · Quiénes te acompañan</p><h1 class="anim" style="--d:1">El equipo del taller</h1></header>
  <div class="eq crece">
{fig}
  </div>
  <div class="banda anim" style="--d:7"><span class="ico-b">👋</span><p>¿Dudas durante el taller? <b>Escríbelas en el chat.</b></p></div>
  <aside class="notas"><p>Presenta al equipo: Natalia y Liss, coordinación; Kervy y Luis, facilitación; Anyeli, la parte administrativa. Pide que saluden en el chat con su nombre y su cargo.</p><p>Fotos y cargos tal como están en la carpeta del equipo en Drive (30-11-2026).</p></aside>
</section>'''


def main():
    s = cargar()
    if 'data-titulo="El equipo"' in s:
        print('sin cambios: la lámina del equipo ya está')
        return
    if 'css/equipo.css' not in s:
        s = s.replace('<link rel="stylesheet" href="css/reparos.css">\n',
                      '<link rel="stylesheet" href="css/reparos.css">\n<link rel="stylesheet" href="css/equipo.css">\n', 1)
    ancla = '<!-- 2 · Gancho -->'
    assert s.count(ancla) == 1
    s = s.replace(ancla, LAMINA + '\n\n' + ancla, 1)
    s = reparos.renumerar(s)
    guardar(s)
    print('lámina 2: el equipo')


if __name__ == '__main__':
    main()
