// src/pages/admin/PermanentCachePage.tsx

import React, { useState, useMemo, useRef, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useForm, type SubmitHandler } from "react-hook-form";
import toast from "react-hot-toast";
// (核心修复) 导入缺失的函数
import {
  fetchPermanentCache,
  addOrUpdatePermanentCache,
  deletePermanentCache,
  importPermanentCache,
  exportPermanentCache,
} from "../../api/adminApi";
import type { QAPair } from "../../api/adminApi";
import { Upload, Download, Search, Trash2, Edit } from "lucide-react";
import { ConfirmModal } from "../../components/ConfirmModal";
import { useDebounce } from "../../hooks/useDebounce";
import { Pagination } from "../../components/Pagination";

const ITEMS_PER_PAGE = 10;

interface FormValues {
  question: string;
  answer: string;
}

export const PermanentCachePage: React.FC = () => {
  const queryClient = useQueryClient();
  const { register, handleSubmit, reset, setValue } = useForm<FormValues>();
  const [editingQuestion, setEditingQuestion] = useState<string | null>(null);
  const [deletingQA, setDeletingQA] = useState<QAPair | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const debouncedSearch = useDebounce(searchTerm, 300);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const { data: qaPairs = [], isLoading } = useQuery<QAPair[]>({
    queryKey: ["permanentCache"],
    queryFn: fetchPermanentCache,
  });

  const mutationOptions = {
    onSuccess: () =>
      queryClient.invalidateQueries({ queryKey: ["permanentCache"] }),
    onError: (err: any) =>
      toast.error(`操作失败: ${err.response?.data?.detail || err.message}`),
  };

  // (核心修复) 修复 importMutation 的类型和语法
  const importMutation = useMutation<
    { message: string }, // onSuccess data 的类型
    Error, // onError error 的类型
    File // mutate 函数接收的变量类型
  >({
    mutationFn: importPermanentCache,
    onSuccess: (data) => {
      toast.success(data.message);
      queryClient.invalidateQueries({ queryKey: ["permanentCache"] });
    },
    onError: (err) => toast.error(`导入失败: ${err.message}`),
  });

  // (核心修复) 使用 filteredPairs 渲染表格
  const filteredPairs = useMemo(() => {
    if (!debouncedSearch) return qaPairs;
    const lowerSearch = debouncedSearch.toLowerCase();
    return qaPairs.filter(
      (qa) =>
        qa.question.toLowerCase().includes(lowerSearch) ||
        qa.answer.toLowerCase().includes(lowerSearch)
    );
  }, [qaPairs, debouncedSearch]);

  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch]);

  const paginatedPairs = useMemo(() => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredPairs.slice(startIndex, startIndex + ITEMS_PER_PAGE);
  }, [filteredPairs, currentPage]);

  const totalPages = Math.ceil(filteredPairs.length / ITEMS_PER_PAGE);

  const handleFileImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      importMutation.mutate(file);
    }
  };

  const addOrUpdateMutation = useMutation({
    mutationFn: addOrUpdatePermanentCache,
    ...mutationOptions,
    onSuccess: () => {
      toast.success(editingQuestion ? "缓存更新成功！" : "缓存添加成功！");
      reset({ question: "", answer: "" });
      setEditingQuestion(null);
      mutationOptions.onSuccess();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deletePermanentCache,
    ...mutationOptions,
    onSuccess: () => {
      toast.success("缓存已删除！");
      setDeletingQA(null);
      mutationOptions.onSuccess();
    },
  });

  const onSubmit: SubmitHandler<FormValues> = (data) => {
    addOrUpdateMutation.mutate(data);
  };

  const handleEdit = (qa: QAPair) => {
    setEditingQuestion(qa.question);
    setValue("question", qa.question);
    setValue("answer", qa.answer);
    window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingQuestion(null);
    reset({ question: "", answer: "" });
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold">永久缓存管理 (高优先级问答)</h1>
        <p className="text-base-content/70 mt-2">
          在此处添加的问答对将作为最高优先级答案。当用户的提问与这里的"问题"完全匹配时，系统将直接返回您设定的"答案"，不再调用LLM。
        </p>
      </div>
      <div className="flex justify-between items-center">
        <div className="form-control w-full max-w-xs">
          <label className="input input-bordered flex items-center gap-2">
            <input
              type="text"
              className="grow"
              placeholder="搜索问题或答案..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
            <Search className="w-4 h-4 opacity-70" />
          </label>
        </div>
        <div className="flex gap-2">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileImport}
            accept=".csv"
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn btn-outline"
            disabled={importMutation.isPending}
          >
            <Upload size={16} /> 导入CSV
          </button>
          <button
            onClick={() => exportPermanentCache()}
            className="btn btn-outline"
          >
            <Download size={16} /> 导出CSV
          </button>
        </div>
      </div>
      <div className="card bg-base-100 shadow-xl border">
        <div className="card-body">
          <h2 className="card-title">当前缓存列表</h2>
          <div className="overflow-x-auto">
            <table className="table">
              <thead>
                <tr>
                  <th>问题 (精准匹配)</th>
                  <th>答案</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {isLoading && (
                  <tr>
                    <td colSpan={3} className="text-center">
                      <span className="loading loading-spinner"></span>
                    </td>
                  </tr>
                )}
                {/* 使用 paginatedPairs 渲染 */}
                {paginatedPairs.map((qa) => (
                  <tr key={qa.question} className="hover">
                    <td className="font-semibold w-1/3 align-top">
                      {qa.question}
                    </td>
                    <td className="text-sm opacity-80 w-1/2 whitespace-pre-wrap align-top">
                      {qa.answer}
                    </td>
                    <td className="w-1/6 align-top">
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleEdit(qa)}
                          className="btn btn-xs btn-ghost text-info"
                          title="编辑"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => setDeletingQA(qa)}
                          className="btn btn-xs btn-ghost text-error"
                          title="删除"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {!isLoading && paginatedPairs.length === 0 && (
                  <tr>
                    <td
                      colSpan={3}
                      className="text-center text-base-content/60 h-24"
                    >
                      {searchTerm ? "未找到匹配的缓存" : "暂无永久缓存数据"}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      </div>

      <div className="card bg-base-100 shadow-xl border">
        <div className="card-body">
          <h2 className="card-title">
            {editingQuestion ? "编辑缓存" : "添加新缓存"}
          </h2>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="form-control flex-col flex space-y-2">
              <label className="label">问题 (必须与用户输入完全一致)</label>
              <textarea
                {...register("question", { required: true })}
                placeholder="例如：你好"
                className="textarea textarea-bordered h-24 w-full"
                readOnly={!!editingQuestion}
              />
            </div>
            <div className="orm-control flex-col flex space-y-2">
              <label className="label">标准答案</label>
              <textarea
                {...register("answer", { required: true })}
                placeholder="您好！我是您的AI法律助手..."
                className="textarea textarea-bordered h-24 w-full"
              ></textarea>
            </div>
            <div className="card-actions justify-end">
              {editingQuestion && (
                <button
                  type="button"
                  onClick={cancelEdit}
                  className="btn btn-ghost"
                >
                  取消编辑
                </button>
              )}
              <button
                type="submit"
                className="btn btn-primary"
                disabled={addOrUpdateMutation.isPending}
              >
                {addOrUpdateMutation.isPending && (
                  <span className="loading loading-spinner loading-xs"></span>
                )}
                {editingQuestion ? "更新答案" : "添加到缓存"}
              </button>
            </div>
          </form>
        </div>
      </div>

      <ConfirmModal
        isOpen={!!deletingQA}
        onClose={() => setDeletingQA(null)}
        onConfirm={() => deleteMutation.mutate(deletingQA!.question)}
        title="确认删除"
        isConfirming={deleteMutation.isPending}
      >
        <p>确定要删除这个问题吗？</p>
        <p className="font-semibold mt-2">"{deletingQA?.question}"</p>
      </ConfirmModal>
    </div>
  );
};
