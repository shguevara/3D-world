# The Hollow Atlas

Un mundo navegable en Three.js. Tomá el timón de un transatlántico en miniatura, buscá puertos con molinos de marea y atravesá el papel para descubrir un segundo mar en el interior del globo.

## Cómo abrirlo

Desde la raíz del repositorio, con Node.js 24 y npm instalados, ejecutá

```sh
cd projects/the-hollow-atlas
npm ci
npm run dev
```

Abrí [localhost:3000](http://localhost:3000/) en un navegador con WebGL 2 y elegí **Take the helm**.

## Controles

| Acción | Control |
| --- | --- |
| Acelerar o dar marcha atrás | W / S o ↑ / ↓ |
| Virar | A / D o ← / → |
| Fondear o retomar la marcha | Espacio |
| Cambiar de cámara | C |
| Mirar alrededor | Arrastrar |
| Acercar o alejar | Rueda del ratón o gesto de pinza |
| Ocultar los instrumentos | H |
| Abrir la guía | G |

En pantallas táctiles, usá las flechas y el ancla. El altavoz activa el sonido.

## Distribución y pruebas

- `npm run build` prepara la versión web en `dist/` para servir desde la raíz del sitio.
- `npm run portable` genera `The Hollow Atlas.html` con los recursos integrados para jugar sin conexión.
- `npm test` ejecuta una travesía con Playwright. Dejá `npm run dev` activo en otra terminal. La prueba usa Chromium en `/usr/bin/chromium` y guarda capturas en `/tmp`.
- `node offline.mjs` comprueba la versión portátil después de generarla.

## Archivos principales

- `main.js` controla la navegación, las cámaras, el audio y la estela.
- `atlas.js` dibuja las superficies, las letras en relieve y los pasos entre mapas.
- `miniatures.js` construye los barcos, el timón, los puertos y los molinos.
- `index.html` y `style.css` definen la interfaz.
- `world.json`, `letters.json` y `public/` contienen los datos y recursos necesarios para jugar.

Los mapas ya están incluidos. Si querés regenerarlos en Linux, instalá NumPy, SciPy, Pillow, fontTools y las fuentes URW Base 35. Después de `npm ci`, ejecutá `python3 atlas.py` y luego `python3 type.py`. Estos scripts sobrescriben los mapas y los datos de las letras.
