@echo off
setlocal EnableExtensions EnableDelayedExpansion
chcp 65001 >nul

set "ROOT=%~dp0"
set "ROOT=%ROOT:~0,-1%"
set "APP=%ROOT%\app"
set "DATA=%ROOT%\data"

set "PICGEN_DATA_DIR=%DATA%"
REM Prisma SQLite path is relative to app/prisma/ → ../../data/picgen.db
set "DATABASE_URL=file:../../data/picgen.db"

REM Formal sell packs may ship config\license.env (same secret used to sign codes)
if exist "%ROOT%\config\license.env" (
  for /f "usebackq eol=# tokens=1,* delims==" %%A in ("%ROOT%\config\license.env") do (
    if /I "%%A"=="LICENSE_SECRET" set "LICENSE_SECRET=%%B"
  )
)

if not exist "%DATA%" mkdir "%DATA%"
if not exist "%DATA%\uploads" mkdir "%DATA%\uploads"

REM Prefer portable Node shipped in runtime\node (green pack)
if exist "%ROOT%\runtime\node\node.exe" (
  set "PATH=%ROOT%\runtime\node;%PATH%"
  echo [PicGen] Using portable Node: %ROOT%\runtime\node
)

where node >nul 2>&1
if errorlevel 1 (
  echo [ERROR] Node.js not found.
  echo   Install Node.js LTS from https://npmmirror.com/mirrors/node/
  echo   Or place portable Node at runtime\node\node.exe — see docs\打包发布说明.md
  pause
  exit /b 1
)

if not exist "%APP%\package.json" (
  echo [ERROR] app\package.json not found: %APP%
  pause
  exit /b 1
)

cd /d "%APP%"

echo [PicGen] Ensuring database...
call npx prisma db push
if errorlevel 1 (
  echo [ERROR] prisma db push failed
  pause
  exit /b 1
)
call npx prisma db seed
if errorlevel 1 (
  echo [WARN] prisma db seed failed ^(continuing^)
)

set "PORT=3000"
netstat -ano | findstr /C:":3000 " | findstr /C:"LISTENING" >nul 2>&1
if not errorlevel 1 (
  echo [PicGen] Port 3000 busy, trying 3001...
  set "PORT=3001"
  netstat -ano | findstr /C:":3001 " | findstr /C:"LISTENING" >nul 2>&1
  if not errorlevel 1 (
    echo [ERROR] Ports 3000 and 3001 are both in use.
    pause
    exit /b 1
  )
)

> "%DATA%\last-port.txt" echo !PORT!

if exist "%APP%\.next\BUILD_ID" (
  set "NPM_SCRIPT=start:local"
  echo [PicGen] Found .next — production start on port !PORT!
) else (
  set "NPM_SCRIPT=dev"
  echo [PicGen] No .next — development start on port !PORT!
)

REM Write a one-shot launcher so env + cwd are reliable
set "RUNNER=%DATA%\run-once.cmd"
> "%RUNNER%" echo @echo off
>> "%RUNNER%" echo set "PICGEN_DATA_DIR=%DATA%"
>> "%RUNNER%" echo set "DATABASE_URL=file:../../data/picgen.db"
>> "%RUNNER%" echo set "PORT=!PORT!"
if defined LICENSE_SECRET (
  >> "%RUNNER%" echo set "LICENSE_SECRET=!LICENSE_SECRET!"
)
>> "%RUNNER%" echo cd /d "%APP%"
>> "%RUNNER%" echo npm run !NPM_SCRIPT! -- -p !PORT!

for /f "usebackq delims=" %%P in (`powershell -NoProfile -Command "Start-Process -FilePath '%RUNNER%' -PassThru -WorkingDirectory '%APP%' | Select-Object -ExpandProperty Id"`) do set "PID=%%P"

if defined PID (
  > "%DATA%\picgen.pid" echo !PID!
  echo [PicGen] Started PID !PID!
) else (
  echo [WARN] Could not record PID; stop via port is still supported.
)

echo [PicGen] http://127.0.0.1:!PORT!
start "" "http://127.0.0.1:!PORT!"
exit /b 0
