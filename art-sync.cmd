@echo off
rem Puppenstube: Aseprite-Dateien abgleichen (plan/04-sprites-hd.md, Abschnitt 4.2).
rem In Aseprite speichern, dann hier doppelklicken: schreibt aus jeder .aseprite unter src\packs\*\art und
rem src\core-art\art das PNG+JSON daneben neu und prueft danach alle Blaetter. Dann bauen (python tools\build.py).
chcp 65001 >nul
cd /d "%~dp0"
set PYTHONIOENCODING=utf-8
set PY=python
where python >nul 2>nul || set PY=py -3
%PY% tools\art.py --sync
if errorlevel 1 (
  echo.
  echo Fehler beim Abgleich, siehe oben.
) else (
  %PY% tools\art.py --pruefen
)
echo.
pause
