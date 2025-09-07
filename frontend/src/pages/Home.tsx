// src/pages/Home.tsx

import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { LoadDocumentModal } from '../components/LoadDocumentModal'; 

export const Home: React.FC = () => {
  // state 用于控制模态框的打开和关闭
  const [isLoadModalOpen, setIsLoadModalOpen] = useState(false);

  // 处理加载文书按钮点击
  const handleLoadDocumentClick = () => {
    setIsLoadModalOpen(true);
  };

  return (
    <>
      {/* 现代淡蓝色横幅区域 */}
      <div className="relative overflow-hidden">
        {/* 背景装饰 */}
        <div className="absolute inset-0 bg-gradient-to-br from-blue-50 via-cyan-50 to-sky-50"></div>
        <div className="absolute top-0 left-0 w-72 h-72 bg-blue-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob"></div>
        <div className="absolute top-0 right-0 w-72 h-72 bg-cyan-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-2000"></div>
        <div className="absolute -bottom-8 left-20 w-72 h-72 bg-sky-200 rounded-full mix-blend-multiply filter blur-xl opacity-70 animate-blob animation-delay-4000"></div>
        
        <div className="relative py-20 mt-16 text-center">
          <div className="max-w-5xl mx-auto px-4">
            <h1 className="text-5xl md:text-6xl font-bold mb-8 gradient-text leading-tight">
              要素式诉辩状智能生成平台
            </h1>
            <p className="text-xl md:text-2xl mb-6 text-blue-700 font-medium">
              高效、准确、便捷地创建各类要素式法律文书
            </p>
            <p className="text-lg text-blue-600 mb-10">
              请选择您要创建的文书大类，或加载已有文书进行编辑
            </p>
          </div>
        </div>
      </div>

      {/* 主要功能区域 */}
      <div className="container mx-auto px-4 py-16">
        {/* 功能卡片网格 */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 mb-16">
          {/* 在线立案卡片 */}
          <div className="card hover-lift group">
            <div className="card-body text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-cyan-400 rounded-3xl flex items-center justify-center mx-auto mb-6 transition-all duration-300">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-blue-800 mb-4">上诉状</h3>
              <p className="text-blue-600 mb-8 leading-relaxed">快速创建各类起诉状，支持多种案件类型，智能引导填写流程</p>
              <Link 
                to="/select-type/claim" 
                className="btn btn-lg w-full rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-r from-blue-400 to-cyan-400 text-white hover:from-blue-300 hover:to-cyan-300 border-0"
              >
                填写上诉状
              </Link>
            </div>
          </div>

          {/* 文书制作卡片 */}
          <div className="card hover-lift group">
            <div className="card-body text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-cyan-400 to-sky-400 rounded-3xl flex items-center justify-center mx-auto mb-6 transition-all duration-300">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
              </div>
              <h3 className="text-2xl font-bold text-cyan-800 mb-4">答辩状</h3>
              <p className="text-cyan-600 mb-8 leading-relaxed">专业答辩状制作，智能分析案情要点，提供法律建议</p>
              <Link 
                to="/select-type/defense" 
                className="btn btn-lg w-full rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-r from-cyan-400 to-sky-400 text-white hover:from-cyan-300 hover:to-sky-300 border-0"
              >
                填写答辩状
              </Link>
            </div>
          </div>

          {/* 诉讼工具卡片 */}
          <div className="card hover-lift group">
            <div className="card-body text-center p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-sky-400 to-blue-400 rounded-3xl flex items-center justify-center mx-auto mb-6 transition-all duration-300">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-sky-800 mb-4">申请书</h3>
              <p className="text-sky-600 mb-8 leading-relaxed">各类申请书模板，满足不同诉讼需求，提供专业指导</p>
              <Link 
                to="/select-type/application" 
                className="btn btn-lg w-full rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-r from-sky-400 to-blue-400 text-white hover:from-sky-300 hover:to-blue-300 border-0"
              >
                填写申请书
              </Link>
            </div>
          </div>
        </div>

        {/* 现代分割线 */}
        <div className="flex items-center justify-center mb-16">
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-blue-300 to-transparent"></div>
          <div className="px-8">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-cyan-400 rounded-full flex items-center justify-center">
              <span className="text-white text-xl font-bold">或</span>
            </div>
          </div>
          <div className="flex-1 h-px bg-gradient-to-r from-transparent via-blue-300 to-transparent"></div>
        </div>

        {/* 加载已有文书区域 */}
        <div className="text-center">
          <div className="card gradient-border max-w-2xl mx-auto hover-lift">
            <div className="card-body p-8">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-cyan-400 rounded-3xl flex items-center justify-center mx-auto mb-6">
                <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M9 19l3 3m0 0l3-3m-3 3V10" />
                </svg>
              </div>
              <h3 className="text-2xl font-bold text-blue-800 mb-4">加载已有文书</h3>
              <p className="text-blue-600 mb-8 leading-relaxed">通过案号及验证码继续编辑已有文书，支持断点续写</p>
              <button 
                onClick={handleLoadDocumentClick}
                className="btn btn-outline btn-lg border-2 border-blue-400 text-blue-600 hover:bg-blue-400 hover:text-white hover:border-blue-400 transition-all duration-300 rounded-2xl px-8 shadow-lg hover:shadow-xl relative z-10 cursor-pointer"
                style={{ position: 'relative', zIndex: 10 }}
              >
                加载文书
              </button>
            </div>
          </div>
        </div>
      </div>
      
      <LoadDocumentModal 
        isOpen={isLoadModalOpen}
        onClose={() => setIsLoadModalOpen(false)}
      />
    </>
  );
};