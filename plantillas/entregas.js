/* =====================================================================
   Las cuatro entregas del módulo 1: textos y partes de cada plantilla.
   De aquí salen el formulario en línea, el Word y el PDF que se descargan.

   Son las mismas partes de hacer_plantillas.py (las plantillas en blanco
   entrega-N.docx). Si cambias un texto aquí, cámbialo también allá.

   Tipos de parte:
   - caja:  un recuadro de texto. alto = alto mínimo del recuadro en cm.
            guia = texto gris que se ve mientras está vacío.
   - tabla: columnas con encabezado y ancho en cm; una fila por elemento
            de «filas». En la columna con rotulo:true va el nombre de la
            fila (Uso 1, Salida…); con prefijo:true, el nombre de la fila
            va delante de la respuesta (1., 2.); con opciones, se elige
            de una lista; con enlace:true, se espera un enlace.
            En el celular cada fila se ve como tarjeta: su título es el
            rótulo, el nombre o el título de la fila.
   ===================================================================== */
(function () {
  'use strict';

  var DATOS = 'cambia nombres, RUT, montos y documentos por datos inventados. ' +
    'Una página, en PDF o Word, en «Entrega y revisión docente» de su tema.';
  var GUIA_PROMPT = '[rol] …    [contexto] …    [tarea] …    [formato] …';

  window.PLANTILLAS = {
    cabecera: 'Taller 1 · Módulo 1 · IA generativa para entornos laborales',
    aula: 'formacion.empoderatech.com',
    avisoWeb: 'Antes de subir: cambia nombres, RUT, montos y documentos por datos inventados. ' +
      'Con datos reales, la entrega queda en 0 puntos y se reenvía.',
    entregas: [
      {
        n: 1,
        titulo: 'Tres usos y dos límites en tu cargo',
        archivo: 'Tres-usos-y-dos-limites',
        tema: 'Fundamentos de IA generativa',
        bajada: 'Una ficha con dos partes: cómo funciona la IA generativa y qué tipos hay, en tus palabras, ' +
          'y una tabla con tres usos y dos límites en tareas de tu cargo.',
        partes: [
          { tipo: 'caja', id: 'como-genera', alto: 2.6,
            titulo: '1. Cómo genera sus respuestas un asistente de IA generativa',
            nota: 'con tus palabras, sin copiar una definición' },
          { tipo: 'tabla', id: 'tipos', alto: 0.75,
            titulo: '2. Tipos de IA generativa y qué produce cada uno',
            columnas: [
              { encabezado: 'Tipo', ancho: 5 },
              { encabezado: 'Qué produce (en una frase)', ancho: 12.5 }
            ],
            filas: [{ titulo: 'Tipo 1' }, { titulo: 'Tipo 2' }, { titulo: 'Tipo 3' }, { titulo: 'Tipo 4' }] },
          { tipo: 'tabla', id: 'usos', alto: 1.05,
            titulo: '3. Tres usos y dos límites en tareas de tu cargo',
            nota: 'los límites, propios de la IA generativa (por ejemplo, que puede inventar datos)',
            columnas: [
              { encabezado: '', ancho: 2.2, rotulo: true },
              { encabezado: 'Tarea concreta de tu cargo', ancho: 7.6 },
              { encabezado: 'Ejemplo de tu semana', ancho: 7.7 }
            ],
            filas: [{ rotulo: 'Uso 1' }, { rotulo: 'Uso 2' }, { rotulo: 'Uso 3' }, { rotulo: 'Límite 1' }, { rotulo: 'Límite 2' }] }
        ],
        aviso: DATOS
      },
      {
        n: 2,
        titulo: 'Una plantilla para la tarea que más repites',
        archivo: 'Plantilla-para-la-tarea-que-mas-repites',
        tema: 'Prompts efectivos',
        bajada: 'Una plantilla de prompt en dos versiones, con rol, contexto, tarea y formato marcados, ' +
          'la respuesta final y dos líneas con lo que cambiaste.',
        partes: [
          { tipo: 'caja', id: 'tarea', alto: 0.9,
            titulo: 'La tarea que más repites', nota: 'de preferencia, resumir, reescribir o clasificar' },
          { tipo: 'caja', id: 'version-1', alto: 2.6, guia: GUIA_PROMPT,
            titulo: 'Versión 1 del prompt', nota: 'marca cada parte con su nombre entre corchetes' },
          { tipo: 'caja', id: 'que-fallo', alto: 1.2,
            titulo: 'Qué falló en la primera respuesta' },
          { tipo: 'caja', id: 'version-2', alto: 2.6, guia: GUIA_PROMPT,
            titulo: 'Versión 2 del prompt', nota: 'con sus partes marcadas' },
          { tipo: 'caja', id: 'respuesta-final', alto: 4.2,
            titulo: 'Respuesta final' },
          { tipo: 'caja', id: 'dos-lineas', alto: 1.2,
            titulo: 'Dos líneas: qué falló en la primera respuesta y qué cambiaste' }
        ],
        aviso: DATOS
      },
      {
        n: 3,
        titulo: 'La configuración de una tarea de tu cargo',
        archivo: 'Configuracion-de-una-tarea',
        tema: 'Parámetros de generación',
        bajada: 'Una tabla con la misma consigna en dos configuraciones (temperatura, longitud o iteración), ' +
          'las dos salidas, cuál eliges y por qué.',
        partes: [
          { tipo: 'caja', id: 'objetivo', alto: 1.0,
            titulo: 'Objetivo de la tarea', nota: 'en una frase' },
          { tipo: 'caja', id: 'parametro', alto: 1.3,
            titulo: 'Parámetro que elegiste y por qué calza con ese objetivo',
            nota: 'longitud o iteración funcionan en cualquier chat' },
          { tipo: 'caja', id: 'consigna', alto: 1.5,
            titulo: 'La consigna', nota: 'igual en las dos configuraciones; cada prueba en una conversación nueva' },
          { tipo: 'tabla', id: 'configuraciones', alto: 1.0,
            titulo: 'Las dos configuraciones y sus salidas',
            columnas: [
              { encabezado: '', ancho: 3, rotulo: true },
              { encabezado: 'Configuración A', ancho: 7.3 },
              { encabezado: 'Configuración B', ancho: 7.2 }
            ],
            filas: [{ rotulo: 'Qué cambiaste' }, { rotulo: 'Salida', alto: 6.6 }] },
          { tipo: 'caja', id: 'eleccion', alto: 1.6,
            titulo: 'Cuál eliges y por qué', nota: 'con una diferencia concreta entre las dos salidas' }
        ],
        aviso: DATOS
      },
      {
        n: 4,
        titulo: 'Valida antes de usarlo en tu trabajo',
        archivo: 'Valida-antes-de-usarlo',
        tema: 'Validación de resultados',
        bajada: 'Una respuesta de IA sobre un tema de tu trabajo, una tabla con dos afirmaciones contrastadas ' +
          'en dos fuentes cada una, tu decisión y la versión corregida.',
        partes: [
          { tipo: 'caja', id: 'consulta', alto: 1.0,
            titulo: 'Tu consulta a la IA',
            nota: 'que tenga respuesta en fuentes públicas y no necesite datos de personas ni de tu empresa' },
          { tipo: 'caja', id: 'respuesta', alto: 3.6,
            titulo: 'La respuesta', nota: 'o la parte que vas a validar' },
          { tipo: 'tabla', id: 'afirmaciones', alto: 2.1,
            titulo: 'Dos afirmaciones contrastadas', nota: 'fuentes independientes entre sí, con su enlace',
            columnas: [
              { encabezado: 'Afirmación', ancho: 5, prefijo: true },
              { encabezado: 'Fuente 1 (enlace)', ancho: 4.4, enlace: true },
              { encabezado: 'Fuente 2 (enlace)', ancho: 4.4, enlace: true },
              { encabezado: 'Decisión', ancho: 3.7, opciones: ['Mantener', 'Corregir', 'Descartar'],
                vacio: 'Mantener · corregir · descartar' }
            ],
            filas: [{ rotulo: '1.', nombre: 'Afirmación 1' }, { rotulo: '2.', nombre: 'Afirmación 2' }] },
          { tipo: 'caja', id: 'error', alto: 1.6,
            titulo: 'El error, dato sin respaldo o sesgo que encontraste' },
          { tipo: 'caja', id: 'corregida', alto: 3.4,
            titulo: 'Versión corregida', nota: 'solo con lo verificado' }
        ],
        aviso: DATOS + ' Una fuente citada por la IA no está verificada hasta que la abres.'
      }
    ]
  };
})();
