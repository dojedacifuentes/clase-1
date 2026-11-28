"""Lámina 3 «¿Dónde estamos?»: agrega la experiencia «El curso en un vistazo» (28-11-2026).

La lámina original queda tal cual en .vista-original (PPTX, PDF y celular); la experiencia va en
.vista-exp con js/exp-curso.js y css/exp-curso.css. Agrega a la cabecera esos archivos y la precarga
de los banners de los módulos (img/banner-modulo-N.jpg, los mismos del aula).
Se puede correr más de una vez: si la lámina ya está envuelta, no la toca.
"""
from integrar import cargar, guardar, cabecera, envolver

TITULO = '¿Dónde estamos?'
KICKER = 'Curso · Inteligencia artificial (IA) generativa para entornos laborales'
NOTAS = (
    '<p><b>El curso en un vistazo:</b> haz clic en un módulo (o presiona 1 a 6; Enter pasa al siguiente) y aparecen '
    'sus aprendizajes esperados, cada uno unido a su entrega en el aula. Un clic en un aprendizaje esperado muestra su '
    'enunciado completo.</p>'
    '<p>Dilo en simple: son seis módulos y 22 aprendizajes esperados. Por cada aprendizaje esperado hay una entrega en '
    'el aula, en su tema («Entrega y revisión docente»): 22 en todo el curso. Hoy avanzamos las cuatro del módulo 1.</p>'
    '<p>La pregunta de cada módulo es la de su reto en el aula (Camila, Andrés y Rosa), y la foto es su banner. Los '
    'nombres de las entregas son los de las prácticas evaluadas del aula.</p>'
)

s = cargar()
s = envolver(s, TITULO, 'curso', KICKER, TITULO, NOTAS)
s = cabecera(s, css=['exp-curso.css'], js=['exp-curso.js'])
ancla = '<link rel="prefetch" href="img/aula-nota.jpg">\n'
for k in range(1, 7):
    l = f'<link rel="prefetch" href="img/banner-modulo-{k}.jpg">\n'
    if l not in s:
        s = s.replace(ancla, ancla + l, 1)
        ancla = l
guardar(s)
print('lámina 3 lista')
