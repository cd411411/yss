# app/services/legal_analysis_service.py

from typing import List, Dict, Any, Optional
from sqlalchemy.ext.asyncio import AsyncSession
import asyncio

from . import ai_service
from .rag_service import RAGService

class RAGLegalAnalysisService:
    """
    一个专门用于执行多步RAG法律分析的服务。
    """
    def __init__(self, db: AsyncSession):
        self.db = db
        self.rag_service = RAGService(db)

    async def _decompose_document_into_questions(self, document_text: str) -> List[str]:
        """
        步骤1: 使用LLM将法律文书分解为多个独立的子问题。
        """
        print("Step 1: Decomposing document into sub-questions...")
        
        # 为了节约token和提高效率，我们只取文档的前一部分进行问题分解
        text_for_decomposition = document_text[:3000]

        prompt = f"""
        你是一名顶级的诉讼策略分析师。你的任务是阅读以下这份法律文书，并将其拆解成一个JSON数组，其中包含[所有]需要查找具体法律法规来支持的核心事实主张和诉讼请求。
        每个问题都应该是独立的、具体的、可以直接用于法律数据库检索的查询语句。

        [待分析文书]:
        ---
        {text_for_decomposition}
        ---

        **输出格式 (必须严格遵守JSON格式，返回一个字符串数组):**
        输出示例：
        {{
          "questions": [
            "被告违法辞退原告，需支付违法辞退赔偿金。",
            "被告拖欠原告工资，需予以支付。",
            "原告在工作过程中遭受工伤，被告应支付工伤损失。"
          ]
        }}
        """
        try:
            response_json = await ai_service.get_ai_json_response(
                prompt, self.db, model_type="fast", request_source="rag_question_decomposition"
            )
            questions = response_json.get("questions", [])
            if isinstance(questions, list) and all(isinstance(q, str) for q in questions):
                print(f"Successfully decomposed into {len(questions)} questions.")
                return questions
            return []
        except Exception as e:
            print(f"Failed to decompose document into questions: {e}")
            return []

    async def _retrieve_and_aggregate_contexts(self, case_cause: str, questions: List[str], original_document: str) -> str:
        """
        步骤2 & 3: 对所有子问题并行检索，然后聚合和去重上下文。
        """
        print(f"Step 2 & 3: Retrieving contexts for {len(questions)} questions...")
        
        # 将原始文档本身也作为一个查询，以确保覆盖全局上下文
        all_queries = questions + [original_document]

        tasks = [
            self.rag_service.retrieve_and_rerank(case_cause, query)
            for query in all_queries
        ]
        
        list_of_contexts = await asyncio.gather(*tasks)
        
        # 展平并去重
        all_contexts = [context for sublist in list_of_contexts for context in sublist]
        
        # 使用字典来去重，保持顺序
        unique_contexts = list(dict.fromkeys(all_contexts))
        
        print(f"Aggregated {len(unique_contexts)} unique context snippets.")
        return "\n\n".join(unique_contexts)

    async def analyze(self, document_text: str, case_cause: str) -> dict:
        """
        执行完整的RAG增强法律分析流程。
        """
        # 步骤 1
        sub_questions = await self._decompose_document_into_questions(document_text)
        if not sub_questions:
            # 如果问题分解失败，可以只使用原始文档作为查询
            sub_questions = []

        # 步骤 2 & 3
        aggregated_context = await self._retrieve_and_aggregate_contexts(case_cause, sub_questions, document_text)

        # 步骤 4: 综合分析与生成
        print("Step 4: Synthesizing final analysis with aggregated context...")
        
        final_prompt = f"""
        你是一名资深的法律专家，任务是为以下[原始文书]推荐核心的法律法规条款。
        在推荐时，你必须优先参考、引用并解释[检索到的相关法律依据]中的内容。你的回答必须逻辑严谨、条理清晰，并直接关联文书中的具体情节。

        [检索到的相关法律依据]:
        ---
        {aggregated_context if aggregated_context else "无（请根据通用法律知识回答）"}
        ---

        [原始文书]:
        ---
        {document_text}
        ---

        **你的任务 (必须严格遵守JSON格式):**
        请仔细分析上述信息，提供全部与[原始文书]相关的法律法规条款及其适用理由。
        你的理由需要深度结合原始文书的具体事实和诉求，并说明检索到的依据是如何支持你的结论的。
        不需要提及是通过检索数据输出的数据，直接输出结果即可。

        **输出格式:**
        {{
          "analysis": [
            {{
              "regulation": "【第一条相关法律法规，例如：《中华人民共和国民法典》第五百八十五条】",
              "reasoning": "【这里是详细的适用理由。例如：根据《民法典》第五百八十五条关于违约金的规定，由于合同中约定的违约金标准（XX%）过高，依据该法条，被告可以请求法院予以适当减少。】"
            }}
          ]
        }}
        """
        
        final_analysis = await ai_service.get_ai_json_response(
            final_prompt, self.db, model_type="general", request_source="rag_final_legal_analysis"
        )
        
        return final_analysis