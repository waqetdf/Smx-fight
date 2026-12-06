@echo off
setlocal
title SMX Fight Stars - Multijugador LAN

pushd "%~dp0" 2>nul
if errorlevel 1 goto no_folder
if not exist "servidor_lan.py" goto missing_files
if not exist "construir.py" goto missing_files
if not exist "src\juego.html" goto missing_files

py.exe -3 -c "from http.server import ThreadingHTTPServer" >nul 2>&1
if not errorlevel 1 goto run_py
python.exe -c "from http.server import ThreadingHTTPServer" >nul 2>&1
if errorlevel 1 goto missing_python

call :instructions
python.exe -u "servidor_lan.py" %*
goto server_finished

:run_py
call :instructions
py.exe -3 -u "servidor_lan.py" %*

:server_finished
if errorlevel 1 goto server_error
popd
exit /b 0

:instructions
echo Iniciando SMX Fight Stars en la red local...
echo Deja esta ventana abierta mientras juegas.
echo Los dos jugadores deben abrir en su navegador la direccion de red de abajo.
echo Comparte con el invitado la direccion que no empiece por 127.
echo Crea una sala en Jugar por LAN y comparte su codigo con el invitado.
echo Pulsa Ctrl+C para detener el servidor.
echo.
exit /b 0

:missing_files
echo Faltan archivos del juego. Extrae el ZIP completo y abre este archivo desde la carpeta smx-fighters.
goto close_folder

:missing_python
echo Hace falta una version reciente de Python 3 para alojar la partida.
echo Instalalo desde https://www.python.org/downloads/windows/ y marca la opcion de anadir Python al PATH.
goto close_folder

:server_error
echo.
echo El servidor se ha detenido. Revisa el mensaje mostrado arriba.
echo Si el puerto 8765 ya esta en uso, cierra la otra ventana del servidor.

:close_folder
popd
goto pause_error

:no_folder
echo No se pudo abrir la carpeta del juego. Extrae el ZIP a una carpeta local.

:pause_error
pause
exit /b 1
