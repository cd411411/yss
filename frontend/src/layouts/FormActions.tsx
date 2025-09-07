import React from 'react';

interface Props {
  isSubmitting: boolean;
  onReset: () => void;
  onSaveDraft: () => void;
  onLoadDraft: () => void;
  onDeleteDraft: () => void;
  hasDraft: boolean;
  showReset: boolean;
  // 新增：预览按钮的处理函数
  onPreview: () => void;
}

export const FormActions: React.FC<Props> = ({ 
  isSubmitting, 
  onReset, 
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  hasDraft,
  showReset,
  onPreview
}) => {
  return (
    <div className="flex flex-col sm:flex-row gap-4 justify-between items-center">
      {/* 左侧：草稿和重置操作 */}
      <div className="flex gap-3">
        <button type="button" onClick={onSaveDraft} className="save-draft-button">保存草稿</button>
        {hasDraft && (
          <>
            <button type="button" onClick={onLoadDraft} className="form-button-small-secondary">载入草稿</button>
            <button type="button" onClick={onDeleteDraft} className="form-button-small-secondary">删除草稿</button>
          </>
        )}
        {showReset && <button type="button" onClick={onReset} className="reset-form-button">重置表单</button>}
      </div>
      
      {/* 右侧：预览按钮 */}
      <button 
        type="button" 
        onClick={onPreview}
        disabled={isSubmitting} 
        className="preview-button"
      >
        {isSubmitting && <span className="loading loading-spinner"></span>}
        {isSubmitting ? '处理中...' : '预览文档'}
      </button>
    </div>
  );
};