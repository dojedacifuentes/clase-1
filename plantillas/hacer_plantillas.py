"""Plantillas de una página (Word) para las cuatro entregas del módulo 1.

    python plantillas/hacer_plantillas.py      # deja entrega-1.docx … entrega-4.docx en esta carpeta

Las partes siguen el «Lo que entregas» de cada práctica evaluada del aula (curso-ia-generativa-laboral/actividades/M1-AE*.md).
Las mismas partes están en entregas.js (formulario en línea que descarga Word y PDF): si cambias una, cambia la otra.
"""
from pathlib import Path

from docx import Document
from docx.enum.table import WD_TABLE_ALIGNMENT
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml import OxmlElement
from docx.oxml.ns import qn
from docx.shared import Cm, Pt, RGBColor

AQUI = Path(__file__).resolve().parent
FRAMBUESA = RGBColor(0xBE, 0x34, 0x55)
NOCHE = RGBColor(0x0B, 0x1F, 0x3A)
GRIS = RGBColor(0x5E, 0x6B, 0x7D)
LETRA = 'Arial'


def base(titulo, bajada):
    d = Document()
    sec = d.sections[0]
    sec.page_width, sec.page_height = Cm(21.59), Cm(27.94)  # carta
    sec.left_margin = sec.right_margin = Cm(2)
    sec.top_margin, sec.bottom_margin = Cm(1.6), Cm(1.5)
    st = d.styles['Normal']
    st.font.name = LETRA
    st.font.size = Pt(10)
    st.element.rPr.rFonts.set(qn('w:eastAsia'), LETRA)
    st.paragraph_format.space_after = Pt(2)
    p = d.add_paragraph()
    r = p.add_run('Taller 1 · Módulo 1 · IA generativa para entornos laborales')
    r.font.size, r.font.color.rgb, r.bold = Pt(8.5), FRAMBUESA, True
    p = d.add_paragraph()
    r = p.add_run(titulo)
    r.font.size, r.bold, r.font.color.rgb = Pt(15), True, NOCHE
    p.paragraph_format.space_after = Pt(1)
    p = d.add_paragraph()
    r = p.add_run(bajada)
    r.font.size, r.font.color.rgb = Pt(9), GRIS
    p = d.add_paragraph()
    r = p.add_run('Nombre: ____________________________    Cargo: ____________________________')
    r.font.size = Pt(9.5)
    p.paragraph_format.space_after = Pt(6)
    return d


def titulo(d, texto, nota=''):
    p = d.add_paragraph()
    p.paragraph_format.space_before = Pt(7)
    p.paragraph_format.space_after = Pt(2)
    r = p.add_run(texto)
    r.bold, r.font.size, r.font.color.rgb = True, Pt(10.5), NOCHE
    if nota:
        r = p.add_run('  ' + nota)
        r.font.size, r.font.color.rgb = Pt(8.5), GRIS


def alto(fila, cm):
    tr = fila._tr
    trPr = tr.get_or_add_trPr()
    h = OxmlElement('w:trHeight')
    h.set(qn('w:val'), str(int(cm * 567)))
    h.set(qn('w:hRule'), 'atLeast')
    trPr.append(h)


def fondo(celda, color='EEF2F7'):
    tcPr = celda._tc.get_or_add_tcPr()
    shd = OxmlElement('w:shd')
    shd.set(qn('w:val'), 'clear')
    shd.set(qn('w:color'), 'auto')
    shd.set(qn('w:fill'), color)
    tcPr.append(shd)


def caja(d, cm, guia=''):
    t = d.add_table(rows=1, cols=1)
    t.style = 'Table Grid'
    alto(t.rows[0], cm)
    if guia:
        p = t.cell(0, 0).paragraphs[0]
        r = p.add_run(guia)
        r.font.size, r.font.color.rgb = Pt(8.5), GRIS
    return t


def tabla(d, encabezados, filas, anchos, alto_fila=0.9):
    t = d.add_table(rows=1 + len(filas), cols=len(encabezados))
    t.style = 'Table Grid'
    t.alignment = WD_TABLE_ALIGNMENT.CENTER
    for j, h in enumerate(encabezados):
        c = t.cell(0, j)
        fondo(c)
        r = c.paragraphs[0].add_run(h)
        r.bold, r.font.size = True, Pt(9)
    for i, fila in enumerate(filas, start=1):
        alto(t.rows[i], alto_fila)
        for j, v in enumerate(fila):
            if v:
                r = t.cell(i, j).paragraphs[0].add_run(v)
                r.font.size = Pt(9)
                if j == 0:
                    r.bold = True
    for fila in t.rows:
        for j, w in enumerate(anchos):
            fila.cells[j].width = Cm(w)
    return t


def aviso(d, texto):
    p = d.add_paragraph()
    p.paragraph_format.space_before = Pt(8)
    r = p.add_run('Antes de subir: ' + texto)
    r.font.size, r.font.color.rgb, r.italic = Pt(8.5), FRAMBUESA, True


DATOS = 'cambia nombres, RUT, montos y documentos por datos inventados. Una página, en PDF o Word, en «Entrega y revisión docente» de su tema.'


def entrega1():
    d = base('Entrega 1 · Tres usos y dos límites en tu cargo',
             'Una ficha con dos partes: cómo funciona la IA generativa y qué tipos hay, en tus palabras, y una tabla con tres usos y dos límites en tareas de tu cargo.')
    titulo(d, '1. Cómo genera sus respuestas un asistente de IA generativa', 'con tus palabras, sin copiar una definición')
    caja(d, 2.6)
    titulo(d, '2. Tipos de IA generativa y qué produce cada uno')
    tabla(d, ['Tipo', 'Qué produce (en una frase)'], [['', ''], ['', ''], ['', ''], ['', '']], [5, 12.5], 0.75)
    titulo(d, '3. Tres usos y dos límites en tareas de tu cargo', 'los límites, propios de la IA generativa (por ejemplo, que puede inventar datos)')
    tabla(d, ['', 'Tarea concreta de tu cargo', 'Ejemplo de tu semana'],
          [['Uso 1', '', ''], ['Uso 2', '', ''], ['Uso 3', '', ''], ['Límite 1', '', ''], ['Límite 2', '', '']], [2.2, 7.6, 7.7], 1.05)
    aviso(d, DATOS)
    d.save(AQUI / 'entrega-1.docx')


def entrega2():
    d = base('Entrega 2 · Una plantilla para la tarea que más repites',
             'Una plantilla de prompt en dos versiones, con rol, contexto, tarea y formato marcados, la respuesta final y dos líneas con lo que cambiaste.')
    titulo(d, 'La tarea que más repites', 'de preferencia, resumir, reescribir o clasificar')
    caja(d, 0.9)
    titulo(d, 'Versión 1 del prompt', 'marca cada parte con su nombre entre corchetes')
    caja(d, 2.6, '[rol] …    [contexto] …    [tarea] …    [formato] …')
    titulo(d, 'Qué falló en la primera respuesta')
    caja(d, 1.2)
    titulo(d, 'Versión 2 del prompt', 'con sus partes marcadas')
    caja(d, 2.6, '[rol] …    [contexto] …    [tarea] …    [formato] …')
    titulo(d, 'Respuesta final')
    caja(d, 4.2)
    titulo(d, 'Dos líneas: qué falló en la primera respuesta y qué cambiaste')
    caja(d, 1.2)
    aviso(d, DATOS)
    d.save(AQUI / 'entrega-2.docx')


def entrega3():
    d = base('Entrega 3 · La configuración de una tarea de tu cargo',
             'Una tabla con la misma consigna en dos configuraciones (temperatura, longitud o iteración), las dos salidas, cuál eliges y por qué.')
    titulo(d, 'Objetivo de la tarea', 'en una frase')
    caja(d, 1.0)
    titulo(d, 'Parámetro que elegiste y por qué calza con ese objetivo', 'longitud o iteración funcionan en cualquier chat')
    caja(d, 1.3)
    titulo(d, 'La consigna', 'igual en las dos configuraciones; cada prueba en una conversación nueva')
    caja(d, 1.5)
    titulo(d, 'Las dos configuraciones y sus salidas')
    tabla(d, ['', 'Configuración A', 'Configuración B'],
          [['Qué cambiaste', '', ''], ['Salida', '', '']], [3, 7.3, 7.2], 1.0)
    t = d.tables[-1]
    alto(t.rows[2], 6.6)
    titulo(d, 'Cuál eliges y por qué', 'con una diferencia concreta entre las dos salidas')
    caja(d, 1.6)
    aviso(d, DATOS)
    d.save(AQUI / 'entrega-3.docx')


def entrega4():
    d = base('Entrega 4 · Valida antes de usarlo en tu trabajo',
             'Una respuesta de IA sobre un tema de tu trabajo, una tabla con dos afirmaciones contrastadas en dos fuentes cada una, tu decisión y la versión corregida.')
    titulo(d, 'Tu consulta a la IA', 'que tenga respuesta en fuentes públicas y no necesite datos de personas ni de tu empresa')
    caja(d, 1.0)
    titulo(d, 'La respuesta', 'o la parte que vas a validar')
    caja(d, 3.6)
    titulo(d, 'Dos afirmaciones contrastadas', 'fuentes independientes entre sí, con su enlace')
    tabla(d, ['Afirmación', 'Fuente 1 (enlace)', 'Fuente 2 (enlace)', 'Decisión'],
          [['1.', '', '', 'Mantener · corregir · descartar'], ['2.', '', '', 'Mantener · corregir · descartar']],
          [5, 4.4, 4.4, 3.7], 2.1)
    titulo(d, 'El error, dato sin respaldo o sesgo que encontraste')
    caja(d, 1.6)
    titulo(d, 'Versión corregida', 'solo con lo verificado')
    caja(d, 3.4)
    aviso(d, DATOS + ' Una fuente citada por la IA no está verificada hasta que la abres.')
    d.save(AQUI / 'entrega-4.docx')


if __name__ == '__main__':
    for f in (entrega1, entrega2, entrega3, entrega4):
        f()
    print('listo:', ', '.join(sorted(p.name for p in AQUI.glob('entrega-*.docx'))))
