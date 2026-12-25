# Copia SpaceshipX 2 (../../spaceshipx-2) al portal: juegos/spaceshipx2/ y su texto en la lista de juegos (gdata) de index.html.
# Uso, desde crazy-arcade:  python herramientas/copiar_spaceshipx2.py
import json, os, shutil

SRC = os.path.join('..', 'spaceshipx-2')
DST = os.path.join('juegos', 'spaceshipx2')
VISITAS = '<script src="https://pedro-gpt.github.io/crazy-arcade/visitas.js" data-juego="spaceshipx2" defer></script>\n'

# 1. Los .js tal cual
os.makedirs(os.path.join(DST, 'js'), exist_ok=True)
for f in os.listdir(os.path.join(SRC, 'js')):
    shutil.copyfile(os.path.join(SRC, 'js', f), os.path.join(DST, 'js', f))

# 2. index.html con el contador de visitas antes de </head>
html = open(os.path.join(SRC, 'index.html'), encoding='utf-8').read().replace('\r\n', '\n')
assert html.count('</head>') == 1
html = html.replace('</head>', VISITAS + '</head>', 1)
open(os.path.join(DST, 'index.html'), 'w', encoding='utf-8', newline='\n').write(html)

# 3. Lista de juegos del portal: las rutas js/ pasan a juegos/spaceshipx2/js/
s = open('index.html', encoding='utf-8', newline='').read()
i = s.index('id="gdata">') + len('id="gdata">')
d, fin = json.JSONDecoder().raw_decode(s, i)
h = html.replace('src="js/', 'src="juegos/spaceshipx2/js/')
assert 'src="js/' not in h
d['spaceshipx2'] = {'n': 'SpaceshipX 2', 'u': 'juegos/spaceshipx2/index.html', 'h': h}
ESC = '\\' + 'u003c'          # así no se convierte en "<" al escribir el script
txt = json.dumps(d, ensure_ascii=False).replace('<', ESC)
assert '<' not in txt and json.loads(txt) == d
s = s[:i] + txt + s[fin:]
assert s.index('</script', i) == i + len(txt)   # la lista termina justo donde debe
open('index.html', 'w', encoding='utf-8', newline='').write(s)
print('ok')
