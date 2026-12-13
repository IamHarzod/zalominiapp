@echo off
chcp 65001 >nul
setlocal

title Z-Attend SaaS - Khoi chay he thong
set "ROOT_DIR=%~dp0z-attend-saas"

echo ========================================================
echo          KHOI CHAY HE THONG Z-ATTEND SAAS
echo ========================================================
echo.

if not exist "%ROOT_DIR%" (
    echo [LOI] Khong tim thay thu muc "%ROOT_DIR%".
    pause
    exit /b 1
)

echo [1/5] Dang khoi dong Docker (MySQL 3306 & Redis 6379)...
pushd "%ROOT_DIR%"
docker compose up -d
if errorlevel 1 (
    echo [CANH BAO] Docker chua chay hoac gap loi. Hay mo Docker Desktop truoc!
    popd
    pause
    exit /b 1
)
popd

echo       Cho 3 giay de MySQL & Redis san sang...
timeout /t 3 /nobreak >nul

echo [2/5] Dang khoi chay NestJS Backend (Port 4000)...
start "Z-Attend Backend (4000)" cmd /k "cd /d "%ROOT_DIR%\backend" && npm run start:dev"

echo [3/5] Dang khoi chay Lecturer Dashboard (Port 5173)...
start "Z-Attend Lecturer Dashboard (5173)" cmd /k "cd /d "%ROOT_DIR%\lecturer-dashboard" && npm run dev"

echo [4/5] Dang khoi chay Student Mini App (Port 3000)...
start "Z-Attend Student Mini App (3000)" cmd /k "cd /d "%ROOT_DIR%\student-mini-app\z-attend" && npm start"

echo [5/5] Dang khoi chay Ngrok Tunnel (4000 -> alto-salsa-tissue.ngrok-free.dev)...
where ngrok >nul 2>&1
if errorlevel 1 (
    echo [CANH BAO] Khong tim thay ngrok trong PATH. Bo qua buoc bat ngrok.
) else (
    start "Z-Attend Ngrok Tunnel" cmd /k "ngrok http --url=alto-salsa-tissue.ngrok-free.dev 4000"
)

echo.
echo ========================================================
echo  DA KHOI CHAY TOAN BO HE THONG Z-ATTEND!
echo --------------------------------------------------------
echo  - Backend API        : http://localhost:4000/api/v1
echo  - Lecturer Dashboard : http://localhost:5173
echo  - Student Mini App   : http://localhost:3000
echo  - Ngrok Public URL   : https://alto-salsa-tissue.ngrok-free.dev
echo  - Ngrok Inspect UI   : http://127.0.0.1:4040
echo ========================================================
echo.
pause
endlocal
