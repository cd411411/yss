import React from 'react';
import { Link, useParams } from 'react-router-dom';

const documentTypes = [
  { name: "民事", category: "civil" },
  { name: "刑事", category: "criminal", disabled: true },
  { name: "行政", category: "administrative", disabled: true },
];

const pageTitles: { [key: string]: string } = {
  claim: "起诉状",
  defense: "答辩状",
  application: "申请书"
};

export const DocumentTypeSelection: React.FC = () => {
  const { docType } = useParams<{ docType: string }>();
  const title = pageTitles[docType || ''] || '文书';

  return (
    <div className="container mx-auto p-4 md:p-8">
      <div className="text-center mb-12">
        <h1 className="text-4xl font-bold gradient-text">选择{title}类别</h1>
        <p className="text-lg text-blue-600 mt-2">请选择您的案件所属的法律领域。</p>
      </div>
      
      <div className="flex flex-col justify-center gap-8 md:flex-row md:justify-center md:items-stretch">
        {documentTypes.map((type) => (
          <div 
            key={type.category} 
            className={`card w-80 h-64 bg-white shadow-2xl border-2 transition-all duration-500 flex-shrink-0 mx-auto md:mx-0 ${
              type.disabled 
                ? 'opacity-60 border-gray-200 hover:shadow-lg' 
                : 'border-blue-200 hover:shadow-3xl hover:scale-105 hover:border-blue-300'
            }`}
          >
            <div className="card-body items-center text-center p-8">
              {/* 图标区域 */}
              <div className={`w-20 h-20 rounded-3xl flex items-center justify-center mb-6 transition-all duration-300 ${
                type.disabled 
                  ? 'bg-gradient-to-br from-gray-300 to-gray-400' 
                  : type.category === 'civil'
                    ? 'bg-gradient-to-br from-blue-400 to-cyan-400 hover:from-blue-500 hover:to-cyan-500'
                    : type.category === 'criminal'
                      ? 'bg-gradient-to-br from-red-400 to-pink-400'
                      : 'bg-gradient-to-br from-green-400 to-teal-400'
              }`}>
                {type.category === 'civil' && (
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                  </svg>
                )}
                {type.category === 'criminal' && (
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                )}
                {type.category === 'administrative' && (
                  <svg className="w-10 h-10 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                )}
              </div>
              
              {/* 标题 */}
              <h2 className={`card-title text-3xl mb-4 transition-all duration-300 ${
                type.disabled 
                  ? 'text-gray-500' 
                  : type.category === 'civil'
                    ? 'text-blue-700'
                    : type.category === 'criminal'
                      ? 'text-red-600'
                      : 'text-green-600'
              }`}>
                {type.name}
              </h2>
              
              {/* 描述文字 */}
              <p className={`text-sm mb-6 transition-all duration-300 ${
                type.disabled 
                  ? 'text-gray-400' 
                  : 'text-blue-600'
              }`}>
                {type.category === 'civil' && '处理民事纠纷案件，包括合同、侵权、婚姻家庭等'}
                {type.category === 'criminal' && '处理刑事案件，维护社会秩序和公共安全'}
                {type.category === 'administrative' && '处理行政争议，监督行政机关依法行政'}
              </p>
              
              {/* 按钮 */}
              <div className="card-actions mt-auto">
                <Link 
                  to={type.disabled ? '#' : `/select-template/${docType}/${type.category}`} 
                  className={`btn btn-lg px-8 rounded-2xl font-medium transition-all duration-300 ${
                    type.disabled 
                      ? 'btn-disabled bg-gray-200 text-gray-500 border-0' 
                      : type.category === 'civil'
                        ? 'bg-gradient-to-r from-blue-400 to-cyan-400 hover:from-blue-500 hover:to-cyan-500 text-white border-0 shadow-lg hover:shadow-xl'
                        : type.category === 'criminal'
                          ? 'bg-gradient-to-r from-red-400 to-pink-400 hover:from-red-500 hover:to-pink-500 text-white border-0 shadow-lg hover:shadow-xl'
                          : 'bg-gradient-to-r from-green-400 to-teal-400 hover:from-green-500 hover:to-teal-500 text-white border-0 shadow-lg hover:shadow-xl'
                  }`}
                >
                  {type.disabled ? '敬请期待' : '选择'}
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};