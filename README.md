# SMX Fighters

Juego de lucha 2D con seis personajes, combate contra la CPU y dos jugadores locales.

Consulta el [historial de actualizaciones](CHANGELOG.md) para ver las novedades y los cambios de cada fecha.

## Construir y jugar

Desde esta carpeta ejecuta `python3 construir.py`. Abre `dist/smx-fighters.html` en el navegador. El archivo incluye todo lo necesario para jugar sin conexión. El constructor usa únicamente la biblioteca estándar de Python.

## Jugar con dos equipos en la misma red

Consulta [README.txt](README.txt) para los pasos en Windows y Linux.

1. En el equipo anfitrión, ejecuta `python3 servidor_lan.py` desde la carpeta del proyecto.
2. En ambos equipos, abre en el navegador la dirección de red que imprime el servidor (por ejemplo `http://192.168.1.20:8765/`).
3. El anfitrión pulsa **Jugar por LAN**, luego **Crear sala**, y comparte el código de seis caracteres. El otro jugador usa **Unirse** con ese código.
4. Cada jugador elige su luchador. El anfitrión pulsa **Combatir** cuando el invitado esté listo. Ambos usan los controles de J1 en su propio teclado.

El anfitrión mantiene el juego abierto y simula la partida. El invitado recibe el estado y envía sus controles. Esta modalidad está pensada para una red local de confianza. Si la página no abre desde el otro equipo, revisa que ambos estén en la misma red y que el equipo anfitrión permita conexiones al puerto TCP 8765. Puedes cambiarlo con `--puerto`. El HTML generado con `construir.py` sigue teniendo el modo de dos jugadores en un solo teclado.

## Añadir un personaje

1. Duplica una carpeta de `personajes/` y dale un nombre propio, por ejemplo `personajes/nueva-luchadora/`.
2. Edita `character.json`. Cambia `name`, `role`, `special`, `color`, `speed` y `power`. Si omites `order`, se añade al final.
3. Sustituye `portrait.webp` y, si usas una versión en pixel art para el menú, añade `portrait-pixel.webp`. Sustituye también los PNG transparentes de `sprites/`. Conserva los nombres de las acciones. Por ejemplo, `light-1.png` es el primer golpe normal y `walk-1.png` a `walk-6.png` son las poses base del ciclo de marcha. Cada PNG contiene una pose orientada hacia la derecha.
4. Vuelve a ejecutar `python3 construir.py`. El constructor detecta la nueva carpeta y el luchador aparece en la selección, en el modo local y en el grupo de rivales de la CPU.

La marcha admite tres poses intermedias opcionales, `walk-contact.png`,
`walk-midstep.png` y `walk-pushoff.png`. El ciclo funciona al avanzar y al retroceder. Calvenstein usa siete poses.

Los sprites opcionales `dash-exit.png`, `land.png` y
`attack-followthrough.png` añaden poses de transición. El Stand puede usar
`stand-attack-followthrough.png` para la salida de sus golpes.

Cada luchador tiene sus propios ajustes de animación y combate. Puedes usar los del personaje duplicado como punto de partida.

| Campo | Función |
| --- | --- |
| `kind` | Comportamiento del especial. Opciones disponibles: `orb`, `bolt`, `seal`, `quake` y `dash`. |
| `attackReach` | Opcional. Añade alcance a los golpes ligeros, fuertes, aéreos o al lanzador con `light`, `heavy`, `air` y `launcher`. |
| `launcher` | Opcional. Define el inicio en fotogramas, alcance y daño del lanzador con `start`, `range` y `damage`. Los sprites `launcher.png` y `launcher-windup.png` personalizan el impacto y la preparación. |
| `air-second.png` | Sprite opcional para el segundo golpe de la cadena aérea. La elección de Golpe o Fuerte mantiene sus tiempos y daño. |
| `specialMove` | Opcional. Ajusta `start`, `end` y `damage` del especial. Para proyectiles añade `speed` y `radius`. Para los otros tipos, añade `range`. Los tiempos se expresan en fotogramas de simulación. |
| `motion` | Ritmo de marcha, movimiento del cuerpo, entrada, caída, anticipación de los cuatro golpes y estilo visual. |
| `guard` | Inclinación y retroceso visual de la guardia. |
| `heavyImpactHeights` | Alturas de los efectos de contacto de los cuatro golpes fuertes. |
| `frames` | Ajustes por pose. `anchor` indica el punto horizontal de referencia, de 0 a 1. `scale` aplica una escala uniforme y vale 1 por defecto. La marcha toma como referencia la altura en reposo. |
| `lightArcs` | Opcional. Cuatro arcos de ataque normal. Cada arco usa centro X/Y, radios X/Y, giro y ángulos inicial y final en radianes. |
| `idle` | Opcional. Usa `idle-alternate` si has añadido también `sprites/idle-alternate.png` y quieres emplearlo en reposo. |

Puedes personalizar la preparación del ataque normal con los dos PNG opcionales `light-windup.png` y `light-approach.png`. Ambos deben estar presentes para usar la variante.

## Archivos del proyecto

- `personajes/<personaje>/` contiene la configuración, el retrato y los sprites de cada luchador.
- `src/menu.js` controla la selección y la interfaz de inicio.
- `src/combate.js` reúne entradas, reglas, colisiones y tiempos de combate.
- `src/lan.js` conecta el navegador con las salas gestionadas por `servidor_lan.py`.
- `src/render.js` contiene las poses, la arena y los efectos del juego.
- `src/juego.html` y `src/estilos.css` definen la interfaz.
- `src/poses.json` vincula los nombres de archivo con las poses que usa el motor.

Para un especial con reglas totalmente nuevas, añade su comportamiento en el motor y sus efectos en el renderizador. Los cinco tipos descritos se pueden reutilizar desde cualquier carpeta de personaje.

### Joestar Calvenstein

Joestar y su Stand comparten los controles. Joestar se mueve y se defiende,
mientras el Stand flota pegado a su hombro y ejecuta todos los golpes,
el lanzador, el combo aéreo y el contraataque. Los rivales tienen que alcanzar
a Joestar para hacerle daño. Ráfaga Esmeralda tiene 3,75 segundos de recarga.
Las hojas de sprites aportan 16 poses para Joestar y 18 para el Stand.
`standAnchors` mantiene al Stand junto a Joestar. Al bloquear, el Stand se
coloca delante de él.

Puedes enlazar **Fuerte → Lanzador** si el golpe fuerte conecta.
Después del lanzador hay un segundo para iniciar la cadena aérea. Los
golpes conectados desplazan a ambos luchadores hacia el lado del impacto.

## Definitivas

Pulsa **R** (J1) o **I** (J2 con teclado compartido) cuando la barra de
energía esté llena. En LAN ambos equipos usan **R**. La definitiva consume
100 de energía y dura hasta el final de la partida, entre asaltos incluidos.
Los luchadores comienzan cada asalto con 220 puntos de vida. Por defecto
los asaltos terminan por KO y el marcador muestra ∞. En **Ajustes → Límite
de tiempo** puedes elegir 60, 90 o 120 segundos por asalto para la siguiente
partida. Al agotarse el tiempo, vence quien tenga más vida. En LAN se usa
la configuración del anfitrión.

Debajo de la vida aparecen los círculos de recarga del especial, el dash
y el superataque. El especial está disponible desde el inicio y tarda entre
2,5 y 4,5 segundos en recargarse según el luchador. El superataque empieza a
recargarse al activar la definitiva y se vuelve a recargar cada vez que se
usa. Su recarga base es de 12 segundos. Cuando su círculo esté listo, pulsa
el mismo botón de la definitiva para usarlo.

- Alquimista del DNS — **Zona de Propagación**. Activa tres nodos en secuencia.
- Cisco Man — **Rueda de los ODS**. Recorre los 17 sectores, uno cada cinco segundos
  de combate. Sus efectos persistentes se acumulan hasta el final de la
  partida. Las bonificaciones instantáneas solo se conceden al desbloquear
  el sector por primera vez. La mitad inferior de la rueda queda visible en el
  borde superior de la arena. Los iconos en español se incluyen sin conexión.
  [Fuente de los iconos ODS](https://open-sdg.org/translations-un-sdg/).
- Condesa WordPress — **Reino de Bloques**. Alterna un santuario que la cura y
  un bloque que drena al rival.
- Java Smasher — **Compilación en caliente**. Conecta un Golpe y un Fuerte
  y haz un dash en cualquier orden. El siguiente Fuerte gasta la mejora y gana
  alcance y daño. Las tres luces del traje muestran el progreso.
- Juanan — **Redención Shodan**. Se quita la capa con invulnerabilidad y mantiene
  la forma de Shodan, con katana roja y estelas carmesí, hasta el final de la partida.
- Joestar — **Siguiente token**. El Stand observa las cuatro últimas acciones
  terrestres del rival. Si alguna se repite, muestra la más frecuente como
  predicción. Si la siguiente acción coincide, el Stand genera un proyectil
  esmeralda que se puede esquivar o bloquear. Cambiar de acción invalida la
  predicción. La lectura vuelve a activarse tras una breve pausa.

El choque simultáneo y el remate de un combo aéreo separan a los dos
luchadores. En el remate, el atacante retrocede y el rival sale despedido
en diagonal hacia el suelo.

### Superataques

Cada superataque tiene cinco poses propias: preparación, aproximación,
impacto, salida y recuperación. En el caso de Joestar, se anima el Stand.

- **Colapso de dominios** (Alquimista del DNS). Envía un orbe orbital de gran tamaño.
- **Descarga 255** (Cisco Man). Lanza un relámpago de gran velocidad.
- **Edicto de la corona** (Condesa WordPress). Golpea el suelo y levanta columnas.
- **Ruptura de núcleo** (Java Smasher). Embiste con ambos guanteletes.
- **Corte fuera del tiempo** (Juanan). Desenvaina y encadena cortes de largo alcance.
- **Aluvión de tokens** (Joestar Calvenstein). Si conecta, bloquea brevemente los controles
  de los dos jugadores. El Stand desencadena cinco ráfagas superpuestas de
  puños espectrales, con poco daño por golpe. Al terminar la última, los
  dos recuperan el control.

## Sonido

Los efectos de combate se sintetizan en el navegador y funcionan sin
conexión. El sonido arranca con la primera interacción compatible del
navegador. El botón **Sonido** permite silenciarlo y recuerda la preferencia
cuando el navegador permite guardarla. En LAN se reproducen los mismos
eventos de combate en ambos equipos.

## Entrenamiento

Elige **Entrenamiento**, selecciona tu luchador y el rival de práctica.
Durante la sesión puedes dejar al rival quieto, hacer que mantenga la guardia
o que repita un golpe normal o fuerte. No hay límite de tiempo. La vida se
repone al llegar a cero y **T** reinicia las posiciones y el estado del combate.
Activa **Energía y recargas instantáneas** para tener la barra de definitiva
llena y practicar las habilidades sin esperar. El historial muestra las últimas diez pulsaciones de J1.

## Mandos y controles configurables

En **Configurar controles** puedes editar las teclas y los botones de los dos
jugadores. Los cambios se guardan en el navegador cuando está disponible
el almacenamiento local. Pulsa **Restaurar controles** para volver al diseño
original. Pulsa un botón del mando para que el navegador lo detecte.

En partidas locales puedes usar dos mandos, o asignar el primer mando a
**Jugador 2** para que J1 juegue con teclado. En solitario, entrenamiento
y LAN, el primer mando controla al jugador local. Con un mando de diseño
estándar, la cruceta o el stick mueven, A/✕ lanza, X/□ es golpe, Y/△ es fuerte,
B/○ es especial, LB/L1 bloquea, RB/R1 hace dash y RT/R2 activa la definitiva.


## Marcha por piezas

Cada personaje tiene un atlas `walk-parts.png` y un archivo
`walk-rig.json` con las regiones del atlas y las posiciones de las capas.
El juego monta cabeza, torso y brazo visible junto a los muslos, espinillas
y botas. Cada pierna usa pivotes encadenados de cadera, rodilla y tobillo.
Las poses respetan la escala del sprite de reposo y se guardan en caché
para dibujarlas como una sola imagen.
Puedes desactivar **Ajustes → Marcha por piezas** para usar las poses
completas originales. Los ataques reutilizan sus sprites dedicados para componer las capas de
cabeza, torso, tren inferior y brazo delantero. El brazo se articula antes y
después del golpe. En el fotograma de impacto se conserva el contorno original.
**Ajustes → Ataques por piezas** permite alternar con los sprites completos.
