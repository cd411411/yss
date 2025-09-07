# app/api/chat.py

from fastapi import APIRouter, Depends, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from sqlalchemy.ext.asyncio import AsyncSession
from typing import List, Optional
from ..services import cache_service
import orjson
from .. import database
from ..services.rag_service import RAGService
from ..services.ai_service import stream_ai_chat
from ..schemas.document_schemas import ChatMessage

router = APIRouter(prefix="/api/chat", tags=["Chat"])

class RAGQueryRequest(BaseModel):
    history: List[ChatMessage]
    case_cause: Optional[str] = None

@router.post("/rag-stream")
async def rag_chat_stream(
    request: RAGQueryRequest,
    db: AsyncSession = Depends(database.get_db)
):
    """
    处理RAG聊天请求，根据案由从知识库检索上下文，并流式返回答案。
    """
    if not request.history:
        raise HTTPException(status_code=400, detail="聊天记录为空")

    user_query_message = request.history[-1]
    if user_query_message.role != 'user':
        raise HTTPException(status_code=400, detail="最新的消息不是用户消息，请检查输入")

    user_query = user_query_message.content

    # (新增) 检查永久缓存
    permanent_answer = await cache_service.get_permanent_qa(user_query)
    if permanent_answer:
        print(f"PERMANENT CACHE HIT for question: '{user_query[:50]}...'")
        async def stream_permanent_answer():
            # (核心修复) 确保 yield 的是 bytes
            yield b'data: ' + orjson.dumps({'content': permanent_answer}) + b'\n\n'
            yield b'data: ' + orjson.dumps({'done': True}) + b'\n\n'
        return StreamingResponse(stream_permanent_answer(), media_type="text/event-stream")

    # 执行RAG检索
    context_str = ""
    if request.case_cause:
        try:
            rag_service = RAGService(db)
            retrieved_contexts = await rag_service.retrieve_and_rerank(request.case_cause, user_query)
            if retrieved_contexts:
                context_str = "\n\n".join(retrieved_contexts)
        except Exception as e:
            print(f"RAG retrieval failed for case cause '{request.case_cause}': {e}")
    
    # 检查限时缓存
    cache_key = cache_service.create_rag_cache_key(user_query, context_str)
    cached_answer = await cache_service.get_llm_cache(cache_key)

    if cached_answer:
        print(f"CACHE HIT for RAG answer. Key: {cache_key}")
        async def stream_cached_answer():
            # (核心修复) 确保 yield 的是 bytes
            yield b'data: ' + orjson.dumps({'content': cached_answer}) + b'\n\n'
            yield b'data: ' + orjson.dumps({'done': True}) + b'\n\n'
        return StreamingResponse(stream_cached_answer(), media_type="text/event-stream")

    print(f"CACHE MISS for RAG answer. Key: {cache_key}")

    # 构建 Prompt
    system_prompt_content = "你是一名专业的法律AI助理。请根据下面提供的[参考资料]来精准、专业地回答用户的问题。如果[参考资料]中没有相关信息，请根据你自身的法律知识进行回答。回答应清晰、有条理。回复中请不要提及“根据参考资料” “根据数据库” “根据您提供的资料”等知识来源说明。"
    
    if context_str:
        final_user_query = f"[参考资料]:\n---\n{context_str}\n---\n\n[用户问题]:\n{user_query}"
    else:
        final_user_query = user_query

    history_for_api = [
        ChatMessage(role="system", content=system_prompt_content),
        *request.history[:-1],
        ChatMessage(role="user", content=final_user_query),
    ]

    # 调用原始流并包装以实现缓存
    original_stream = stream_ai_chat(history=history_for_api, db=db)
    
    async def caching_stream_wrapper():
        full_response = ""
        # 'original_stream' yields strings, so we name the variable 'chunk_str' for clarity.
        async for chunk_str in original_stream:
            if chunk_str.strip():
                try:
                    # Parse the string to accumulate content for caching.
                    # FIX 1: Removed the erroneous .decode('utf-8') call.
                    json_part = chunk_str.replace('data: ', '').strip()
                    if json_part:
                        data = orjson.loads(json_part)
                        if data.get('content'):
                            full_response += data['content']
                except (orjson.JSONDecodeError, UnicodeDecodeError) as e:
                    # It's better to log parsing errors if they occur.
                    print(f"Could not parse stream chunk: {e}")
                    pass # Ignore non-JSON parts or broken chunks.

            # FIX 2: Encode the string to bytes before yielding it to the client.
            yield chunk_str.encode('utf-8')
        
        # After the stream is complete, save the full response to the cache.
        if full_response.strip():
            await cache_service.set_llm_cache(cache_key, full_response)
            print(f"Cached RAG answer. Key: {cache_key}")     

    return StreamingResponse(caching_stream_wrapper(), media_type="text/event-stream")