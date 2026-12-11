@echo off
title S.H.I.E.L.D. AI Application Launcher
echo Starting S.H.I.E.L.D. AI Backend (and serving Web UI)...
cd /d "%~dp0backend"
call "..\.venv\Scripts\python.exe" main.py
pause
