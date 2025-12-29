@echo off
REM 数据库初始化脚本 (Windows版本)
REM 用于初始化Redis和Qdrant数据库

echo ==========================================
echo AI科学家多智能体助手 - 数据库初始化
echo ==========================================

REM 检查Python是否安装
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo × Python 未安装,请先安装Python
    exit /b 1
)

echo √ Python 已安装

REM 检查依赖是否安装
echo.
echo 检查Python依赖...

python -c "import redis" >nul 2>&1
if %errorlevel% neq 0 (
    echo × redis 包未安装
    echo 正在安装: pip install redis
    pip install redis
)

python -c "import qdrant_client" >nul 2>&1
if %errorlevel% neq 0 (
    echo × qdrant-client 包未安装
    echo 正在安装: pip install qdrant-client
    pip install qdrant-client
)

echo √ Python依赖已安装

REM 检查Docker容器是否运行
echo.
echo 检查Docker容器状态...

docker ps | findstr redis >nul 2>&1
if %errorlevel% neq 0 (
    echo × Redis容器未运行
    echo 请先运行: docker-compose up -d redis
    exit /b 1
)

docker ps | findstr qdrant >nul 2>&1
if %errorlevel% neq 0 (
    echo × Qdrant容器未运行
    echo 请先运行: docker-compose up -d qdrant
    exit /b 1
)

echo √ Docker容器正在运行

REM 运行初始化脚本
echo.
python scripts\init-db.py

exit /b %errorlevel%
