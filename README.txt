SMX FIGHT STARS 1.0
Cómo iniciar el multijugador LAN en Windows y Linux
===================================================

1. PREPARAR LA PARTIDA

Conectad los dos ordenadores a la misma red local. Solo el anfitrión
necesita Python 3 y el proyecto completo. El invitado solo necesita
un navegador.

En el ordenador anfitrión, extrae el ZIP completo. Abre la carpeta
smx-fighters, que contiene servidor_lan.py, construir.py y las carpetas
src y personajes.

2. INICIAR EL SERVIDOR EN WINDOWS

Abre PowerShell en la carpeta smx-fighters. Desde el Explorador de
archivos puedes escribir powershell en la barra de direcciones y pulsar
Intro. Ejecuta:

    py servidor_lan.py

Si Windows no reconoce py, prueba:

    python servidor_lan.py

Si ninguno funciona, instala Python 3 desde python.org/downloads/windows/
y abre una terminal nueva. Si Windows está administrado por el centro,
consulta al responsable TIC antes de instalar software.

3. INICIAR EL SERVIDOR EN LINUX

Abre una terminal en la carpeta smx-fighters y ejecuta:

    python3 servidor_lan.py

Si la terminal no reconoce python3, instala Python 3 desde el gestor de
paquetes de tu distribución o consulta al administrador del equipo.

4. ENTRAR EN LA PARTIDA

1) Deja abierta la terminal del anfitrión. Mostrará una o más direcciones.
2) En ambos navegadores, abrid la dirección de red del anfitrión.
   Ejemplo: http://192.168.1.20:8765/
3) El anfitrión pulsa Jugar por LAN, luego Crear sala.
4) El invitado introduce el código de seis caracteres y pulsa Unirse.
5) Elegid luchador. El anfitrión pulsa Combatir. Cada jugador usa los
   controles de J1 en su ordenador.

Para detener el servidor, pulsa Ctrl+C en la terminal del anfitrión.

5. SI NO FUNCIONA

- «No hay servidor» en el menú: abre la dirección http:// del anfitrión
  en el navegador. El HTML descargado y la página de GitHub no sirven
  para entrar en una sala.
- «can't open file» o faltan archivos: extrae todo el ZIP y abre la
  terminal dentro de la carpeta que contiene servidor_lan.py.
- El invitado no puede usar localhost, 127.0.0.1 ni 127.0.1.1. Esas
  direcciones apuntan al equipo que abre el navegador.
- Si solo aparece 10.0.2.15 junto a direcciones 127.x, el servidor puede
  estar dentro de una máquina virtual con NAT. Inícialo en el ordenador
  físico y usa la IP local de ese ordenador. En Windows, ipconfig muestra
  la IPv4 de la conexión activa. En Linux, ip -4 addr muestra las direcciones.
- Si la dirección no carga, comprobad que el servidor sigue abierto y que
  la red permite la comunicación entre equipos por el puerto TCP 8765.
  En una red del centro, consultad al responsable TIC.
