@echo off
cd /d "%~dp0"
python local.py --open
if errorlevel 1 pause
