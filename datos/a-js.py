"""Pasa datos/gemini-respuestas.json a js/datos-gemini.js (las experiencias lo leen sin internet).
   python datos/a-js.py"""
import json
from pathlib import Path
raiz = Path(__file__).resolve().parent.parent
d = json.loads((raiz / 'datos' / 'gemini-respuestas.json').read_text(encoding='utf-8'))
js = ('/* Generado por datos/a-js.py desde datos/gemini-respuestas.json: no editar a mano.\n'
      '   Respuestas reales de Gemini, copiadas tal cual el 27-11-2026. */\n'
      'window.DATOS_GEMINI = ' + json.dumps(d, ensure_ascii=False, indent=1) + ';\n')
(raiz / 'js' / 'datos-gemini.js').write_text(js, encoding='utf-8')
print('js/datos-gemini.js:', len(js), 'caracteres')
