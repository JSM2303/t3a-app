@echo off
chcp 65001 >nul
REM === Arma el instalador de T3A app ===
REM Se corre una vez (y cada vez que haya una version nueva de la app). Necesita Node.js.

cd /d "%~dp0"
echo.
echo  Armando T3A app ... (la primera vez baja Electron, tarda unos minutos)
echo.

call npm install --no-audit --no-fund || goto :falla
cmake -S native -B native/build -A x64 || goto :falla
cmake --build native/build --config Release --parallel || goto :falla
ctest --test-dir native/build -C Release --output-on-failure || goto :falla
call npm run armar || goto :falla

echo.
echo  ======================================================================
echo   LISTO. El instalador quedo en la carpeta dist:
echo     dist\T3A-app-Setup-0.2.8.exe
echo   Instalalo con doble clic: te deja el acceso directo en el escritorio.
echo  ======================================================================
echo.
start "" "%~dp0dist"
pause
exit /b 0

:falla
echo.
echo  *** Algo fallo. Fijate el mensaje de arriba. ***
echo  (Casi siempre es que falta Node.js o no hay internet.)
echo.
pause
exit /b 1
