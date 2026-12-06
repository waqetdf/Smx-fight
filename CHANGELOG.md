# Historial de actualizaciones de SMX Fight Stars

## Soldador de Waqtdf

- Corregidos 294 fotogramas transparentes de nueve ataques, dos giros y dos transiciones. El cable y el soldador conservan su unión y el personaje mantiene su escala.
- Los sprites corregidos, las hojas originales de ImageGen y las transiciones entre ataques están en `sprites-por-secuencias/waqtdf-el-secretari/soldador/`.

## Diego

- Nuevo luchador de relevo. Los dos integrantes son visibles todo el combate, comparten la vida y alternan quién da cada golpe.
- Diego tiene sprites de boxeo. Su compañera tiene una marcha, una guardia abierta y patadas propias.
- Incluye Cruce coordinado, Tirón de correa, Ritmo compartido, Salto con collar y la pasiva A tiempo.


## Versión 1.0

- El juego pasa a llamarse SMX Fight Stars y el HTML se distribuye como `smx-fight-stars.html`.

## Corrección de visibilidad en combate

- La estela de esquive perfecto recupera la escala del luchador a partir de su identificador, evitando que el render se detenga antes de dibujar a ambos jugadores.


## Escala corporal durante los movimientos

- Cada ciclo de marcha usa una escala fija. Los sprites de habilidades se calibran tomando como referencia la cabeza del luchador y mantienen el anclaje en los pies.


## 255 golpes mortales

- Un primer golpe limpio encadena 7 impactos de puños y patadas durante 194 fotogramas. Cada golpe tiene una preparación visible, desplaza a los luchadores y el remate los separa.


## Habilidades de Java Smasher

- Pisotón compilador levanta la rodilla antes del golpe, muestra líneas de Java y aumenta su alcance.
- Sandevistan Apache acelera un 75 % los ataques y el desplazamiento. Java Smasher corre con seis poses propias y deja estelas verdes, azules y amarillas.
- Misiles NetBean despliega el lanzador del hombro y dispara cuatro misiles escalonados con trayectorias curvas.


## Arte de proyectiles, habilidades y estados

- Nuevos sprites generados y recortados para los proyectiles, los objetos de habilidad y los iconos del HUD.
- Los proyectiles, objetos e iconos toman la paleta y el sombreado de los sprites de los luchadores.


## Nombres de habilidades y sprites del Stand

- Cada habilidad muestra su nombre junto al icono en la columna lateral.
- Consulta FOFA vuelve a indicar el golpe requerido sobre Juanan.
- Calvenstein usa sus sprites originales por separado en todas las habilidades. El Stand conserva su diseño y sus poses de ataque.

## Habilidades en los bordes de la arena

- Las habilidades se muestran en columnas verticales en los extremos izquierdo y derecho.
- Los iconos de estado y los avisos de Consulta FOFA y Siguiente token aparecen bajo la vida. El combate conserva las animaciones y los efectos de campo.

## Nitidez en combate y en el selector

- El lienzo sigue el tamaño visible y la densidad de la pantalla hasta 2560 × 1440. El modo ligero reduce el número de efectos y mantiene la resolución.
- Los luchadores, retratos, iconos y proyectiles usan escalado de píxel nítido. Las luces conservan sus degradados.
- La azotea gana detalles de superficie e iluminación en la capa estática del escenario.

## Teclas en el HUD y transiciones de definitiva

- Las habilidades activas, el dash y las definitivas muestran la tecla configurada en el lado controlado por el jugador.
- Cada primera definitiva tiene una secuencia visual propia. Durante la transición el luchador es invulnerable y recupera el control al terminar.

## Recursos y reglas de luchadores

- El HTML guarda una sola copia de cada imagen. La caché libera los sprites que dejan de pertenecer al combate y las precargas ignoran los alias repetidos.
- El render evita borrar la pantalla cuando el fondo opaco la cubre. El HUD se actualiza una vez cuando se simulan varios pasos juntos.
- El constructor valida de dos a cuatro habilidades activas, una definitiva de campo, una definitiva de ataque y una pasiva por luchador.

## Animaciones de habilidades y definitivas

- Más fotogramas de preparación y recuperación por luchador, compuestos a partir de sus sprites.
- Los impactos mantienen sus poses. Redención Shodan y el Stand de Calvenstein tienen fotogramas intermedios propios.
- Las composiciones se guardan en una caché de tamaño limitado.

## Efectos temporales y proyectiles

- Las mejoras, penalizaciones y ventanas de contraataque muestran un icono propio y su tiempo restante debajo de la vida.
- Los proyectiles tienen sprites separados de las poses y los iconos de sus habilidades. Man in the Middle tiene un icono de relé propio.

## HUD de combate y nuevas habilidades

- El nombre, la vida y los iconos de cada luchador ocupan su esquina inicial durante toda la pelea.
- Hora de lectura deja caer un libro cada 44 fotogramas, alternando zonas de la arena. Los impactos cuentan para ¡A dirección!.
- Man in the Middle despliega un relé durante 5 segundos. El primer proyectil enemigo que cruza el relé vuelve hacia su lanzador.

## Rostros en las habilidades

- Las seis poses de habilidad de cada luchador recuperan el pelo y el rostro de sus sprites originales, incluida la forma Shodan.

## Habilidades de los seis luchadores

- Cuatro habilidades activas configurables por personaje, con recargas propias.
- Rediseño de definitivas y pasivas, efectos por personaje y controles para teclado, mando y LAN.
- La Duquesa de WordPress conserva su identificador de red y sus datos guardados.

## Menú de pausa

- La arena ocupa la pantalla durante el combate. Esc abre el menú con
  Continuar, Controles, Ajustes y Salir de la partida.

## Animaciones de ataque

- Los ataques por piezas, activados por defecto, usan hasta 16 niveles de
  interpolación en la preparación y otros 16 en la recuperación. El motor
  conserva las poses de impacto y reutiliza las composiciones en caché.

## Controles de combate

- Esc ya no pausa el combate ni desconecta al invitado LAN. Las teclas
  asignadas siguen funcionando aunque el foco cambie a un control de la
  interfaz. Al volver a la ventana se puede jugar sin reanudar manualmente.

## Redención Shodan

- Nueva recuperación en el último fotograma del superataque. Aumenta el
  alcance de los ataques terrestres, los aéreos y el superataque de Shodan.

- La caída normal tiene una postura más controlada. Juanan desciende y
  aterriza con la katana envainada al terminar el remate aéreo.

- El primer ligero gana alcance. El especial de Shodan recorre más
  distancia, atraviesa la guardia y protege a Juanan durante la ejecución.
  El superataque de Shodan también queda protegido.
- Redibujadas las poses de subida, corte aéreo y caída de Shodan.
  El remate conserva sus seis cortes y el envainado.

- El primer ligero eleva y adelanta la katana en sus tres poses iniciales.
  El segundo ligero usa un revés, el segundo fuerte un barrido bajo y el
  tercer fuerte un corte ascendente a dos manos, con sprites propios.

- Se igualó la escala corporal entre los fotogramas de las cadenas de Shodan.
  El apoyo y los anclajes de la katana se ajustaron junto con cada sprite.

- Se rehízo la cadena ligera, se retiró la pose repetida al iniciar el segundo
  fuerte y los dos primeros golpes aéreos son cortes. La estela de Shodan
  sigue la katana al interpolar los sprites por piezas.

- El primer Golpe y el primer Fuerte completan el arco de la katana hasta
  detrás de la espalda antes de enlazar el siguiente golpe.

- Nuevos cortes iniciales de Golpe y Fuerte. Se recuperó el aéreo ligero
  anterior. El remate muestra seis cortes separados antes de la caída.

- Shodan inicia los ataques con arcos de katana antes del fotograma de impacto.

- Se sustituyeron las cuatro estocadas de Shodan por cortes de katana en
  tierra, en el aire y en el superataque.

- Se corrigió el anclaje de cadera y apoyo de las poses y se ajustó la
  altura de marcha. Cada ataque de Shodan usa una secuencia propia de
  preparación, corte y recuperación sincronizada con el impacto.

- La primera definitiva de Juanan lo vuelve invulnerable durante la transformación.
  Juanan se quita la capa y mantiene la nueva forma con katana y efectos rojos.
- Juanan tiene 50 poses Shodan de combate, incluidas las
  transiciones, la marcha, los ataques aéreos y la derrota.
- Retirado el cuarto fotograma de marcha Shodan en ambas direcciones.
- Redibujadas las 51 poses Shodan, incluida la transformación, con un lienzo
  común de 288 × 224 píxeles, escala corporal y línea de apoyo compartidas.
- Se corrigió el agarre de la katana Shodan en el cuarto fotograma de marcha y se redibujó su hoja.

## Recargas de habilidades y marcha

### Cambios

- La definitiva consume energía y dura hasta el final de la partida. El
  especial, el dash y el superataque muestran sus recargas con círculos e
  iconos bajo la vida. El superataque se desbloquea al activar la definitiva.
- La marcha usa una cadencia más lenta y dos poses articulares intermedias
  entre cada par de poses base. El desplazamiento mantiene su velocidad.

## 2 de diciembre de 2026

### Novedades

- Marcha y ataques por piezas para los seis luchadores, incluido el Stand de Calvenstein. Ambos sistemas se pueden activar o desactivar por separado en Ajustes.
- Retratos en pixel art en el selector. El encuadre de Calvenstein muestra también a su Stand.
- Menú de Ajustes con medidor de FPS, calidad gráfica y límite de tiempo por asalto.
- Guía para iniciar el multijugador LAN en Windows y Linux. [README.txt](README.txt)

### Cambios

- La marcha usa poses intermedias y articulaciones de cadera, rodilla y tobillo. La escala toma como referencia la pose de reposo.
- Calvenstein usa siete poses de marcha. Se corrigió el corte de la pierna en `walk-midstep` y se retiraron `walk-4` y `walk-6`.
- El dash, el aterrizaje y la recuperación de los golpes tienen poses intermedias propias.
- El modo gráfico ligero reduce la resolución de dibujado y las partículas visibles. La calidad automática lo activa cuando el rendimiento se mantiene por debajo de 42 FPS.
- El fondo y los brillos se reutilizan. Se redujeron las escrituras en el marcador y los redibujados en LAN.
- Los sprites de combate se cargan según se necesitan y las poses repetidas comparten imagen. Se evitan redibujados idénticos durante las pausas de impacto cuando el juego no está midiendo FPS.
- Los asaltos se juegan sin límite por defecto. Se pueden elegir 60, 90 o 120 segundos en Ajustes. En LAN se usa la opción del anfitrión.
- El Orbe DNS puede lanzarse con la barra de energía vacía.

[Ver cambios en GitHub](https://github.com/waqetdf/Smx-fight/compare/ed0abbd...1221c36)

## 1 de diciembre de 2026

### Novedades

- Seis luchadores con definitivas propias y superataques de barra roja.
- Combates contra la CPU, multijugador local con teclado compartido y salas LAN para dos ordenadores.
- Modo Entrenamiento con rival configurable, reinicio rápido, historial de botones y energía ilimitada opcional.
- Compatibilidad con dos mandos o teclado contra mando, con teclas y botones reasignables.
- Efectos de sonido de combate, incluidos los impactos del Stand, con sincronización LAN.

### Cambios

- Los seis luchadores empiezan cada asalto con 220 puntos de vida.
- Las definitivas permanecen activas durante toda la partida. La energía excedente llena la barra roja y permite lanzar el superataque.
- La rueda ODS de Cisco Man muestra los iconos en español, gira cada cinco segundos y acumula los efectos persistentes que desbloquea.
- El Stand de Calvenstein predice acciones con **Siguiente token**. Su superataque **Aluvión de tokens** aplica cinco ráfagas cuando conecta.
- Java Smasher puede preparar un golpe fuerte mejorado con **Compilación en caliente**.
- El Orbe y los golpes de la Alquimista del DNS tienen más alcance.
- Un golpe fuerte puede enlazarse con el lanzador. Los remates aéreos y los choques simultáneos separan a los luchadores.
- Los superataques tienen cinco poses dedicadas por luchador. También se renovaron las poses aéreas de Calvenstein y su Stand.

[Ver historial de commits en GitHub](https://github.com/waqetdf/Smx-fight/commits/main/)
