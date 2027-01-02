@echo off
setlocal
cd /d "%~dp0"
set "T3A_AB_COLA_ENTRADA=0"
set "T3A_AB_DIBUJO_INMEDIATO=0"
call probar_app.bat
endlocal
