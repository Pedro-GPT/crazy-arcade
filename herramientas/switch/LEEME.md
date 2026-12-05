# Versiones para Nintendo Switch

El navegador de la Switch es un WebKit de 2018 (como Safari 12): sin pointer events, sin `?.`/`??`, sin módulos con importmap, sin teclado y, en la base, sin pantalla táctil.

- Se juegan con Joy-Con (Gamepad API, `mando.js`; mapas en `faf_mando.js` y `mdc_mando.js`). Nada táctil. En los menús, un marco naranja se mueve con la cruceta o el stick y A pulsa. `switch/mando.html` muestra qué botones y teclas llegan.
- `switch/fast.html` sale de `perico software/index.html` (Fast and Fuñius): calidad de móvil sin los controles táctiles, `window.__faf` para que el mando escriba dirección/gas/freno analógicos, CSS sin `inset`, código pasado a Safari 12.
- `switch/mardecoca.html` sale de `perico software/mar-de-coca/` (todo el código y three 0.160 en un archivo). Lee misiones y modelos de `juegos/mardecoca/` con `<base>`, así que esa copia tiene que ser de la misma versión. Calidad baja, sin antialias, lo oculto no se recalcula.

Rehacerlas cuando cambien los juegos (desde esta carpeta):

    npm install
    node build_faf.js "../../../perico software/index.html" ../../switch/fast.html
    node build_mdc.js "../../../perico software/mar-de-coca" ../../switch/mardecoca.html

Si el juego cambia de versión de three, `build_mdc.js` avisa: instalar la misma versión aquí.
