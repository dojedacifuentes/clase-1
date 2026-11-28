"""Integra «Entrena tu filtro» en la lámina del machine learning (tema 1). Se puede correr más de una vez."""
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from integrar import cabecera, cargar, envolver, guardar  # noqa: E402

s = cargar()
s = cabecera(s, css=['exp-entrena.css'], js=['exp-entrena.js'])
s = envolver(
    s, '¿Qué es el machine learning?', 'entrena', 'Tema 1 · Laboratorio de machine learning',
    'Entrena tu filtro de correo',
    '<p><b>Entrena tu filtro</b> (S etiqueta con sesgo, R vuelve a empezar). Es un clasificador de verdad, pequeño: '
    'aprende de las etiquetas de la izquierda y clasifica los correos nuevos de la derecha. Pide al chat que decida '
    'cómo etiquetar uno, cámbialo y mira cómo cambian las palabras que pesan y las predicciones. Después aprieta '
    '«Etiquetar con sesgo»: todo lo que dice «proveedor» o «factura» pasa a spam, y el filtro empieza a mandar a spam '
    'la factura de guantes. Los datos con sesgo enseñan sesgo.</p>')
guardar(s)
print('listo')
