@echo off
cd /d C:\quooker-podcontrol
:loop
echo [%date% %time%] Starting server... >> server.log
node dist/index.js >> server.log 2>&1
echo [%date% %time%] Server exited, restarting in 2 seconds... >> server.log
ping -n 3 127.0.0.1 >nul
goto loop
