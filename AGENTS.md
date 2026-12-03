# Añadir luchadores a SMX Fight Stars

- Configura el repertorio en `personajes/<luchador>/character.json`, dentro de `kit`.
- El repertorio requiere entre dos y cuatro habilidades activas distintas, con recarga propia y en orden de control.
- Incluye exactamente dos definitivas. `fieldUltimate` activa una condición persistente de la partida, como una transformación o un efecto de campo, y consume la barra de energía. `attackUltimate` debe ejecutar un ataque capaz de infligir daño y se desbloquea tras activar la primera definitiva.
- Incluye exactamente una habilidad pasiva en `passive`, con su propia condición de activación y sin botón de ataque.
- Registra las mecánicas nuevas en `src/mecanicas.json` y conecta su lógica de combate y sus efectos. Aporta iconos propios y sprites de habilidad, definitiva y proyectiles cuando correspondan.
- Mantén las siete filas de `habilidades.png` y las seis celdas de `habilidades-poses.webp`. Las posiciones de habilidades activas sin usar se dejan transparentes.
- Ejecuta `python3 construir.py` y verifica el personaje en selección y combate. Comprueba que los controles de los huecos sin habilidad se ignoran.
