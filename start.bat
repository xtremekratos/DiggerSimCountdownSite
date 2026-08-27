@REM @echo off
cd /d D:\Projects\DiggerSimCountdownSite

echo ==== %date% %time% ==== >> scheduler.log

npm start
REM >> scheduler.log 2>&1

echo Exit code: %errorlevel% >> scheduler.log
echo. >> scheduler.log
