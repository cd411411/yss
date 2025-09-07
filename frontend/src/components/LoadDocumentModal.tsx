// src/components/LoadDocumentModal.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { loadDocumentForEditing } from '../api/documentApi';
import { findTemplatePathByCause } from '../api/templateApi';

interface Props {
    isOpen: boolean;
    onClose: () => void;
}

export const LoadDocumentModal: React.FC<Props> = ({ isOpen, onClose }) => {
    const navigate = useNavigate();
    const [caseNumber, setCaseNumber] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [isLoading, setIsLoading] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!caseNumber.trim() || !verificationCode.trim()) {
            toast.error('请输入案号和验证码');
            return;
        }
        setIsLoading(true);
        try {
            // (修改) API 调用简化
            const { formData, doc_type, case_cause } = await loadDocumentForEditing({
                case_number: caseNumber,
                verification_code: verificationCode,
            });

            const formPath = await findTemplatePathByCause(doc_type, case_cause);

            toast.success('文书加载成功！即将跳转至编辑页面...');
            onClose();

            navigate(formPath, { state: { loadedFormData: formData } });

        } catch (error) {
            console.error("加载或跳转失败:", error);
        } finally {
            setIsLoading(false);
        }
    };

    // 如果模态框不打开，直接返回null
    if (!isOpen) {
        return null;
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
            {/* 背景遮罩 - 改为淡蓝色半透明 */}
            <div 
                className="absolute inset-0 bg-gradient-to-br from-blue-50/80 to-cyan-100/80 backdrop-blur-sm"
                onClick={onClose}
            ></div>
            
            {/* 模态框内容 */}
            <div className="relative bg-white rounded-2xl shadow-2xl border border-blue-100 w-11/12 max-w-md mx-4">
                {/* 头部 */}
                <div className="flex items-center justify-between p-6 border-b border-blue-100">
                    <div>
                        <h3 className="text-xl font-bold text-blue-800">
                            加载已有文书
                        </h3>
                        <p className="py-2 text-sm text-blue-600">请输入您收到的案号和专属验证码以继续编辑。</p>
                    </div>
                    <button
                        type="button"
                        className="btn btn-sm btn-circle btn-ghost text-blue-600 hover:bg-blue-100"
                        onClick={onClose}
                        disabled={isLoading}
                        aria-label="关闭"
                    >
                        ✕
                    </button>
                </div>

                {/* 表单 */}
                <form onSubmit={handleSubmit} className="p-6 space-y-6">
                    {/* 案号输入 */}
                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text font-medium text-blue-800">案号</span>
                        </label>
                        <input
                            type="text"
                            value={caseNumber}
                            onChange={e => setCaseNumber(e.target.value)}
                            className="input input-bordered w-full border-2 border-blue-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                            placeholder="例如：（2025）湘0101民初123456号"
                            disabled={isLoading}
                            required
                        />
                    </div>

                    {/* 验证码输入 */}
                    <div className="form-control w-full">
                        <label className="label">
                            <span className="label-text font-medium text-blue-800">验证码</span>
                        </label>
                        <input
                            type="text"
                            value={verificationCode}
                            onChange={e => setVerificationCode(e.target.value)}
                            className="input input-bordered w-full border-2 border-blue-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100"
                            placeholder="8位大小写字母+数字"
                            maxLength={8}
                            disabled={isLoading}
                            required
                        />
                        <label className="label">
                            <span className="label-text-alt text-blue-600">请输入保存时生成的8位验证码</span>
                        </label>
                    </div>

                    {/* 操作按钮 */}
                    <div className="flex gap-3 pt-4">
                        <button
                            type="button"
                            className="btn btn-outline border-2 border-blue-300 text-blue-600 hover:bg-blue-50 hover:border-blue-400 hover:text-blue-700 flex-1"
                            onClick={onClose}
                            disabled={isLoading}
                        >
                            取消
                        </button>
                        <button
                            type="submit"
                            className="btn btn-primary bg-gradient-to-r from-blue-400 to-cyan-400 border-0 text-white hover:from-blue-500 hover:to-cyan-500 flex-1 shadow-lg hover:shadow-xl"
                            disabled={isLoading}
                        >
                            {isLoading && (
                                <span className="loading loading-spinner loading-sm"></span>
                            )}
                            {isLoading ? '加载中...' : '加载并编辑'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};