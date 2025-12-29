"""
统一数据库初始化脚本
用于初始化Redis和Qdrant数据库
"""

import sys
import subprocess


def run_script(script_name: str, description: str):
    """运行初始化脚本"""

    print("\n" + "=" * 60)
    print(f"运行: {description}")
    print("=" * 60)

    try:
        result = subprocess.run(
            [sys.executable, script_name],
            check=True,
            capture_output=False,
        )

        if result.returncode == 0:
            print(f"✓ {description} 完成")
            return True
        else:
            print(f"✗ {description} 失败")
            return False

    except subprocess.CalledProcessError as e:
        print(f"✗ {description} 失败: {e}")
        return False
    except Exception as e:
        print(f"✗ 运行脚本失败: {e}")
        return False


def main():
    """主函数"""

    print("=" * 60)
    print("AI科学家多智能体助手 - 数据库初始化")
    print("=" * 60)

    print("\n本脚本将初始化以下数据库:")
    print("1. Redis (会话数据、缓存、队列)")
    print("2. Qdrant (向量数据库、轨迹存储)")

    print("\n请确保:")
    print("- Docker容器已启动 (docker-compose up -d)")
    print("- 环境变量已配置 (.env文件)")

    response = input("\n是否继续? (y/n): ").strip().lower()

    if response != 'y':
        print("已取消初始化")
        sys.exit(0)

    # 运行初始化脚本
    results = []

    # 1. 初始化Redis
    redis_success = run_script(
        'scripts/init-redis.py',
        'Redis数据库初始化'
    )
    results.append(('Redis', redis_success))

    # 2. 初始化Qdrant
    qdrant_success = run_script(
        'scripts/init-qdrant.py',
        'Qdrant向量数据库初始化'
    )
    results.append(('Qdrant', qdrant_success))

    # 汇总结果
    print("\n" + "=" * 60)
    print("初始化结果汇总")
    print("=" * 60)

    all_success = True

    for name, success in results:
        status = "✓ 成功" if success else "✗ 失败"
        print(f"{name}: {status}")

        if not success:
            all_success = False

    if all_success:
        print("\n✓ 所有数据库初始化成功!")
        print("\n下一步:")
        print("1. 运行 'npm run dev' 启动开发服务器")
        print("2. 访问 http://localhost:3000")
    else:
        print("\n✗ 部分数据库初始化失败,请检查错误信息")
        sys.exit(1)


if __name__ == '__main__':
    main()
