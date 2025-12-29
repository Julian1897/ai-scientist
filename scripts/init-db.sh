#!/bin/bash

# 数据库初始化脚本
# 用于初始化Redis和Qdrant数据库

echo "=========================================="
echo "AI科学家多智能体助手 - 数据库初始化"
echo "=========================================="

# 检查Python是否安装
if ! command -v python3 &> /dev/null; then
    echo "✗ Python3 未安装,请先安装Python3"
    exit 1
fi

echo "✓ Python3 已安装: $(python3 --version)"

# 检查依赖是否安装
echo ""
echo "检查Python依赖..."

python3 -c "import redis" 2>/dev/null
if [ $? -ne 0 ]; then
    echo "✗ redis 包未安装"
    echo "正在安装: pip install redis"
    pip install redis
fi

python3 -c "import qdrant_client" 2>/dev/null
if [ $? -ne 0 ]; then
    echo "✗ qdrant-client 包未安装"
    echo "正在安装: pip install qdrant-client"
    pip install qdrant-client
fi

echo "✓ Python依赖已安装"

# 检查Docker容器是否运行
echo ""
echo "检查Docker容器状态..."

if ! docker ps | grep -q redis; then
    echo "✗ Redis容器未运行"
    echo "请先运行: docker-compose up -d redis"
    exit 1
fi

if ! docker ps | grep -q qdrant; then
    echo "✗ Qdrant容器未运行"
    echo "请先运行: docker-compose up -d qdrant"
    exit 1
fi

echo "✓ Docker容器正在运行"

# 运行初始化脚本
echo ""
python3 scripts/init-db.py

exit $?
