"""Lámina «Tipos de IA»: cada tipo se cliquea y muestra ejemplos reales de uso diario (pedido del 30-11-2026).

La lámina original queda en .vista-original (PPTX, PDF y celular); la experiencia va en .vista-exp con
js/exp-tipos.js y css/exp-tipos.css. Se puede correr más de una vez.
"""
from integrar import cargar, guardar, cabecera, envolver

NOTAS = ('<p><b>La IA en tu día:</b> haz clic en cada tipo (o presiona 1 a 4) y, en vez del esquema, aparecen '
         'ejemplos reales de uso diario; otro clic o Esc vuelve al esquema. Antes de abrir cada uno, pregunta en el '
         'chat dónde lo han visto hoy.</p><p>Remate: antes de llegar a la pega ya usaste IA varias veces, en el '
         'correo, el banco, el celular y la tele. Hoy nos quedamos con la que genera.</p>')

s = cargar()
s = envolver(s, 'Tipos de IA', 'tipos', 'Tema 1 · Tipos de IA', 'Tipos de IA, según lo que hacen', NOTAS)
s = cabecera(s, css=['exp-tipos.css'], js=['exp-tipos.js'])
guardar(s)
print('lámina «Tipos de IA» lista')
