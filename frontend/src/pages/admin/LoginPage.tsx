import React, { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../../contexts/AuthContext";
import { useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import { Lock, User, ArrowRight } from "lucide-react";
import type { LoginFormData } from "../../interfaces/base.types";

export const LoginPage: React.FC = () => {
  const { register, handleSubmit, formState: { isSubmitting, errors } } = useForm<LoginFormData>();
  const { login, isAuthenticated, isLoading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from?.pathname || "/admin/dashboard";

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      toast("您已登录，自动跳转到仪表盘。", { icon: "👋" });
      navigate(from, { replace: true });
    }
  }, [isAuthenticated, isLoading, navigate, from]);

  const onSubmit = async (data: LoginFormData) => {
    try {
      await login(data.username, data.password);
      toast.success("登录成功！");
      navigate(from, { replace: true });
    } catch (error: unknown) {
      if (error instanceof Error) {
        toast.error(error.message || "登录失败，请检查用户名和密码");
      } else {
        toast.error("登录失败，请检查用户名和密码");
      }
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="text-center">
          <div className="w-20 h-20 bg-gradient-to-br from-blue-400 to-cyan-400 rounded-3xl flex items-center justify-center mx-auto mb-6">
            <span className="loading loading-spinner loading-lg text-white"></span>
          </div>
          <p className="text-blue-700 font-medium text-lg">加载中...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* 左侧表单区域 */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-8 bg-gradient-to-br from-blue-50 to-cyan-50">
        <div className="w-full max-w-sm">
          <div className="text-center mb-10">
            <div className="bg-gradient-to-br from-blue-400 to-cyan-400 w-16 h-16 rounded-3xl flex items-center justify-center mx-auto mb-6">
              <Lock className="w-8 h-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-blue-800 mb-2">管理系统</h1>
            <p className="text-blue-600 text-sm">请登录您的账户</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            <div className="form-control">
              <label className="label pb-2">
                <span className="label-text text-sm font-medium text-blue-700">用户名</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <User className="h-4 w-4 text-blue-400" />
                </div>
                <input
                  type="text"
                  placeholder="输入用户名"
                  className={`input w-full pl-11 h-12 bg-white/80 backdrop-blur-sm border-2 border-blue-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 rounded-2xl transition-all duration-300 ${
                    errors.username ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : ''
                  }`}
                  {...register("username", { required: "请输入用户名" })}
                />
              </div>
              {errors.username && (
                <span className="text-red-500 text-xs mt-1 ml-1">{errors.username.message as string}</span>
              )}
            </div>

            <div className="form-control">
              <label className="label pb-2">
                <span className="label-text text-sm font-medium text-blue-700">密码</span>
              </label>
              <div className="relative">
                <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                  <Lock className="h-4 w-4 text-blue-400" />
                </div>
                <input
                  type="password"
                  placeholder="输入密码"
                  className={`input w-full pl-11 h-12 bg-white/80 backdrop-blur-sm border-2 border-blue-200 focus:border-blue-400 focus:ring-2 focus:ring-blue-100 rounded-2xl transition-all duration-300 ${
                    errors.password ? 'border-red-300 focus:border-red-400 focus:ring-red-100' : ''
                  }`}
                  {...register("password", { 
                    required: "请输入密码",
                    minLength: {
                      value: 6,
                      message: "密码至少需要6个字符"
                    }
                  })}
                />
              </div>
              {errors.password && (
                <span className="text-red-500 text-xs mt-1 ml-1">{errors.password.message as string}</span>
              )}
            </div>

            <button 
              className="btn w-full h-12 text-white font-medium shadow-lg hover:shadow-xl transition-all duration-300 bg-gradient-to-r from-blue-400 to-cyan-400 hover:from-blue-500 hover:to-cyan-500 border-0 rounded-2xl" 
              disabled={isSubmitting}
              type="submit"
            >
              {isSubmitting ? (
                <>
                  <span className="loading loading-spinner loading-sm"></span>
                  <span>登录中...</span>
                </>
              ) : (
                <>
                  <span>登录</span>
                  <ArrowRight className="w-4 h-4 ml-1" />
                </>
              )}
            </button>
          </form>
        </div>
      </div>

      {/* 右侧展示区域 */}
      <div className="hidden lg:flex w-1/2 bg-gradient-to-br from-blue-600 via-cyan-600 to-sky-600 items-center justify-center relative overflow-hidden">
        {/* 背景装饰 */}
        <div className="absolute inset-0 opacity-20">
          <div className="absolute top-1/4 left-1/4 w-40 h-40 bg-white rounded-full blur-3xl animate-pulse"></div>
          <div className="absolute bottom-1/4 right-1/4 w-32 h-32 bg-cyan-300 rounded-full blur-2xl animate-pulse animation-delay-1000"></div>
          <div className="absolute top-1/2 right-1/3 w-24 h-24 bg-blue-300 rounded-full blur-xl animate-pulse animation-delay-2000"></div>
        </div>
        
        <div className="text-center text-white z-10">
          <div className="mb-8">
            <h2 className="text-5xl font-bold mb-6 bg-gradient-to-r from-white to-blue-100 bg-clip-text text-transparent">
              欢迎回来
            </h2>
            <p className="text-blue-100 text-xl max-w-md mx-auto leading-relaxed">
              要素式诉辨状生成平台管理后台
            </p>
            <div className="mt-8">
              <div className="w-20 h-20 flex items-center justify-center mx-auto">
                <img 
                  src="/logo.png" 
                  alt="平台Logo" 
                  className="w-20 h-20 object-contain"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};