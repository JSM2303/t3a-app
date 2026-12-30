@echo off
setlocal
cd /d "%~dp0"
call npm ci --no-audit --no-fund || exit /b 1
cmake -S native -B native/build -A x64 || exit /b 1
cmake --build native/build --config Release --parallel || exit /b 1
ctest --test-dir native/build -C Release --output-on-failure || exit /b 1
node pruebas/native-bridge.cjs || exit /b 1
node pruebas/native-present.cjs || exit /b 1
node pruebas/fps-fluido.cjs || exit /b 1
node pruebas/cache-estadio.cjs || exit /b 1
node pruebas/cache-cancha.cjs || exit /b 1
node pruebas/dinamicos.cjs || exit /b 1
node pruebas/latencia.cjs || exit /b 1
node pruebas/superficies.cjs || exit /b 1
node pruebas/red-3d.cjs || exit /b 1
node pruebas/ambiente.cjs || exit /b 1
node pruebas/competitivo.cjs || exit /b 1
node pruebas/video.cjs || exit /b 1
node pruebas/monitor.cjs || exit /b 1
call npx electron-builder --config native/electron-builder-nativo.cjs --win portable --x64 --publish never || exit /b 1
echo OK: dist-nativo
