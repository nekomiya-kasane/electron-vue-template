@echo off
chcp 65001 >nul
echo ====================================
echo 启动 src 目录的 Electron 应用
echo ====================================
echo.

echo [1/2] 检查依赖...
if not exist "node_modules\" (
    echo 未找到 node_modules，正在安装依赖...
    call npm install
    if errorlevel 1 (
        echo 依赖安装失败！
        pause
        exit /b 1
    )
)

echo [2/2] 启动应用...
echo.
call npm run electron:dev

if errorlevel 1 (
    echo.
    echo 启动失败！
    pause
    exit /b 1
)

pause