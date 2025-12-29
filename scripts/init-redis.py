"""
Redis数据库初始化脚本
用于验证Redis连接和设置基础配置
"""

import os
import sys
import redis


def init_redis():
    """初始化Redis数据库"""

    # 连接配置
    redis_host = os.getenv('REDIS_HOST', 'localhost')
    redis_port = int(os.getenv('REDIS_PORT', '6379'))
    redis_password = os.getenv('REDIS_PASSWORD')

    print(f"正在连接到Redis: {redis_host}:{redis_port}")

    try:
        # 创建Redis客户端
        client = redis.Redis(
            host=redis_host,
            port=redis_port,
            password=redis_password,
            decode_responses=True,
        )

        # 测试连接
        client.ping()
        print("✓ Redis连接成功!")

    except Exception as e:
        print(f"✗ Redis连接失败: {e}")
        sys.exit(1)

    # 获取Redis信息
    print_redis_info(client)

    # 设置基础配置
    configure_redis(client)

    print("\n✓ Redis数据库初始化完成!")


def print_redis_info(client: redis.Redis):
    """打印Redis信息"""

    print("\n--- Redis信息 ---")

    try:
        info = client.info()

        print(f"Redis版本: {info.get('redis_version', 'unknown')}")
        print(f"运行模式: {info.get('redis_mode', 'unknown')}")
        print(f"已用内存: {info.get('used_memory_human', 'unknown')}")
        print(f"连接的客户端数: {info.get('connected_clients', 0)}")
        print(f"数据库键总数: {client.dbsize()}")

    except Exception as e:
        print(f"✗ 获取Redis信息失败: {e}")


def configure_redis(client: redis.Redis):
    """配置Redis"""

    print("\n--- 配置Redis ---")

    try:
        # 设置最大内存策略 (LRU淘汰)
        # client.config_set('maxmemory-policy', 'allkeys-lru')
        # print("✓ 设置内存淘汰策略: allkeys-lru")

        # 启用RDB持久化
        # client.config_set('save', '900 1 300 10 60 10000')
        # print("✓ 配置RDB持久化")

        print("✓ Redis配置完成 (使用docker-compose.yml中的配置)")

    except Exception as e:
        print(f"✗ 配置Redis失败: {e}")


def cleanup_test_data(client: redis.Redis):
    """清理测试数据"""

    print("\n--- 清理测试数据 ---")

    response = input("是否清理所有测试数据? 这将删除所有session:test_*键 (y/n): ").strip().lower()

    if response != 'y':
        print("跳过清理")
        return

    try:
        # 查找所有测试键
        test_keys = []

        cursor = 0
        while True:
            cursor, keys = client.scan(cursor, match='session:test_*', count=100)
            test_keys.extend(keys)

            if cursor == 0:
                break

        if not test_keys:
            print("没有找到测试数据")
            return

        print(f"找到 {len(test_keys)} 个测试键")

        # 删除测试键
        if test_keys:
            client.delete(*test_keys)
            print(f"✓ 成功删除 {len(test_keys)} 个测试键")

    except Exception as e:
        print(f"✗ 清理失败: {e}")


def verify_redis(client: redis.Redis):
    """验证Redis功能"""

    print("\n--- 验证Redis功能 ---")

    try:
        # 测试基本操作
        test_key = 'test:init_script'
        test_value = 'Hello Redis!'

        client.set(test_key, test_value, ex=10)
        retrieved_value = client.get(test_key)

        if retrieved_value == test_value:
            print("✓ SET/GET 操作正常")
        else:
            print("✗ SET/GET 操作异常")

        # 测试Hash操作
        client.hset(test_key + ':hash', mapping={'field1': 'value1', 'field2': 'value2'})
        hash_value = client.hgetall(test_key + ':hash')

        if len(hash_value) == 2:
            print("✓ HSET/HGETALL 操作正常")
        else:
            print("✗ HSET/HGETALL 操作异常")

        # 测试List操作
        client.rpush(test_key + ':list', 'item1', 'item2', 'item3')
        list_length = client.llen(test_key + ':list')

        if list_length == 3:
            print("✓ RPUSH/LLEN 操作正常")
        else:
            print("✗ RPUSH/LLEN 操作异常")

        # 清理测试数据
        client.delete(test_key, test_key + ':hash', test_key + ':list')

    except Exception as e:
        print(f"✗ 验证失败: {e}")


if __name__ == '__main__':
    print("=" * 60)
    print("Redis数据库初始化脚本")
    print("=" * 60)

    init_redis()

    # 可选: 清理测试数据
    # cleanup_test_data(client)
