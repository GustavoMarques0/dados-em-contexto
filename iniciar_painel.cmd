@echo off
cd /d "%~dp0"
where py >nul 2>nul
if not errorlevel 1 (
    py -3 src\servidor_web.py
) else (
    python src\servidor_web.py
)
if errorlevel 1 (
    echo.
    echo Nao foi possivel abrir. Confira se o Python 3.10 ou superior esta instalado.
    echo Consulte as instrucoes no README.md.
    pause
)
