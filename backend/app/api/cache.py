# app/api/cache.py

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from typing import List, Dict

from app import database
from sqlalchemy.ext.asyncio import AsyncSession
from ..services import cache_service
from .dependencies import get_current_user
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import StreamingResponse

router = APIRouter(
    prefix="/api/admin/cache", 
    tags=["Admin Cache Management"], 
    dependencies=[Depends(get_current_user)]
)

class QAPair(BaseModel):
    question: str
    answer: str

# 1. 获取所有永久缓存的 QA 对
@router.get("/permanent-qa", response_model=List[QAPair])
async def get_all_permanent_qa(db: AsyncSession = Depends(database.get_db)):
    """获取所有永久缓存的问答对。"""
    try:
        all_qa = await database.get_all_permanent_qa_from_db(db)
        return [{"question": qa.question, "answer": qa.answer} for qa in all_qa]
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 2. 添加或更新一个 QA 对
@router.post("/permanent-qa", response_model=QAPair)
async def add_or_update_permanent_qa(qa_pair: QAPair,db: AsyncSession = Depends(database.get_db)):
    """添加或更新一个永久缓存的问答对。"""
    try:
        await cache_service.add_or_update_permanent_qa(db, qa_pair.question, qa_pair.answer)
        return qa_pair
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

# 3. 删除一个 QA 对
class QADeleteRequest(BaseModel):
    question: str

@router.delete("/permanent-qa", status_code=204)
async def delete_permanent_qa(request: QADeleteRequest,db: AsyncSession = Depends(database.get_db)):
    """根据问题删除一个永久缓存的问答对。"""
    try:
        success = await cache_service.delete_permanent_qa(db, request.question)
        if not success:
            raise HTTPException(status_code=404, detail="Question not found in database.")
        return
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/permanent-qa/export")
async def export_permanent_qa_as_csv(db: AsyncSession = Depends(database.get_db)):
    """将所有永久缓存的QA对导出为CSV文件。"""
    import io
    import csv
    
    all_qa = await database.get_all_permanent_qa_from_db(db)
    
    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(['question', 'answer']) # 写入表头
    for qa in all_qa:
        writer.writerow([qa.question, qa.answer])
    
    output.seek(0)
    
    return StreamingResponse(
        iter([output.read()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment;filename=permanent_qa_export.csv"}
    )

@router.post("/permanent-qa/import")
async def import_permanent_qa_from_csv(
    file: UploadFile = File(...),
    db: AsyncSession = Depends(database.get_db)
):
    """从CSV文件批量导入QA对，会覆盖已有的问题。"""
    if file.content_type != 'text/csv':
        raise HTTPException(status_code=400, detail="File must be a CSV.")
    
    import io
    import csv
    
    content = await file.read()
    stream = io.StringIO(content.decode("utf-8"))
    reader = csv.DictReader(stream)
    
    imported_count = 0
    for row in reader:
        question = row.get('question')
        answer = row.get('answer')
        if question and answer:
            await cache_service.add_or_update_permanent_qa(db, question, answer)
            imported_count += 1
            
    return {"message": f"Successfully imported/updated {imported_count} QA pairs."}