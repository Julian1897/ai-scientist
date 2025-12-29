"""
Qdrant向量数据库初始化脚本
用于创建Collection和索引
"""

import os
import sys
from qdrant_client import QdrantClient
from qdrant_client.models import (
    Distance,
    VectorParams,
    PayloadSchemaType,
)


def init_qdrant():
    """初始化Qdrant数据库"""

    # 连接到Qdrant
    qdrant_url = os.getenv('QDRANT_URL', 'http://localhost:6333')
    qdrant_api_key = os.getenv('QDRANT_API_KEY')

    print(f"正在连接到Qdrant: {qdrant_url}")

    try:
        client = QdrantClient(
            url=qdrant_url,
            api_key=qdrant_api_key,
        )

        # 测试连接
        collections = client.get_collections()
        print(f"✓ Qdrant连接成功! 现有集合数: {len(collections.collections)}")

    except Exception as e:
        print(f"✗ Qdrant连接失败: {e}")
        sys.exit(1)

    # Collection配置
    collections_config = [
        {
            'name': 'successful_trajectories',
            'description': '存储成功的研究轨迹',
            'indexes': ['domain', 'quality_score', 'timestamp'],
        },
        {
            'name': 'code_templates',
            'description': '存储可复用的代码模板',
            'indexes': ['domain', 'language', 'success_rate', 'usage_count'],
        },
        {
            'name': 'paper_templates',
            'description': '存储论文写作模板',
            'indexes': ['domain', 'paper_type'],
        },
        {
            'name': 'research_patterns',
            'description': '存储研究范式',
            'indexes': ['domain', 'pattern_type'],
        },
    ]

    # 创建Collections
    for config in collections_config:
        create_collection(client, config)

    print("\n✓ Qdrant数据库初始化完成!")


def create_collection(client: QdrantClient, config: dict):
    """创建Collection和索引"""

    collection_name = config['name']
    description = config['description']
    indexes = config['indexes']

    print(f"\n--- 处理Collection: {collection_name} ---")
    print(f"描述: {description}")

    # 检查Collection是否已存在
    try:
        collection_info = client.get_collection(collection_name)
        print(f"✓ Collection '{collection_name}' 已存在 (点数: {collection_info.points_count})")

        # 如果存在,询问是否重新创建
        recreate = input(f"是否重新创建 '{collection_name}'? (y/n): ").strip().lower()
        if recreate == 'y':
            client.delete_collection(collection_name)
            print(f"✓ 已删除旧的Collection: {collection_name}")
        else:
            print(f"跳过 '{collection_name}'")
            return

    except Exception:
        print(f"Collection '{collection_name}' 不存在,准备创建...")

    # 创建Collection
    try:
        client.create_collection(
            collection_name=collection_name,
            vectors_config=VectorParams(
                size=1536,  # OpenAI text-embedding-3-small维度
                distance=Distance.COSINE,
            ),
        )
        print(f"✓ 成功创建Collection: {collection_name}")

    except Exception as e:
        print(f"✗ 创建Collection失败: {e}")
        return

    # 创建索引
    print(f"正在为 '{collection_name}' 创建索引...")

    for field_name in indexes:
        try:
            # 根据字段名推断类型
            if field_name in ['domain', 'language', 'paper_type', 'pattern_type']:
                field_type = PayloadSchemaType.KEYWORD
            elif field_name in ['quality_score', 'success_rate']:
                field_type = PayloadSchemaType.FLOAT
            elif field_name in ['timestamp', 'usage_count']:
                field_type = PayloadSchemaType.INTEGER
            else:
                field_type = PayloadSchemaType.KEYWORD

            client.create_payload_index(
                collection_name=collection_name,
                field_name=field_name,
                field_schema=field_type,
            )
            print(f"  ✓ 创建索引: {field_name} ({field_type})")

        except Exception as e:
            print(f"  ✗ 创建索引失败 ({field_name}): {e}")


def verify_collections(client: QdrantClient):
    """验证Collection创建"""

    print("\n--- 验证Collections ---")

    try:
        collections = client.get_collections()

        for collection in collections.collections:
            info = client.get_collection(collection.name)
            print(f"✓ {collection.name}: {info.points_count} 个点")

    except Exception as e:
        print(f"✗ 验证失败: {e}")


if __name__ == '__main__':
    print("=" * 60)
    print("Qdrant向量数据库初始化脚本")
    print("=" * 60)

    init_qdrant()
