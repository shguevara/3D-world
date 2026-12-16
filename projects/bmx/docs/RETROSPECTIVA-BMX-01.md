# Arroyo Open · Retrospectiva de BMX-01

[Versión evaluada · df678e5](https://github.com/shguevara/3D-world/tree/df678e5db0d4723bbfcae39e89bba89d398d1e77/projects/bmx) · [Plan original](../BMX-01-PLAN.md) · [Pruebas](VALIDATION.md) · [Grabación de la experiencia](../evidence/arroyo-open.webm)

> «Quiero acercarme, quiero ver más».

**Evaluación de Seba · 8/10.** Lo sorprendió el resultado. Destacó la física y las ganas de bajar a la pista después de ver la carrera desde arriba. Aclaró que la referencia visual que había dado especificaba la vista aérea. Para él, profundizar en el aspecto de los corredores de cerca merece una iteración propia.

**Autoevaluación previa a esa devolución · 7,5/10.** Al revisar el resultado le di mucho peso a la diferencia entre la vista general y los primeros planos. El brief pedía poder explorar ambas escalas, pero solo una tenía una referencia visual igual de precisa. La devolución cambia el orden de las prioridades. Primero hay que conservar lo que despertó esa curiosidad. Después, averiguar qué espera encontrar alguien que se acerca.

![Vista inicial de la carrera, con el arroyo en primer plano, los boxes en el centro y las tribunas al fondo](../evidence/opening.jpg)

## Qué salió bien

### La maqueta se sostiene desde otros ángulos

Las tribunas del fondo, las cinco carpas, la hilera de vehículos blancos y el arroyo dan puntos de orientación al recorrer el circuito. Se puede girar la cámara [hasta el lado opuesto](../evidence/reverse.jpg), bajar a la pista y seguir reconociendo esos lugares. El terreno, las bicicletas y los edificios son geometría generada para la experiencia en Three.js.

### La física da motivos para mirar una segunda vuelta

En el arroyo se puede elegir una línea baja o tomar la rampa. En pruebas de a dos, a 8 m/s la línea baja fue más rápida. A 10 y 12 m/s ganó la alta. La ventaja cambió con la velocidad de entrada, incluso al intercambiar el lado de partida. Eso hace que valga la pena seguir a dos ciclistas hasta la salida del salto.

Cada corredor conserva su identidad y tiene características propias. Distintas semillas dieron ganadores distintos en las carreras con varios participantes. La cámara libre, el seguimiento, la pausa y la cámara lenta permiten inspeccionar lo que sucedió. La carrera puede continuar sola durante varias mangas.

### Las pruebas cambiaron el resultado

| Prueba | Resultado registrado |
| --- | --- |
| 5 poblaciones de 1 a 100 corredores, 3 semillas por población | 15 mangas, 603 llegadas de 603 participaciones y cero cierres de emergencia |
| Caídas en esas 15 mangas | 176 caídas y 176 reincorporaciones |
| 60 ciclistas durante 5 minutos | 41,04 FPS de promedio y 33,4 ms por cuadro en el percentil 95 |
| 100 ciclistas durante 1 minuto | 41,97 FPS de promedio |
| Pruebas automatizadas al publicar | 9 de simulación y circuito, más 1 del servidor de la Pi |

Las mediciones gráficas se hicieron en una PC con Intel UHD 620, a 1280 × 720, en calidad equilibrada y a velocidad normal. La Pi entrega la página. La PC que la abre hace el trabajo gráfico. Los [datos completos](VALIDATION.md) permiten distinguir pruebas de renderizado, simulaciones y grabación.

En una carrera de 100 ciclistas, el último llegó casi 48 segundos después del ganador. El cierre original esperaba 45 segundos y lo dejaba afuera. La prueba reveló el error y ahora la carrera espera a los rezagados, con un límite de seguridad independiente.

También hubo un defecto que las estadísticas no podían mostrar. Después de una caída, el número 28 volvía a levantarse con las manos en el aire. Al calcular el agarre desde la posición real del manubrio y apoyar los pies sobre el terreno, la acción se volvió más convincente.

| Antes de ajustar el agarre | Después del ajuste |
| --- | --- |
| ![El número 28 intenta agarrar el manubrio a distancia](../evidence/before-remount.jpg) | ![El mismo corredor vuelve a tomar el manubrio](../evidence/remount.jpg) |

## Qué no salió tan bien

- **La calidad visual cambia al acercarse.** En el [pelotón](../evidence/pack.jpg), los cascos y las ruedas de algunos vecinos se ven mucho más simples que los del ciclista elegido. En [boxes](../evidence/paddock.jpg) se repiten figuras y objetos. Los carteles cuentan mejor qué hace cada equipo que las acciones de sus integrantes.
- **El terreno se ve demasiado regular.** Comparado con la imagen original, faltan diferencias entre la tierra compactada y la suelta, erosión en los bordes y más variedad en la vegetación. Los vehículos y algunas superficies conservan un acabado plástico.
- **El movimiento puede explicar mejor la física.** A veces cuesta leer la preparación del salto, la absorción del impacto y el desplazamiento del peso. Con mucho tráfico todavía puede haber intersecciones breves entre ruedas y extremidades. La cámara también puede perder a un corredor detrás de otro.
- **La cámara encuentra acción, pero a veces se va antes del desenlace.** Para entender un adelantamiento importa ver qué pasó en la curva siguiente. Una sucesión de incidentes interesantes puede dejar esa pregunta abierta.
- **La producción favoreció lo más fácil de medir.** Dediqué más esfuerzo a la arquitectura y las mediciones que a comparar alternativas de arte y animación. Faltó una prueba específica de cuánto interés mantiene una vuelta completa para alguien que mira por primera vez.
- **La entrega tuvo fricción.** La elección de un puerto libre requirió una intervención evitable. El procedimiento quedó documentado para verificar el acceso desde la PC y entregar siempre la URL comprobada, el commit activo y la versión a la que se puede volver.

## Qué aportaron las referencias y las instrucciones

**La imagen fue el aporte más valioso para la composición.** Permitió estimar una elevación de cámara de 46°, un giro de unos 8° y una base con una relación de lados cercana a 1,6. También mostró dónde dejar espacio libre para que se leyera la carrera. Adaptar motos a bicicletas implicó que los corredores ocuparan menos píxeles a esa distancia.

**El [video de Loktar](https://x.com/loktar00/status/2132715665010090450/video/1) aportó el ritmo.** Durante la producción se revisaron fragmentos de la reproducción. En los primeros 7 segundos se leía el circuito completo. Hacia los 17–18 segundos la curva derecha llenaba el plano y cerca del segundo 23 volvía a verse la maqueta. Esa secuencia orientó la alternancia entre panorámica y disputa cercana en el modo Cine. Las observaciones quedaron registradas en el [plan de producción](../BMX-01-PLAN.md). Esos fragmentos no permiten deducir la física ni la velocidad exacta del original.

**La exigencia de mirar, corregir y volver a mirar** permitió detectar el problema con el manubrio y recuperar la silueta de los saltos en el cruce. Comparar [el encuadre inicial](../evidence/before-crossing.jpg) y [el revisado](../evidence/crossing.jpg) muestra la diferencia. La definición de terminado, las pruebas con varias poblaciones y la libertad para iterar hicieron posible ir más allá de una primera escena funcional.

## Qué mejoraríamos primero

1. **Evaluar una disputa en el arroyo.** Seguir a dos corredores desde arriba, acercarse, ver el salto y reconocer al que sale adelante. Antes de producir más modelos, comparar el primer fotograma con la misma escena en pausa una vez estabilizada la cámara. Las capturas de desarrollo se guardan al inicio y podrían exagerar las diferencias de detalle.
2. **Hacer reconocible al ciclista en movimiento.** Trabajar primero la postura, la ropa, la silueta del casco y el contacto con los pedales. Mantener un detalle coherente en los rivales cercanos. Evaluar el resultado en movimiento a velocidad normal y lenta.
3. **Darle tiempo a la historia.** Seguir una rivalidad hasta su desenlace y comprobar si quien mira puede explicar dónde cambió la ventaja. Repetir las pruebas de carrera y rendimiento en condiciones comparables y ampliar la cobertura de equipos y navegadores.
4. **Explorar la posibilidad de correr entre los bots.** Seba propuso que, eventualmente, una persona pueda ocupar un lugar en la carrera y competir con otras. La primera incógnita es si elegir la trayectoria y preparar un salto resulta divertido al controlar una bici. El multijugador queda como una hipótesis para una etapa posterior.

## Autoevaluación original por área

Estas notas son juicios de la primera revisión. La devolución de Seba fue una calificación global y se conserva por separado.

| Área | Nota sobre 10 | Área | Nota sobre 10 |
| --- | ---: | --- | ---: |
| Arquitectura técnica | 9 | Composición visual | 8 |
| Simulación autónoma | 8,5 | Fidelidad a la referencia | 7 |
| Rendimiento | 8,5 | Sensación de mundo vivo | 7 |
| Interactividad | 8,5 | Física y animación visual | 6,5 |
| Pruebas y documentación | 9 | Materiales y texturas | 6 |
| Eficiencia de la entrega | 6,5 | Calidad artística en primeros planos | 5,5 |

El 6,5 de física y animación agrupaba dos cosas que conviene evaluar por separado. Seba destacó cómo se comportaban las bicicletas. Las principales reservas de la revisión estaban en cómo se veía el cuerpo del ciclista al reaccionar. La siguiente prueba debería conservar una misma trayectoria y cambiar solo la animación para saber cuánto mejora su lectura.

[Volver al proyecto](../README.md) · [Bitácora de producción](LOG.md) · [Galería de comparaciones para abrir localmente](Review.html)
