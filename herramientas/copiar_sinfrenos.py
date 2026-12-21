# Copia Sin Frenos (../../sin-frenos) al portal: juegos/sinfrenos/ y su texto en la lista de juegos (gdata) de index.html.
# Uso, desde crazy-arcade:  python herramientas/copiar_sinfrenos.py
import json, os, shutil

SRC = os.path.join('..', 'sin-frenos')
DST = os.path.join('juegos', 'sinfrenos')
VISITAS = '<script src="https://pedro-gpt.github.io/crazy-arcade/visitas.js" data-juego="sinfrenos" defer></script>\n'

# 1. Los .js tal cual
os.makedirs(os.path.join(DST, 'js'), exist_ok=True)
for f in os.listdir(os.path.join(SRC, 'js')):
    shutil.copyfile(os.path.join(SRC, 'js', f), os.path.join(DST, 'js', f))

# 2. index.html con el contador de visitas antes de </head>
html = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read().replace('\r\n', '\n')
assert html.count('</head>') == 1
html = html.replace('</head>', VISITAS + '</head>', 1)
open(os.path.join(DST, 'index.html'), 'w', encoding='utf-8', newline='\n').write(html)

# 3. Lista de juegos del portal: las rutas js/ pasan a juegos/sinfrenos/js/
s = open('index.html', encoding='utf-8', newline='').read()
i = s.index('id="gdata">') + len('id="gdata">')
d, fin = json.JSONDecoder().raw_decode(s, i)
h = html.replace('src="js/', 'src="juegos/sinfrenos/js/')
assert 'src="js/' not in h
d['sinfrenos']['h'] = h
ESC = '\\' + 'u003c'          # así no se convierte en "<" al escribir el script
txt = json.dumps(d, ensure_ascii=False).replace('<', ESC)
assert '<' not in txt and json.loads(txt) == d
s = s[:i] + txt + s[fin:]
assert s.index('</script', i) == i + len(txt)   # la lista termina justo donde debe
open('index.html', 'w', encoding='utf-8', newline='').write(s)
print('ok')
