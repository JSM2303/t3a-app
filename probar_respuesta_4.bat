@echo off
setlocal
chcp 65001 >nul
cd /d "%~dp0"
echo T3A - Prueba 4: adelanto de dibujo tras entrada confirmada.
set "T3A_AB_COLA_ENTRADA=0"
set "T3A_AB_DIBUJO_INMEDIATO=1"
call probar_app.bat
endlocal
