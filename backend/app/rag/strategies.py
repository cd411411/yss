# app/rag/strategies.py

from abc import ABC, abstractmethod
from typing import List, Dict, Any, Optional
import chromadb
from ..config.config import settings
import uuid
import hashlib
import orjson as json
from qdrant_client import QdrantClient, models
from qdrant_client.http.models import Distance, VectorParams, PointStruct

# --- 辅助函数 (不变) ---
def _sanitize_collection_name(name: str) -> str:
    """将任意字符串转换为向量数据库兼容的集合名称。"""
    hasher = hashlib.md5()
    hasher.update(name.encode("utf-8"))
    hash_str = hasher.hexdigest()
    return f"cc_{hash_str}"

# --- 抽象基类 / 接口定义 ---
class VectorStoreStrategy(ABC):
    """
    (已修复) 向量存储策略抽象基类，所有方法都是纯粹的抽象方法。
    """
    @abstractmethod
    async def add_documents(
        self, case_cause: str, group_id: int, source_filename: str,
        contents: List[Dict[str, Any]], embeddings: List[List[float]], strategy: str
    ) -> None:
        pass

    @abstractmethod
    async def similarity_search(
        self, case_cause: str, query_embedding: List[float], top_k: int
    ) -> List[Dict[str, Any]]:
        pass

    @abstractmethod
    async def delete_store(self, case_cause: str) -> None:
        pass

    @abstractmethod
    async def delete_documents_by_group(self, case_cause: str, group_id: int) -> None:
        pass

# --- ChromaDB (文件后端) 策略实现 ---
class ChromaVectorStore(VectorStoreStrategy):
    """(已修复) ChromaDB向量存储实现，恢复了正确的单例模式。"""
    _instance: Optional["ChromaVectorStore"] = None

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super(ChromaVectorStore, cls).__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self, path: str = "./chroma_db"):
        if getattr(self, '_initialized', False): return
        self.client = chromadb.PersistentClient(path=path)
        self._initialized = True
        print(f"ChromaDB client initialized at path: {path}")

    async def add_documents(
        self, case_cause: str, group_id: int, source_filename: str,
        contents: List[Dict[str, Any]], embeddings: List[List[float]], strategy: str
    ) -> None:
        collection_name = _sanitize_collection_name(case_cause)
        collection = self.client.get_or_create_collection(name=collection_name)

        if not embeddings: return

        ids = [str(uuid.uuid4()) for _ in contents]
        
        metadatas: List[Dict[str, Any]] = [
            {"source": source_filename, "group_id": group_id, "content_type": strategy}
            for _ in contents
        ]
        documents_str = [json.dumps(content).decode("utf-8") for content in contents]
        
        collection.add(
            ids=ids,
            embeddings=embeddings,
            metadatas=metadatas,
            documents=documents_str
        )
        print(f"Added {len(contents)} documents to Chroma collection: {collection_name} (for case cause: {case_cause})")

    async def similarity_search(
        self, case_cause: str, query_embedding: List[float], top_k: int
    ) -> List[Dict[str, Any]]:
        collection_name = _sanitize_collection_name(case_cause)
        try:
            collection = self.client.get_collection(name=collection_name)
        except ValueError:
            print(f"Chroma collection '{collection_name}' (for case cause: '{case_cause}') not found.")
            return []

        results = collection.query(
            query_embeddings=[query_embedding],
            n_results=top_k,
            include=["metadatas", "documents"],
        )
        output = []
        if results and results.get("documents") and results["metadatas"]:
            docs = results["documents"][0]
            metas = results["metadatas"][0]
            for doc_str, meta in zip(docs, metas):
                output.append({"content": doc_str, "metadata": meta})
        return output

    async def delete_store(self, case_cause: str) -> None:
        collection_name = _sanitize_collection_name(case_cause)
        try:
            self.client.delete_collection(name=collection_name)
            print(f"Deleted Chroma collection: {collection_name} (for case cause: {case_cause})")
        except ValueError:
            print(f"Attempted to delete non-existent Chroma collection: {collection_name}")

    async def delete_documents_by_group(self, case_cause: str, group_id: int) -> None:
        collection_name = _sanitize_collection_name(case_cause)
        try:
            collection = self.client.get_collection(name=collection_name)
            collection.delete(where={"group_id": group_id})
            print(f"Deleted documents from Chroma collection '{collection_name}' for group_id {group_id}")
        except ValueError:
            print(f"Collection '{collection_name}' not found for deletion.")

# --- Qdrant 策略实现 ---
class QdrantVectorStore(VectorStoreStrategy):
    """(已修复) Qdrant向量存储实现，恢复了正确的单例模式。"""
    _instance: Optional["QdrantVectorStore"] = None

    def __new__(cls, *args, **kwargs):
        if cls._instance is None:
            cls._instance = super(QdrantVectorStore, cls).__new__(cls)
            cls._instance._initialized = False
        return cls._instance

    def __init__(self, host: str = "localhost", port: int = 6333):
        if getattr(self, '_initialized', False): return
        self.client = QdrantClient(host=host, port=port, timeout=30)
        self._initialized = True
        print(f"Qdrant client initialized, connected to {host}:{port}")

    async def add_documents(
        self, case_cause: str, group_id: int, source_filename: str,
        contents: List[Dict[str, Any]], embeddings: List[List[float]], strategy: str
    ) -> None:
        collection_name = _sanitize_collection_name(case_cause)
        if not embeddings: return
        vector_dim = len(embeddings[0])

        try:
            self.client.create_collection(
                collection_name=collection_name,
                vectors_config=VectorParams(size=vector_dim, distance=Distance.COSINE),
            )
            print(f"Qdrant collection '{collection_name}' created with dimension {vector_dim}.")
        except Exception as e:
            if "already exists" in str(e).lower() or "status_code=409" in str(e).lower():
                print(f"Qdrant collection '{collection_name}' already exists. Proceeding.")
            else:
                print(f"An unexpected error occurred while creating Qdrant collection: {e}")
                raise e

        points = [
            PointStruct(
                id=str(uuid.uuid4()),
                vector=embedding,
                payload={
                    "source": source_filename, "group_id": group_id, "content_type": strategy,
                    "content": json.dumps(content).decode("utf-8"),
                }
            ) for content, embedding in zip(contents, embeddings)
        ]
        self.client.upsert(collection_name=collection_name, points=points, wait=True)
        print(f"Upserted {len(points)} points to Qdrant collection: {collection_name}")

    async def similarity_search(
        self, case_cause: str, query_embedding: List[float], top_k: int
    ) -> List[Dict[str, Any]]:
        collection_name = _sanitize_collection_name(case_cause)
        try:
            search_result = self.client.search(
                collection_name=collection_name,
                query_vector=query_embedding,
                limit=top_k,
                with_payload=True,
            )
            output = []
            for hit in search_result:
                payload = hit.payload or {}
                output.append({
                    "content": payload.get("content"),
                    "metadata": {
                        "source": payload.get("source"),
                        "group_id": payload.get("group_id"),
                        "content_type": payload.get("content_type"),
                        "score": hit.score,
                    },
                })
            return output
        except Exception as e:
            print(f"Qdrant search failed for collection '{collection_name}'. It might not exist. Error: {e}")
            return []

    async def delete_store(self, case_cause: str) -> None:
        collection_name = _sanitize_collection_name(case_cause)
        self.client.delete_collection(collection_name=collection_name)
        print(f"Deleted Qdrant collection: {collection_name}")

    async def delete_documents_by_group(self, case_cause: str, group_id: int) -> None:
        collection_name = _sanitize_collection_name(case_cause)
        print(f"Deleting points from Qdrant collection '{collection_name}' for group_id {group_id}...")
        try:
            self.client.delete(
                collection_name=collection_name,
                points_selector=models.FilterSelector(
                    filter=models.Filter(
                        must=[
                            models.FieldCondition(
                                key="group_id",
                                match=models.MatchValue(value=group_id)
                            )
                        ]
                    )
                ),
                wait=True
            )
            print("Deletion successful.")
        except Exception as e:
             # 如果 collection 不存在，删除操作可能会失败，这是正常的，静默处理
            print(f"Could not delete points for group {group_id} from {collection_name} (collection might not exist): {e}")