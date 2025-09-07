import React, { useState, useEffect } from "react";
import { Link, Outlet, useLocation } from "react-router-dom";

// Header 组件 - 现代淡蓝色设计风格
const Header: React.FC = () => {
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const savedTheme =
      (localStorage.getItem("theme") as "light" | "dark") || "light";
    setTheme(savedTheme);
    document.documentElement.setAttribute("data-theme", savedTheme);
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === "light" ? "dark" : "light";
    setTheme(newTheme);
    localStorage.setItem("theme", newTheme);
    document.documentElement.setAttribute("data-theme", newTheme);
  };

  return (
    <header className="navbar glass fixed top-0 left-0 right-0 z-50">
      <div className="navbar-start">
        <Link
          to="/"
          className="btn btn-ghost text-xl font-bold hover:bg-blue-50 hover:text-blue-600 transition-all duration-300 rounded-2xl px-6"
        >
          {/* 现代图标设计 */}
          <div className="w-10 h-10 flex items-center justify-center mr-3">
            <img 
              src="/logo.png" 
              alt="平台Logo" 
              className="w-10 h-10 object-contain"
            />
          </div>
          <span className="text-slate-700 font-bold">要素式诉辩状智能生成平台</span>
        </Link>
      </div>

      <div className="navbar-center">
        <img 
          src="/banner.png" 
          alt="Banner" 
          className="max-h-12 w-auto object-contain"
          style={{ maxWidth: 'none', height: 'auto' }}
        />
      </div>

      <div className="navbar-end">
        <button
          onClick={toggleTheme}
          className="btn bg-gradient-to-br from-blue-400 to-cyan-400 text-white hover:from-blue-500 hover:to-cyan-500 transition-all duration-300 rounded-full w-12 h-12 p-0"
          aria-label="切换主题"
        >
          {theme === "light" ? (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
              />
            </svg>
          ) : (
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="h-5 w-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
          )}
        </button>
      </div>
    </header>
  );
};

// 修改 Footer 组件，添加模态框功能
const Footer: React.FC = () => {
  const [isModalOpen, setIsModalOpen] = useState(false);

  const openModal = () => setIsModalOpen(true);
  const closeModal = () => setIsModalOpen(false);

  return (
    <>
      <footer className="bg-base-200 text-base-content flex-shrink-0 py-1 px-4">
        <div className="flex items-center justify-center gap-1">
          <p className="text-xs">
            版权所有 © {new Date().getFullYear()} -{" "}
            <button 
              onClick={openModal}
              className="link link-primary no-underline hover:underline"
            >
              王立夫法官工作室
            </button>{" "}
            - 湖南省长沙市中级人民法院
          </p>
        </div>
      </footer>

      {/* 作者和工具介绍模态框 */}
      {isModalOpen && (
        <div className="modal modal-open">
          <div className="modal-box max-w-2xl">
            <h3 className="font-bold text-lg mb-4">关于作者和工具</h3>
            
            <div className="space-y-4">
              <div>
                <h4 className="font-bold text-md mb-2">王立夫法官工作室</h4>
                <p className="text-sm">
                  致敬每一位热爱审判的人！
                </p>
              </div>
              
              <div>
                <h4 className="font-bold text-md mb-2">要素式诉辩状智能生成平台</h4>
                <p className="text-sm">
                  本平台是一个智能化法律文书生成工具，旨在帮助法律工作者快速、准确地生成各类诉辩状文书。
                  通过要素提取、逻辑分析和智能填充等技术，大幅提高文书撰写效率，
                  减少重复性工作，让法律工作者能够更专注于案件核心问题的分析和处理。
                </p>
              </div>
              
              <div>
                <h4 className="font-bold text-md mb-2">平台特点</h4>
                <ul className="list-disc list-inside text-sm space-y-1">
                  <li>基于案件要素的智能问答系统</li>
                  <li>自动化生成符合法律规范的文书</li>
                  <li>支持AI辅助分析和建议</li>
                  <li>模板化设计，易于扩展和维护</li>
                  <li>界面友好，操作简便</li>
                </ul>
              </div>
              <div className="pt-4">
                <h4 className="font-bold text-md mb-2">疑问或建议？</h4>
                <p className="text-sm mb-2">如您在使用本工具时有任何疑问或建议，请及时联系我。</p>
                <div className="flex items-center mb-1">
                  <span className="text-sm font-medium mr-2">邮箱:</span>
                  <a 
                    href="mailto:75313513@qq.com" 
                    className="text-sm link link-primary no-underline hover:underline"
                  >
                    75313513@qq.com
                  </a>
                </div>
                <div className="flex items-center">
                  <span className="text-sm font-medium mr-2">微信:</span>
                  <span className="text-sm">sym960823</span>
                </div>
              </div>
            </div>

            <div className="modal-action">
              <button onClick={closeModal} className="btn btn-primary">
                关闭
              </button>
            </div>
          </div>
          <div className="modal-backdrop" onClick={closeModal}></div>
        </div>
      )}
    </>
  );
};

/**
 * 判断当前路径是否是需要整页滚动的模板选择页面
 * 匹配 /select-template/param1/param2 格式的路径
 * @param pathname - window.location.pathname
 * @returns boolean
 */
const isSelectTemplatePage = (pathname: string): boolean => {
  const regex = /^\/select-template\/[^/]+\/[^/]+$/;
  return regex.test(pathname);
};

export const MainLayout: React.FC = () => {
  const location = useLocation();
  // 根据当前路径判断是否允许整页滚动
  const allowPageScroll = isSelectTemplatePage(location.pathname);

  if (allowPageScroll) {
    // 【允许整页滚动】的布局, 适用于 /select-template/xxx/yyy 页面
    // min-h-screen 保证内容不足一屏时，Footer也能置底
    // flex-1 让 main 区域自动伸展，将 Footer 推向底部
    // 当内容超出一屏时，整个页面会产生滚动条
    return (
      <div className="min-h-screen flex flex-col bg-base-100">
        <Header />
        {/* pt-16 是为了给 fixed 的 Header 留出空间 (4rem = 16 * 0.25rem), 可根据 Header 高度微调 */}
        <main className="flex-1 pt-16 pb-4">
          <Outlet />
        </main>
        <Footer />
      </div>
    );
  } else {
    // 【固定布局，内容区滚动】的布局, 适用于所有其他页面
    // h-screen 和 overflow-hidden 锁定父容器高度为屏幕高度，并防止它自己滚动
    return (
      <div className="h-screen flex flex-col overflow-hidden bg-base-100">
        <Header />
        {/* flex-1 让 main 区域填满剩余空间 */}
        {/* overflow-y-auto 当内容超出 main 区域高度时，为其自身添加垂直滚动条 */}
        <main className="flex-1 overflow-y-auto pt-16 pb-4">
          <Outlet />
        </main>
        {/* 在这种布局下，Footer 也是固定在底部的 */}
        <Footer />
      </div>
    );
  }
};
