# BMX · Cantera del Cóndor

[Ver la pasada completa en video](../evidence/cornisa.webm) · [Controles](../README.md) · [Mediciones originales](VALIDATION.md)

## El primer salto

Abrí **Maps** para cambiar de circuito. En la edición autónoma también podés agregar `?map=cantera` al nombre del archivo. La cámara arranca arriba de la maqueta, baja hasta la rampa y sigue al corredor hasta que vuelven a unirse los caminos. La vista **8** recupera ese seguimiento. La barra espaciadora congela la escena y la rueda del mouse permite acercarse.

[![Los dorsales 10 y 8 hacen piruetas distintas en La Cornisa](../evidence/cantera-duo.jpg)](../evidence/cantera-duo.jpg)

En el video, los caminos se separan a los 4,5 segundos. Las dos figuras se ven juntas a los 6,5 segundos. A los 8 se puede comparar la salida de los dos caminos.

La semilla 431 con diez ciclistas deja ver dos gestos distintos en el mismo plano. El 8 pliega la bici de costado mientras conserva los apoyos. El 10 estira una pierna y recupera el pedal antes de tocar tierra. La simulación decide el gesto en el despegue. Cuenta el tiempo de vuelo disponible y considera el espacio lateral, la habilidad y el riesgo de cada corredor.

| Dorsal | Elección | Velocidad al pie | Velocidad de despegue | Vuelo | Puesto en la curva |
| --- | --- | --- | --- | --- | --- |
| 8 | Tabletop | 14,33 m/s | 11,68 m/s | 1,57 s | 1.º |
| 7 | Línea baja | 12,46 m/s | — | — | 2.º |
| 10 | One-footer | 13,77 m/s | 11,81 m/s | 1,63 s | 3.º |
| 2 | Salto derecho | 14,29 m/s | 11,63 m/s | 1,60 s | 9.º |

El 4 entró séptimo por arriba y llegó sexto a la curva. Desplazó al 6 que había elegido la ruta baja. Los [registros de la primera pasada](../evidence/cantera-simulation.json) permiten reconstruir las decisiones de los diez. Los tiempos de reproducción incluyen los 2,5 segundos de cuenta regresiva.

## Cómo repetir las tomas

| Toma | Parámetros |
| --- | --- |
| [Vista aérea](../evidence/cantera-aerial.jpg) | `?map=cantera&n=60&view=Overview&start=49&still` |
| [Subida de La Cornisa](../evidence/cantera-ramp.jpg) | `?map=cantera&n=60&view=Cornisa&start=15.85&still` |
| [Vuelo de los dorsales 8 y 10](../evidence/cantera-duo.jpg) | `?map=cantera&n=10&seed=431&view=Cornisa&start=17.05&still` |
| [Salto derecho](../evidence/cantera-straight.jpg) | `?map=cantera&n=10&view=Follow&r=1&start=24.5&still` |
| [Pelotón de Arroyo](../evidence/open-pack.jpg) | `?view=Follow&r=39&start=2.6&still` |
| [El 40 en el aire](../evidence/open-air.jpg) | `?view=Inspect&r=39&start=17.475&still` |

## El 40 y el pelotón

Estas capturas muestran la misma largada en el segundo 2,6 con 60 corredores. La captura original tiene 1600 × 900 píxeles y la nueva 1280 × 720. En el primer cuadro se pueden comparar el casco del 48 y las ruedas del 16. Las diferencias de detalle de la captura original se acentuaban al abrir la cámara por primera vez.

| [Primer cuadro original](../evidence/pack.jpg) | [Primer cuadro actual](../evidence/open-pack.jpg) |
| --- | --- |
| ![Dorsal 40 en la primera versión](../evidence/pack.jpg) | ![Pelotón con cascos, números, radios y pedales](../evidence/open-pack.jpg) |

## Revisión de código

- **Encuadre y detalle.** Cada cuadro prepara los puntos de apoyo, mueve la cámara y recién entonces determina qué bicicletas necesitan el modelo cercano. El primer cuadro en pausa ya usa el detalle de los rivales visibles. Dos umbrales de tamaño reducen los cambios de modelo cuando la cámara apenas se mueve.
- **Identidad.** Las bandas del casco, la camiseta y la ficha del corredor se asignan por dorsal. El 28 y el 40 siguen vestidos de turquesa y se distinguen por el dibujo.
- **Cuerpo y bici.** El cuadro se inclina por separado del torso. Las articulaciones siguen la posición de los puños y los pedales. Hay una prueba de las matrices de las manos y las zapatillas para las dos figuras. Las sombras de contacto desaparecen en el aire.
- **Pista.** La terraza oeste baja de 10 a 4 m. La rampa sube hasta 8 m sobre una base a 2 m. Las velocidades de vuelo salen de proyectar la velocidad de la bici al despegar. La recepción tiene en cuenta el primer apoyo y el impacto perpendicular a la pendiente. Las bicis conservan su lado de la división hasta llegar a la altura común.
- **Cámara.** La cámara de saltos comparte el plano cuando dos ciclistas vuelan juntos. Se probó la silueta de las dos bicis durante la parte central de la primera pirueta a 1280 × 720 y a 390 × 844. La cámara de Cine mantiene el duelo durante la recepción y detiene el temporizador al pausar.

## Resultados de simulación

Se corrieron 15 mangas por mapa, combinando 1, 10, 30, 60 y 100 ciclistas con las semillas 431, 912 y 4107. Cada manga terminó con llegadas únicas, sin agotar el límite de tiempo, y empezó la siguiente.

| Mapa | Llegadas | Caídas | Reincorporaciones |
| --- | --- | --- | --- |
| [Arroyo Open](../evidence/simulation.json) | 603 | 176 | 176 |
| [Cantera del Cóndor](../evidence/cantera-simulation.json) | 603 | 142 | 142 |

En Arroyo se reprodujeron los informes históricos de simulación, los recorridos del arroyo y la traza de cuatro mangas individuales. Para la semilla 431 también se compararon los campos de los corredores de la versión anterior en cada paso de la primera manga, con las cinco poblaciones. Coincidieron 1.521.730 estados y 12.173 eventos.

En Cantera hubo 1.017 pasos por arriba y 792 por abajo. Se contaron 257 tabletops y 293 one-footers. Los corredores terminaron las piruetas con un mínimo de 16 pasos de simulación antes de aterrizar. En la [prueba de rutas](../tests/cantera.test.mjs), la línea baja llegó antes a la curva a 8 m/s y la alta a 14 m/s. El resultado se mantuvo al intercambiar los dorsales.

Para repetir las pruebas usá `npm test`, `npm run simulate` y `node tests/quarry-sweep.mjs`. Los dos últimos comandos vuelven a generar los registros de carrera en `evidence/`.

## Medición en el navegador

Chromium 159, Intel UHD 620, 1280 × 720, calidad equilibrada y semilla 431. Cada prueba arrancó en el segundo 49 con tres segundos de calentamiento. La cámara pasó 20 segundos en cada una de las vistas general, curva este y pista. Con 60 ciclistas siguieron cuatro minutos en Cine. Cada enlace contiene los tiempos por cuadro. Los tiempos de cuadro y de paso de simulación se expresan en milisegundos.

| Circuito | Riders | Tiempo | FPS | p95 | p99 | Paso | Ritmo |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Arroyo](../evidence/open-soak-60.json) | 60 | 300 s | 43,395 | 35,7 | 36,1 | 0,299 | 1× |
| [Arroyo](../evidence/open-run-100.json) | 100 | 60 s | 40,566 | 33,4 | 49,8 | 0,449 | 1× |
| [Cantera](../evidence/cantera-soak-60.json) | 60 | 300 s | 38,201 | 33,4 | 50 | 0,266 | 1× |
| [Cantera](../evidence/cantera-run-100.json) | 100 | 60 s | 40,628 | 33,4 | 33,5 | 0,459 | 1× |

La [primera medición con 100 en Arroyo](../evidence/open-100-first.json) registró pausas de hasta 1,016 s, 20,38 FPS y un ritmo de 0,875×. La repetición aislada que figura en la tabla mantuvo 1×. La causa de las pausas quedó sin identificar. En la [primera pasada de 100 en Cantera](../evidence/cantera-100-first.json) cambió el tamaño del navegador y el informe terminó en 319 × 503 con un ritmo de 0,841×. En [otra pasada con el área fijada en 1280 × 720](../evidence/cantera-100-interrupted.json) el navegador entregó aproximadamente un cuadro por segundo durante los primeros 45 segundos. El motor limita a 250 ms el avance por cuadro para evitar que un parate del navegador adelante de golpe toda la carrera. En esas condiciones el tiempo simulado queda por detrás del reloj. Los datos por sí solos no permiten atribuir la causa a una pestaña en segundo plano. Una prueba aislada a 984 × 554 mantuvo 1× a 57,57 FPS. Para poder comparar ambos circuitos en una ventana redimensionable, el modo de medición de desarrollo ahora fija el búfer en 1280 × 720. La tabla muestra la repetición de 100 en Cantera con ese ajuste.

Los informes registran el tamaño del lienzo al cierre de cada muestra. La prueba larga de Cantera empezó a 1536 × 703 y terminó a 1280 × 720. Tomá esa medición como referencia de uso. Los archivos de [12 segundos](../evidence/cantera-revised-overview.json) y [un minuto](../evidence/cantera-run-60.json) corresponden a otra pasada de 60 ciclistas a 1536 × 703. Los tiempos de cuadro de la prueba larga están completos en su propio archivo.

Con el servidor de desarrollo activo, `?suite=release` reproduce las dos poblaciones. Agregá `&map=cantera` para repetir en el otro mapa o usá `?suite=stress` para medir solo 100 corredores. La grabación de video se hizo aparte. Los tiempos de cuadro corresponden al equipo que dibuja la escena. La Pi sirve un documento autónomo y cada navegador ejecuta la simulación.

Se verificó el encuadre vertical en el navegador de escritorio. Queda pendiente evaluar el rendimiento en un teléfono físico y qué tan fáciles son de reconocer las piruetas para personas que ven el circuito por primera vez.
