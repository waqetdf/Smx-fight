# SMX Fight Stars 1.0

Juego de lucha 2D con siete personajes, combate contra la CPU y dos jugadores locales.

Consulta el [historial de actualizaciones](CHANGELOG.md) para ver las novedades y los cambios de cada fecha.

## Construir y jugar

Desde esta carpeta ejecuta `python3 construir.py`. Abre `dist/smx-fight-stars.html` en el navegador. El archivo incluye todo lo necesario para jugar sin conexión. El constructor usa únicamente la biblioteca estándar de Python.

## Actualizaciones del juego

En la carpeta `actualizador`, abre `Actualizar-Windows.bat` en Windows o ejecuta `bash Actualizar-Linux.sh` en Linux. El lanzador comprueba la versión publicada en GitHub y abre el juego en el navegador. Los pasos están en [LEEME.txt](actualizador/LEEME.txt).

## Jugar con dos equipos en la misma red

Consulta [README.txt](README.txt) para los pasos en Windows y Linux.

1. En el equipo anfitrión, abre `Jugar-LAN-Windows.bat` en Windows o ejecuta `python3 servidor_lan.py` en Linux desde la carpeta del proyecto.
2. En ambos equipos, abre en el navegador la dirección de red que imprime el servidor (por ejemplo `http://192.168.1.20:8765/`).
3. El anfitrión pulsa **Jugar por LAN**, luego **Crear sala**, y comparte el código de seis caracteres. El otro jugador usa **Unirse** con ese código.
4. Cada jugador elige su luchador. El anfitrión pulsa **Combatir** cuando el invitado esté listo. Ambos usan los controles de J1 en su propio teclado.

El anfitrión mantiene el juego abierto y simula la partida. El invitado recibe el estado y envía sus controles. Esta modalidad está pensada para una red local de confianza. Si la página no abre desde el otro equipo, revisa que ambos estén en la misma red y que el equipo anfitrión permita conexiones al puerto TCP 8765. Puedes cambiarlo con `--puerto`. El HTML generado con `construir.py` sigue teniendo el modo de dos jugadores en un solo teclado.

## Waqtdf con el soldador

**B** equipa el soldador o vuelve a la katana. En modo soldador, combina los nueve movimientos con los controles indicados abajo. Avanzar y retroceder se interpretan con respecto al rival, incluso si cambia de lado.

| Control predeterminado del jugador 1 | Movimiento |
| --- | --- |
| F | Latigazo horizontal |
| Retroceder + F | Latigazo vertical |
| G | Giro circular ofensivo |
| Avanzar + F | Lanzamiento largo |
| Retroceder + G | Barrido bajo |
| Avanzar + G | Látigo serpenteante |
| H | Cable en forma de ocho |
| J | Rebote elástico |
| N | Estela incandescente |

Pulsa el siguiente movimiento durante la recuperación para enlazarlo. Mantener el bloqueo levanta el giro de reposo sobre la cabeza. **Espacio** conserva el lanzador para iniciar el combo aéreo.

## Diego

Diego y su compañera comparten una barra de vida y se turnan al atacar.
Diego usa boxeo con guardia cerrada y su compañera combina guardia abierta
con patadas, barridos y pasos amplios. Los combos básicos admiten hasta cinco
golpes de daño reducido y eligen una variante de animación al arrancar.
Si la entrada de Cruce coordinado conecta
limpiamente, el dúo alterna 13 golpes en una secuencia de unos 3,2 segundos.
Con Tirón de correa, la compañera atrae
al rival tras un impacto limpio y lo deja a distancia de un ataque básico.
Ritmo compartido acelera la preparación
y recuperación de los ataques. En Salto con collar, Diego se abalanza sobre el
rival y encadena dieciséis impactos bajo una nube de polvo si conecta.
A tiempo premia los impactos limpios alternados.

El archivo `character.json` activa esta modalidad con `duo`. Las poses
específicas del segundo integrante se asignan con `duoPoseFiles` y se
guardan en `companion/`.

## Añadir un personaje

1. Duplica una carpeta de `personajes/` y dale un nombre propio, por ejemplo `personajes/nueva-luchadora/`.
2. Edita `character.json`. Cambia `name`, `role`, `special`, `color`, `speed` y `power`. Si omites `order`, se añade al final. Configura `kit` siguiendo las [reglas de luchadores](AGENTS.md).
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
a Joestar para hacerle daño. Sus habilidades incluyen un proyectil rosa, una ráfaga del Stand, un análisis y un destello.
Las hojas de sprites aportan 16 poses para Joestar y 18 para el Stand.
`standAnchors` mantiene al Stand junto a Joestar. Al bloquear, el Stand se
coloca delante de él.

Puedes enlazar **Fuerte → Lanzador** si el golpe fuerte conecta.
Después del lanzador hay un segundo para iniciar la cadena aérea. Los
golpes conectados desplazan a ambos luchadores hacia el lado del impacto.

## Habilidades y definitivas

Cada luchador tiene de dos a cuatro habilidades activas con recarga, una
definitiva de campo, una definitiva de ataque y una pasiva. Debajo de la vida
aparecen las recargas disponibles, el dash, las definitivas y la pasiva. Los nombres se muestran en el selector y en el HUD.
En el modo local, la primera habilidad mantiene **H** para J1 y **L** para J2.
Las habilidades 2–4 usan **J / B / N** para J1 y **7 / 8 / 9** para J2. El golpe ligero de J2 usa **M**.
En LAN ambos equipos usan los controles de J1. Pulsa **Esc** y entra en
**Controles** para reasignar teclas y mandos.

La primera definitiva consume 100 puntos de energía y dura hasta el final de
la partida. Tras activarla se desbloquea el superataque, que usa el mismo botón
y tiene su propia recarga. Redención Shodan, Rueda de los ODS, Siguiente token
y Aluvión de tokens conservan sus mecánicas. Los libros de Java, los rayos DHCP
y el dominio WordPress tienen efectos persistentes durante la partida.
El remate aéreo de Shodan mantiene sus seis cortes y el aterrizaje envainado.

`kit.active` es una lista ordenada de dos a cuatro movimientos. `kit.fieldUltimate`,
`kit.attackUltimate` y `kit.passive` contienen un movimiento cada uno. Cada
movimiento tiene `id`, `name` e `icon`. Las habilidades activas y la definitiva de
ataque indican `cooldown` en segundos. Cada definitiva indica `mechanic`, una
clave registrada para su función en `src/mecanicas.json`. El constructor valida
el repertorio al leer `character.json`. El daño, alcance y duración se ajustan
en `src/habilidades.js` y `src/definitivas.js`. Cada carpeta de personaje
contiene una hoja `habilidades.png` de siete filas, con un icono y cinco
fotogramas de efecto por fila. Las cuatro primeras filas son las habilidades
activas en orden. Los huecos sin usar se dejan transparentes y las tres
últimas filas son la definitiva de campo, la definitiva de ataque y la pasiva. Las poses de contacto están
en `habilidades-poses.webp`. Juanan tiene además `habilidades-shodan.webp`.

Los asaltos terminan por KO por defecto. El anfitrión puede elegir un límite
de 60, 90 o 120 segundos en **Ajustes** antes de iniciar la partida.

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
B/○ activa la habilidad 1, LT/L2 la 2, el clic del stick izquierdo la 3 y el del derecho la 4. LB/L1 bloquea, RB/R1 hace dash y RT/R2 activa la definitiva.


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
