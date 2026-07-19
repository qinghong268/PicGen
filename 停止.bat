@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul

set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"
set "DATA=%ROOT%\data"
set "PORTFILE=%DATA%\last-port.txt"
set "PIDFILE=%DATA%\picgen.pid"
set "PORT=3000"

if exist "%PORTFILE%" (
  set /p PORT=<"%PORTFILE%"
  REM trim spaces/CR
  for /f "tokens=* delims= " %%A in ("!PORT!") do set "PORT=%%A"
)

if "!PORT!"=="" set "PORT=3000"

echo [PicGen] Releasing port !PORT! ...

set "KILLED=0"
for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "$conns = Get-NetTCPConnection -LocalPort !PORT! -State Listen -ErrorAction SilentlyContinue; if ($conns) { $conns | Select-Object -ExpandProperty OwningProcess -Unique }"`) do (
  echo [PicGen] taskkill LISTENING PID %%P
  taskkill /F /PID %%P >nul 2>&1
  if not errorlevel 1 set "KILLED=1"
)

REM Fallback: netstat parse ^(locale-independent enough for LISTENING^)
if "!KILLED!"=="0" (
  for /f "tokens=5" %%A in ('netstat -ano 2^>nul ^| findstr /R /C:":!PORT! .*LISTENING"') do (
    echo [PicGen] taskkill LISTENING PID %%A
    taskkill /F /PID %%A >nul 2>&1
    if not errorlevel 1 set "KILLED=1"
  )
)

REM Optional: kill recorded launcher PID and its tree
if exist "%PIDFILE%" (
  set /p LAUNCH_PID=<"%PIDFILE%"
  for /f "tokens=* delims= " %%A in ("!LAUNCH_PID!") do set "LAUNCH_PID=%%A"
  if defined LAUNCH_PID (
    echo [PicGen] taskkill /T launcher PID !LAUNCH_PID!
    taskkill /F /T /PID !LAUNCH_PID! >nul 2>&1
  )
  del "%PIDFILE%" >nul 2>&1
)

REM Confirm port released
powershell -NoProfile -Command "$c = Get-NetTCPConnection -LocalPort !PORT! -State Listen -ErrorAction SilentlyContinue; if ($c) { exit 1 } else { exit 0 }"
if errorlevel 1 (
  echo [WARN] Port !PORT! still appears LISTENING.
  exit /b 1
)

echo [PicGen] Released port !PORT!
exit /b 0
