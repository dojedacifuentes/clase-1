"""Referencias con las fuentes de los ejemplos de «Tipos de IA» (30-11-2026): pasan de 3 a 4 láminas.

Las obras de Google sin fecha llevan letra por orden alfabético del título (APA 7). Con las tres nuevas, las citas
anteriores cambian de letra: (s. f.-b) → c, (s. f.-c) → d, (s. f.-d) → f, (s. f.-e) → g y (s. f.-f) → h.
Se puede correr más de una vez: si ya hay «Referencias (1 de 4)», no toca nada.
"""
import re

from integrar import cargar, guardar, seccion

NUEVAS = {
    'apple21': 'Apple. (2021, 28 de julio). <i>Recognizing people in Photos through private on-device machine learning</i>. Apple Machine Learning Research. https://machinelearning.apple.com/research/recognizing-people-photos',
    'apple26': 'Apple. (2026, 1 de octubre). <i>Acerca de la tecnología avanzada de Face ID</i>. Soporte de Apple. https://support.apple.com/es-cl/102381',
    'benyair': 'Ben-Yair, S. (2023, 10 de mayo). Magic Editor en Google Fotos: nuevas funciones de edición de IA para reimaginar tus fotos. <i>Blog de Google</i>. https://blog.google/intl/es-419/actualizaciones-de-producto/magic-editor-en-google-fotos-nuevas-funciones-de-edicion-de-ia-para-reimaginar-tus-fotos/',
    'canva': 'Canva. (s. f.). <i>Usa Contenido Mágico para crear fotos, elementos gráficos, videos y diseños 3D</i>. Centro de Ayuda de Canva. https://www.canva.com/es_419/help/using-magic-media/',
    'edwards': 'Edwards, C. (2022, 28 de septiembre). Search On 2022: Busca y explora la información de nuevas maneras. <i>Blog de Google</i>. https://blog.google/intl/es-419/noticias-de-la-empresa/search-on-2022-busca-y-explora-la-informacion-de-nuevas-maneras/',
    'goodrow': 'Goodrow, C. (2021, 15 de septiembre). Sobre el sistema de recomendaciones de YouTube. <i>Blog oficial de YouTube</i>. https://blog.youtube/intl/es-419/inside-youtube/sobre-el-sistema-de-recomendaciones-de-youtube/',
    'g_borradores': 'Google. (s. f.-b). <i>Cómo crear borradores de correos electrónicos con Gemini en Gmail</i>. Ayuda de Gmail. https://support.google.com/mail/answer/13955415?hl=es-419',
    'g_seguridad': 'Google. (s. f.-e). <i>Configuración de seguridad y privacidad de Gmail para correos electrónicos</i>. Centro de Seguridad de Google. https://safety.google/intl/es-419/gmail/',
    'g_apps': 'Google. (s. f.-i). <i>Usa las Apps con Gemini</i>. Ayuda de Aplicaciones con Gemini. https://support.google.com/gemini/answer/13275745?hl=es-419',
    'lau': 'Lau, J. (2020, 3 de septiembre). El ABC de Google Maps: cómo usamos inteligencia artificial para predecir el tránsito y determinar rutas. <i>Blog de Google</i>. https://blog.google/intl/es-419/actualizaciones-de-producto/informacion/el-abc-de-google-maps-como-usamos/',
    'netflix': 'Netflix. (s. f.). <i>Cómo funciona el sistema de recomendaciones de Netflix</i>. Centro de ayuda de Netflix. https://help.netflix.com/es/node/100639',
    'schalkwyk': 'Schalkwyk, J. (2019, 12 de marzo). An all-neural on-device speech recognizer. <i>Google Research Blog</i>. https://research.google/blog/an-all-neural-on-device-speech-recognizer/',
    'spotify': 'Spotify. (2024, 17 de julio). <i>Spotify presenta AI DJ en español para los fans de la música en todo el mundo</i>. Spotify Newsroom. https://newsroom.spotify.com/2024-07-17/ai-dj-espanol-livi/',
    'tiktok': 'TikTok. (s. f.). <i>Introducción al sistema de recomendaciones de TikTok</i>. Centro de Seguridad de TikTok. https://www.tiktok.com/safety/es/policies-and-engagement/recommendation-system',
    'visa': 'Visa. (2023, 30 de noviembre). <i>La IA aplicada por Visa ayudó a evitar un fraude estimado de 25.000 millones de euros en 2022</i> [Comunicado de prensa]. https://www.visa.es/sobre-la-corporacion-visa/sala-de-prensa-de-visa/press-releases.3290235.html',
}
# las citas en el texto de las láminas: de la letra más alta a la más baja, para no pisarse
REMAP = [('f', 'h'), ('e', 'g'), ('d', 'f'), ('c', 'd'), ('b', 'c')]


def main():
    s = cargar()
    if 'data-titulo="Referencias (1 de 4)"' in s:
        print('sin cambios: ya están las 4 láminas de referencias')
        return
    secs = [seccion(s, f'Referencias ({k} de 3)') for k in (1, 2, 3)]
    viejas = []
    for a, b in secs:
        viejas += re.findall(r'<li>(.*?)</li>', s[a:b], flags=re.S)

    def vieja(pref):
        m = [x for x in viejas if x.startswith(pref)]
        assert len(m) == 1, pref
        return m[0]

    def letra(x, de, a):
        return x.replace(f'Google. (s. f.-{de})', f'Google. (s. f.-{a})', 1)

    # 1) citas del texto con su letra nueva, en todo el documento menos las referencias (que se rehacen)
    inicio = secs[0][0]
    cuerpo = s[:inicio]
    for de, a in REMAP:
        cuerpo = cuerpo.replace(f'Google (s. f.-{de})', f'§{a}§')
    for _, a in REMAP:
        cuerpo = cuerpo.replace(f'§{a}§', f'Google (s. f.-{a})')
    s = cuerpo + s[inicio:]

    lista = [
        vieja('Anthropic. (s. f.)'), vieja('Anthropic. (2026)'), NUEVAS['apple21'], NUEVAS['apple26'], vieja('Associated Press'),
        NUEVAS['benyair'], NUEVAS['canva'], vieja('Caulfield'), vieja('Código del Trabajo'),
        vieja('Dirección del Trabajo. (s. f.-a)'), vieja('Dirección del Trabajo. (s. f.-b)'), NUEVAS['edwards'], NUEVAS['goodrow'],
        vieja('Google. (s. f.-a)'), NUEVAS['g_borradores'], letra(vieja('Google. (s. f.-b)'), 'b', 'c'),
        letra(vieja('Google. (s. f.-c)'), 'c', 'd'), NUEVAS['g_seguridad'], letra(vieja('Google. (s. f.-d)'), 'd', 'f'),
        letra(vieja('Google. (s. f.-e)'), 'e', 'g'), letra(vieja('Google. (s. f.-f)'), 'f', 'h'), NUEVAS['g_apps'],
        vieja('Google. (2026a'), vieja('Google. (2026b'), vieja('Google. (2026c'), vieja('Google. (2026d'),
        vieja('Kranzberg'), NUEVAS['lau'], vieja('Legg'), vieja('Ley 17.336'), vieja('Mata v. Avianca'), vieja('McCarthy'),
        vieja('Miao'), vieja('Microsoft. (2026). '), vieja('Microsoft. (2026, 13 de mayo)'),
        vieja('National Institute'), NUEVAS['netflix'], vieja('Noticias ONU'),
        vieja('OpenAI. (s. f.-a)'), vieja('OpenAI. (s. f.-b)'), vieja('OpenAI. (2025'), vieja('OpenAI. (2026)'),
        NUEVAS['schalkwyk'], NUEVAS['spotify'], NUEVAS['tiktok'], vieja('U.S. Copyright'), vieja('Vaswani'), NUEVAS['visa'],
        vieja('Wineburg'), vieja('Imágenes:'),
    ]
    assert len(lista) == len(viejas) + len(NUEVAS), (len(lista), len(viejas), len(NUEVAS))
    partes = [lista[:13], lista[13:26], lista[26:38], lista[38:]]
    bloques = []
    for k, items in enumerate(partes, start=1):
        filas = '\n'.join(f'    <li>{x}</li>' for x in items)
        bloques.append(f'''<!-- {91 + k} · Referencias ({k} de 4) -->
<section class="slide" data-titulo="Referencias ({k} de 4)" data-parte="Cierre">
  <header class="cab"><p class="kicker">Fuentes · {k} de 4</p><h1>Referencias</h1></header>
  <ul class="refs">
{filas}
  </ul>
</section>''')
    a = secs[0][0]
    previo = s.rfind('<!--', 0, a)
    if previo != -1 and '\n' not in s[previo:a].strip():
        a = previo
    b = seccion(s, 'Referencias (3 de 3)')[1]
    s = s[:a] + '\n\n'.join(bloques) + s[b:]
    guardar(s)
    print('referencias en 4 láminas:', [len(x) for x in partes])


if __name__ == '__main__':
    main()
