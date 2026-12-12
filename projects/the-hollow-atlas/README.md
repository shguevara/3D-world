# The Hollow Atlas

Un mundo navegable en Three.js. Tomá el timón de un transatlántico en miniatura, buscá puertos con molinos de marea y atravesá el papel para descubrir un segundo mar en el interior del globo.

## 2.2 · The Captain’s Cabin

Subí al puente con **1** o acercate al máximo. Si querés navegar guiándote por los instrumentos de a bordo, ocultá la interfaz con **H**. Los faroles, el color del esmalte, el monograma y los radios del timón cambian según el barco. Probá el puente abierto del Petrel al amanecer y el del Ondine en el mar interior.

- Agarrá el borde del timón con el mouse o el dedo y giralo. Al soltarlo, la rueda vuelve al centro y el barco sigue con el nuevo rumbo.
- Arrastrá hacia arriba o abajo la palanca de babor o el indicador de nudos de estribor. La velocidad se mantiene al soltar. La escala roja indica marcha atrás.
- Leé el rumbo en la marca roja sobre la rosa de la brújula. El reloj de la derecha sigue la hora de cada mar. Tocá su esfera para ajustar la luz.
- Arrastrá sobre el horizonte para mirar alrededor. En pantallas angostas los instrumentos principales se acercan al centro. Para ver el reloj, mirá a estribor o pulsá **T**.

## 2.1 · The Shipwright

Pulsá **V** o tocá el nombre de tu barco para verlo de cerca mientras navegás. Arrastrá para recorrerlo con la cámara y usá la rueda o el gesto de pinza para acercarte. **H** oculta la interfaz. Volvé con **V** o pasá directo al timón con **1**.

Cada barco tiene un casco propio. La eslora, la manga y la masa influyen en la maniobra, el balanceo y los choques. Buscá las juntas de las cubiertas de teca, los remaches del casco, los botes salvavidas y los ojos de buey con aros de bronce.

| Barco | Detalle distintivo |
| --- | --- |
| Aster | Dos chimeneas rojas y casco azul tinta |
| Petrel | Proa alta, casco corto y vela recogida |
| Vesper | Tres pisos de galerías y el casco más largo |
| Linnet | Ruedas de paletas que giran con la marcha |
| Boreal | Grúa y cargamento de madera |
| Saffron | Toldo de rayas sobre la cubierta de popa |
| Ondine | Salón de popa con cúpula de vidrio violeta |

## 2.0.2 · El sol interior

La luz del mar interior nace en el centro del globo. Los pliegues proyectan sombras locales, independientes del rumbo y del zoom.

## 2.0.1 · The Walking Atlas

Las pasarelas de VELORIA, ORISON y ERIDAN ahora suben antes de llegar a las letras. Las curvas unen los tablones por ambos bordes y la baranda continúa entre tramos.

Fondeá cerca de un muelle y pulsá **E** o tocá **Go ashore**. Avanzá y retrocedé con **W / S**, usá **A / D** o arrastrá para mirar alrededor. Mantené **Shift** para apurar el paso. La caminata en primera persona sigue las pasarelas. **E** te devuelve a tu barco, que queda amarrado en el puerto de origen.

- Desde Bellhaven podés caminar sobre VELORIA hasta Lark Quay.
- En el mar interior, ERIDAN conecta Port Aurum con Sable Mill.
- La pasarela de Port Vesper termina en el mirador de ORISON.

**J** abre el diario de viaje. Alterná entre las dos cartas para ver tus rutas por mar en dorado y a pie en bermellón. El diario sella la primera visita a cada puerto y cada calzada. Conserva las visitas, el total de cruces y hasta 24 000 puntos de la ruta en el almacenamiento local del navegador. La distancia es una estimación en millas de la carta. Al recargar empezás en el Aster y podés volver a consultar el diario. Si el navegador bloquea el almacenamiento local, los datos duran la sesión.

## 1.4 · Vapor e inercia

El silbato de **F** simula la entrada de vapor, la resonancia de las campanas y el eco. En ambos mares se calcula el contacto entre los contornos de los cascos. El impacto transmite impulso y giro, y el agua amortigua la deriva, el cabeceo y la escora. Los pilotos automáticos recuperan la marcha de forma gradual. Durante la curva de un pliegue, la corriente guía a los barcos y suspende el contacto.

## 1.3 · The Other Voyagers

Hay siete barcos y cinco puertos. Tocá un barco en movimiento en el globo de la portada o navegá a su lado y pulsá **B**. El cartel de embarque muestra la carga y el destino. Al cambiar de barco, el capitán anterior desanda tu recorrido para volver a su ruta. Cada barco conserva la estela que dibujaste con él durante la sesión.

Pulsá **F** para activar el audio y hacer sonar el silbato. Si alguien te oye cerca, te responde. Para descubrir un paso, buscá al **Petrel**, al **Vesper** o al **Saffron**. Los tres cruzan el mismo pliegue con rumbos distintos. En los puertos podés ver las grúas en acción durante las escalas.

Hay algo más en cada mar. En aguas abiertas, poné la cámara baja y quedate un rato al ancla o navegá a menos de 3,6 nudos.

## 1.2 · The Hours of Brass

Pulsá **T** o tocá el reloj de latón para ajustar la hora del mundo en el que estás. **Hold light** mantiene la hora mientras navegás. **Resume cycle** vuelve a poner en marcha ese reloj. Cada día dura seis minutos de simulación en la mansión y tres minutos y cuarenta y dos segundos en el interior.

Probá las 05:45 para ver la niebla, las 18:00 para las sombras del atardecer y las 21:15 para ver relámpagos lejanos tras los cristales. La opción de movimiento reducido del dispositivo desactiva los relámpagos. De noche, buscá el barrido de los faros y los puntos de luz que deja pasar el papel. En el mar interior, mirá hacia arriba para ver el cambio de color del sol.

## 1.1 · The Living Ink

Pulsá **M** para activar el sonido. Al tomar el mando, pulsá **1** para subir al puente. Probá girar a babor y soltar el timón, o acercarte al molino con auriculares. El motor responde a la velocidad y la acústica cambia al cruzar los pliegues. Todo el audio se sintetiza en el navegador.

Los contornos de tinta se alejan de la costa en el exterior y viajan hacia ella en el interior. El casco abre las líneas al avanzar. Su balanceo y su cabeceo siguen el oleaje.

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
| Embarcar en un barco cercano | B |
| Hacer sonar el silbato | F |
| Ir al timón | 1 |
| Gobernar desde el puente | Girar la rueda y arrastrar la palanca o el indicador de nudos |
| Ver el barco de cerca o volver | V o tocar su nombre |
| Desembarcar o regresar al barco | E |
| Abrir o cerrar el diario | J |
| Caminar por la pasarela | W / S |
| Mirar alrededor a pie | A / D o arrastrar |
| Activar o silenciar el audio | M |
| Cambiar de cámara | C |
| Mirar alrededor | Arrastrar |
| Acercar o alejar | Rueda del ratón o gesto de pinza |
| Ocultar la interfaz | H |
| Ajustar la hora | T |
| Abrir la guía | G |

En pantallas táctiles, usá las flechas y el ancla. El altavoz activa el sonido.

## Distribución y pruebas

- `npm run build` prepara la versión web en `dist/` para servir desde la raíz del sitio.
- `npm run portable` genera `The Hollow Atlas.html` con los recursos integrados para jugar sin conexión.
- `npm test` ejecuta una travesía con Playwright. Dejá `npm run dev` activo en otra terminal. La prueba usa Chromium en `/usr/bin/chromium` y guarda capturas en `/tmp`.
- `npm run test:shadows` mide las sombras sobre la rosa interior con distintas posiciones, alturas de cámara y horas, con y sin un obstáculo local.
- `npm run test:hours` prueba los dos relojes, el control de pausa y las vistas del puerto y del cielo en distintas horas con el mismo servidor.
- `npm run test:contact` verifica golpes frontales, laterales, recuperación y niveles de audio.
- `npm run test:shipyard` comprueba el encuadre de los siete barcos, la rotación de las paletas y el cambio de cámara. Guarda capturas de las cubiertas, el timón y la vista móvil.
- `npm run test:cabin` comprueba la brújula, la velocidad, el reloj y la interacción con los mandos. Guarda vistas del puente de cada barco, del mar interior y de la pantalla vertical.
- `npm run test:voyages` comprueba las siete rutas, los cambios de barco, el aviso de respuesta al silbato y los encuentros.
- `npm run test:shore` comprueba la separación entre las letras y la pasarela, recorre los cinco accesos de ida y vuelta y verifica el diario después de recargar.
- `node offline.mjs` comprueba la versión portátil después de generarla.

## Archivos principales

- `footways.js` genera las pasarelas y controla la caminata.
- `logbook.js` registra visitas, trazos y cruces en las dos cartas.
- `contact.js` calcula contacto, impulso y deriva en el plano tangente a la superficie del agua.
- `main.js` controla la navegación, las cámaras y la estela.
- `voyages.js` contiene la flota, las rutas y la navegación autónoma.
- `bestiary.js` anima las criaturas de tinta.
- `sea.js` define el oleaje, el movimiento del casco y los trazos animados. El canal verde de los mapas de altura guarda la distancia a la costa.
- `hours.js` controla los ciclos de luz, los haces de los faros, las sombras y los bancos de niebla.
- `sound.js` sintetiza y mezcla el ambiente, los mecanismos y las resonancias con Web Audio.
- `atlas.js` dibuja las superficies, las letras en relieve y los pasos entre mapas.
- `hulls.js` define las formas y propiedades físicas de los cascos.
- `shipyard.js` construye los barcos y `finishes.js` genera sus materiales y texturas.
- `wheelhouse.js` construye los puentes y mueve sus instrumentos. `cabinet.js` dibuja las esferas, los monogramas y los acabados de madera y latón.
- `miniatures.js` construye los puertos, las grúas y los molinos.
- `index.html` y `style.css` definen la interfaz.
- `world.json`, `letters.json` y `public/` contienen los datos y recursos necesarios para jugar.

Los mapas ya están incluidos. Si querés regenerarlos en Linux, instalá NumPy, SciPy, Pillow, fontTools y las fuentes URW Base 35. Después de `npm ci`, ejecutá `python3 atlas.py` y luego `python3 type.py`. Estos scripts sobrescriben los mapas y los datos de las letras.
