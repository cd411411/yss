// src/layouts/AdminLayout.tsx (最终版，已修正顶栏覆盖问题)

import React, { useEffect, useState } from "react";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { LogOut, Sun, Moon, Monitor, Menu } from "lucide-react";
import { useAuth } from "../contexts/AuthContext";

// AdminSidebar 组件 - 现代淡蓝色设计风格
const AdminSidebar: React.FC = () => {
  const { logout } = useAuth();
  const navigate = useNavigate(); // 添加导航功能

  const [theme, setTheme] = useState(
    () => localStorage.getItem("daisyui-theme") || "system"
  );
  const [isSystemDark, setIsSystemDark] = useState(
    () => window.matchMedia("(prefers-color-scheme: dark)").matches
  );
  const effectiveTheme =
    theme === "system" ? (isSystemDark ? "dark" : "light") : theme;

  useEffect(() => {
    localStorage.setItem("daisyui-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", effectiveTheme);
  }, [effectiveTheme]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (e: MediaQueryListEvent) => setIsSystemDark(e.matches);
    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, []);

  const themes = [
    { name: "亮色", value: "light", icon: <Sun size={16} /> },
    { name: "暗色", value: "dark", icon: <Moon size={16} /> },
    { name: "跟随系统", value: "system", icon: <Monitor size={16} /> },
  ];

  return (
    <aside className="w-64 bg-gradient-to-b from-blue-50 to-cyan-100 text-blue-800 flex flex-col h-full overflow-y-auto shadow-xl border-r border-blue-200">
      {/* 顶部Logo区域 */}
      <div className="p-6 shrink-0 border-b border-blue-200">
        <div 
          className="flex items-center space-x-3 cursor-pointer hover:opacity-80 transition-opacity"
          onClick={() => navigate("/")}
        >
          <div className="w-10 h-10 flex items-center justify-center mr-3">
            <img 
              src="/logo.png" 
              alt="平台Logo" 
              className="w-10 h-10 object-contain"
            />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-700">要素式诉辩状</h1>
            <h2 className="text-sm text-slate-600">管理后台</h2>
          </div>
        </div>
      </div>

      {/* 导航菜单 */}
      <nav className="flex-grow p-4">
        <ul className="space-y-3">
          <li>
            <NavLink
              to="/admin/dashboard"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
              </svg>
              仪表盘
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/admin/pending-cases"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              待立案审查
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/admin/all-cases"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              全部案件管理
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/admin/ai-models"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.663 17h4.673M12 3v1m6.364 1.636l-.707.707M21 12h-1M4 12H3m3.343-5.657l-.707-.707m2.828 9.9a5 5 0 117.072 0l-.548.547A3.374 3.374 0 0014 18.469V19a2 2 0 11-4 0v-.531c0-.895-.356-1.754-.988-2.386l-.548-.547z" />
              </svg>
              AI模型管理
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/admin/rag-models"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              RAG模型管理
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/admin/vector-stores"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 9a2 2 0 00-2 2v6a2 2 0 002 2" />
              </svg>
              向量知识库
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/admin/permanent-cache"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4" />
              </svg>
              缓存管理
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/admin/ai-usage-stats"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              AI使用统计
            </NavLink>
          </li>
          <li>
            <NavLink
              to="/admin/feature-settings"
              className={({ isActive }) =>
                `flex items-center px-4 py-3 rounded-2xl transition-all duration-300 ${
                  isActive
                    ? "bg-gradient-to-r from-blue-400 to-cyan-400 text-white shadow-lg"
                    : "text-blue-700 hover:bg-blue-100 hover:text-blue-800"
                }`
              }
            >
              <svg className="w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.098 2.183-.098 2.906-.725z" />
              </svg>
              功能设置
            </NavLink>
          </li>
        </ul>
      </nav>

      {/* 底部主题切换和退出登录 */}
      <div className="p-4 border-t border-blue-200">
        <div className="dropdown dropdown-top w-full">
          <div
            tabIndex={0}
            role="button"
            className="flex items-center px-4 py-3 text-blue-700 hover:bg-blue-100 hover:text-blue-800 rounded-2xl transition-all duration-300 cursor-pointer"
          >
            {effectiveTheme === "dark" ? <Moon size={16} /> : <Sun size={16} />}
            <span className="ml-3">切换主题</span>
          </div>
          <ul
            tabIndex={0}
            className="dropdown-content z-[1] menu p-2 shadow-lg bg-white rounded-2xl border border-blue-200 w-full"
          >
            {themes.map((t) => (
              <li key={t.value}>
                <a
                  onClick={() => setTheme(t.value)}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl transition-colors ${
                    theme === t.value 
                      ? "bg-blue-100 text-blue-800" 
                      : "text-blue-700 hover:bg-blue-50"
                  }`}
                >
                  {t.icon} {t.name}
                </a>
              </li>
            ))}
          </ul>
        </div>
        <button
          onClick={logout}
          className="flex items-center w-full px-4 py-3 text-blue-700 hover:bg-blue-100 hover:text-blue-800 rounded-2xl transition-all duration-300 mt-3"
        >
          <LogOut size={16} className="mr-3" /> 退出登录
        </button>
      </div>
    </aside>
  );
};

// [重大结构调整] 将 Navbar 移至 Drawer 外部
export const AdminLayout: React.FC = () => {
  const location = useLocation();

  useEffect(() => {
    const drawerCheckbox = document.getElementById(
      "my-drawer"
    ) as HTMLInputElement;
    if (drawerCheckbox && drawerCheckbox.checked) {
      drawerCheckbox.checked = false;
    }
  }, [location]);

  return (
    <div className="flex flex-col h-screen bg-gradient-to-br from-blue-50 to-cyan-50">
      {/* 移动端专属的导航栏，现在是 Drawer 的兄弟元素 */}
      <div className="w-full navbar glass lg:hidden shadow-lg">
        <div className="flex-none">
          <label
            htmlFor="my-drawer"
            aria-label="open sidebar"
            className="btn btn-square btn-ghost text-blue-600 hover:bg-blue-100"
          >
            <Menu size={20} />
          </label>
        </div>
        <div className="flex-1 px-2 mx-2 font-bold text-blue-800">要素式诉辩状管理后台</div>
      </div>

      {/* Drawer 组件现在会占据剩余的垂直空间 */}
      <div className="flex-1 drawer lg:drawer-open">
        <input id="my-drawer" type="checkbox" className="drawer-toggle" />

        {/* 主内容区域，增加 overflow-y-auto 使其可以独立滚动 */}
        <div className="drawer-content flex flex-col overflow-y-auto">
          <main className="flex-1 p-4 sm:p-8">
            <Outlet />
          </main>
        </div>

        <div className="drawer-side">
          <label
            htmlFor="my-drawer"
            aria-label="close sidebar"
            className="drawer-overlay"
          ></label>
          <AdminSidebar />
        </div>
      </div>
    </div>
  );
};
