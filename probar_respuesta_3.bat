@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
echo T3A - Prueba 3: cola de entrada prioritaria, sin cambio de calidad ni cuota FPS.
set "T3A_AB_COLA_ENTRADA=1"
call probar_app.bat
endlocal
