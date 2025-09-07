# app/services/cache_service.py
import random
import time
from typing import Dict, Optional, Any, Callable, Awaitable
import orjson as json
import hashlib
from ..database import get_redis_client
from functools import wraps
from .. import database

redis_client = get_redis_client()

# 限时缓存 (LLM的回答)
async def get_llm_cache(cache_key: str) -> Optional[Any]:
    try:
        cached_result = await redis_client.get(cache_key)
        return json.loads(cached_result) if cached_result else None
    except Exception as e:
        print(f"Redis GET error for key '{cache_key}': {e}")
        return None

async def set_llm_cache(cache_key: str, data: Any, expire_seconds: int = 3600):
    try:
        await redis_client.set(cache_key, json.dumps(data), ex=expire_seconds)
    except Exception as e:
        print(f"Redis SET error for key '{cache_key}': {e}")

def create_rag_cache_key(question: str, context: str) -> str:
    """为 RAG 查询创建一个唯一的缓存键"""
    hasher = hashlib.sha256()
    hasher.update(question.encode())
    hasher.update(context.encode())
    return f"rag_cache:{hasher.hexdigest()}"

# --- 缓存键生成 ---
def create_cache_key(prefix: str, *args: Any, **kwargs: Any) -> str:
    """
    根据函数名、参数和关键字参数创建一个唯一的、可复现的缓存键。
    """
    hasher = hashlib.sha256()
    # 将前缀、所有位置参数和关键字参数的稳定JSON表示形式进行哈希
    payload = {
        "args": args,
        "kwargs": sorted(kwargs.items()) # 排序以确保 kwargs 顺序不影响哈希
    }
    hasher.update(json.dumps(payload))
    return f"{prefix}:{hasher.hexdigest()}"

# --- 缓存装饰器 ---
def llm_caching(prefix: str, expire_seconds: int = 3600 * 24):
    """
    一个通用的异步函数装饰器，用于缓存LLM调用的结果。
    它会自动检查 "llm_cache" 功能开关。
    """
    def decorator(func: Callable[..., Awaitable[Any]]):
        @wraps(func)
        async def wrapper(*args: Any, **kwargs: Any):
            # 1. 从函数参数中找到 db session
            db_session = None
            db_arg_index = -1
            
            for i, arg in enumerate(args):
                if isinstance(arg, database.AsyncSession):
                    db_session = arg
                    db_arg_index = i
                    break
            
            if not db_session and 'db' in kwargs:
                db_session = kwargs['db']

            if not db_session:
                # 如果找不到 db session，则直接调用原函数，不使用缓存
                print("Warning: DB session not found in arguments, skipping cache.")
                return await func(*args, **kwargs)

            # 2. 检查功能开关是否开启
            cache_flag = await database.get_feature_flag_by_key(db_session, "llm_cache")
            if not cache_flag or not cache_flag.is_enabled:
                # 如果开关关闭，直接调用原函数
                return await func(*args, **kwargs)

            # --- START OF FIX ---
            # 3. 创建用于生成缓存键的参数副本，并从中移除不可序列化的 db_session
            
            args_for_cache = list(args)
            kwargs_for_cache = kwargs.copy()

            if db_arg_index != -1:
                # 如果 db_session 在位置参数中，则移除它
                args_for_cache.pop(db_arg_index)
            elif 'db' in kwargs_for_cache:
                # 如果 db_session 在关键字参数中，则移除它
                del kwargs_for_cache['db']
            
            # 使用过滤后的参数生成缓存键
            redis_client = database.get_redis_client()
            cache_key = create_cache_key(prefix, *args_for_cache, **kwargs_for_cache)
            # --- END OF FIX ---
            
            try:
                cached_result = await redis_client.get(cache_key)
                if cached_result:
                    print(f"CACHE HIT for '{prefix}'. Key: {cache_key}")
                    time.sleep(random.uniform(2, 4))
                    return json.loads(cached_result)
            except Exception as e:
                print(f"Redis GET error, skipping cache. Error: {e}")

            # 4. 缓存未命中，执行原函数
            print(f"CACHE MISS for '{prefix}'. Key: {cache_key}")
            result = await func(*args, **kwargs)

            # 5. 将结果存入缓存
            if result is not None:
                try:
                    await redis_client.set(cache_key, json.dumps(result), ex=expire_seconds)
                except Exception as e:
                    print(f"Redis SET error, caching failed. Error: {e}")

            return result
        return wrapper
    return decorator

# --- 永久缓存 (Permanent Cache) ---
PERMANENT_QA_CACHE_KEY = "permanent_qa_cache"

async def get_all_permanent_qa() -> Dict[str, str]:
    """(新增) 获取哈希表中的所有问答对。"""
    try:
        result = await redis_client.hgetall(PERMANENT_QA_CACHE_KEY) # type: ignore
        # 确保返回的是 Dict[str, str] 类型
        if isinstance(result, dict):
            return {str(k): str(v) for k, v in result.items()}
        return {}
    except Exception as e:
        print(f"Redis HGETALL error for key '{PERMANENT_QA_CACHE_KEY}': {e}")
        return {}

async def add_permanent_qa(question: str, answer: str):
    """(修改) 添加或更新一个问答对。"""
    try:
        await redis_client.hset(PERMANENT_QA_CACHE_KEY, key=question, value=answer) # type: ignore
    except Exception as e:
        print(f"Redis HSET error for key '{PERMANENT_QA_CACHE_KEY}': {e}")
        raise e


async def sync_all_qa_to_redis(db: database.AsyncSession):
    """(核心) 将数据库中所有的QA对同步/覆盖到Redis缓存中。"""
    all_qa = await database.get_all_permanent_qa_from_db(db)
    redis_client = database.get_redis_client()
    try:
        # 使用 pipeline 批量操作，效率更高
        pipe = redis_client.pipeline()
        # 1. 先彻底删除旧的缓存
        pipe.delete(PERMANENT_QA_CACHE_KEY)
        # 2. 如果有数据，则一次性写入
        if all_qa:
            qa_map = {qa.question: qa.answer for qa in all_qa}
            pipe.hset(PERMANENT_QA_CACHE_KEY, mapping=qa_map) # type: ignore
        # 3. 执行
        await pipe.execute()
        print(f"Successfully synced {len(all_qa)} QA pairs from DB to Redis.")
    except Exception as e:
        print(f"Redis sync failed: {e}")

async def add_or_update_permanent_qa(db: database.AsyncSession, question: str, answer: str):
    """(核心) 同时写入数据库和Redis，实现写穿透。"""
    # 1. 写入数据库
    await database.add_or_update_permanent_qa_in_db(db, question, answer)
    # 2. 写入Redis
    try:
        redis_client = database.get_redis_client()
        await redis_client.hset(PERMANENT_QA_CACHE_KEY, key=question, value=answer)
    except Exception as e:
        print(f"Redis HSET error after DB update: {e}")
        # 注意：这里可能导致数据不一致，生产环境需要更复杂的补偿机制

async def delete_permanent_qa(db: database.AsyncSession, question: str) -> bool:
    """(核心) 同时从数据库和Redis删除。"""
    # 1. 从数据库删除
    success = await database.delete_permanent_qa_from_db(db, question)
    # 2. 如果数据库删除成功，也从Redis删除
    if success:
        try:
            redis_client = database.get_redis_client()
            await redis_client.hdel(PERMANENT_QA_CACHE_KEY, question)
        except Exception as e:
            print(f"Redis HDEL error after DB delete: {e}")
    return success

async def get_permanent_qa(question: str) -> Optional[str]:
    """(核心) 只从Redis读取，不再回源数据库。"""
    redis_client = database.get_redis_client()
    try:
        # Redis 返回的是 bytes，需要解码
        result = await redis_client.hget(PERMANENT_QA_CACHE_KEY, question)
        return result.decode('utf-8') if result else None
    except Exception as e:
        print(f"Redis HGET error: {e}")
        return None