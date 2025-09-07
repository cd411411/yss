// src/api/axiosConfig.ts
import axios from 'axios';
import eventBus from '../utils/events';
import toast from 'react-hot-toast';

// ==================== API基础地址检测 ====================
/**
 * 动态检测API基础地址
 * 优先级：环境变量 > ngrok检测 > 默认相对路径
 */
function getApiBaseUrl(): string {
    // 1. 优先使用环境变量
    const envApiUrl = import.meta.env.VITE_API_BASE_URL;
    if (envApiUrl && envApiUrl !== 'http://localhost:8000') {
        return envApiUrl;
    }

    // 2. 检测是否在ngrok环境中
    const currentHost = window.location.host;
    const currentProtocol = window.location.protocol;
    
    if (currentHost.includes('ngrok') || currentHost.includes('ngrok-free.app')) {
        // 如果当前在ngrok环境，使用相对路径或同域名
        return `${currentProtocol}//${currentHost}`;
    }

    // 3. 开发环境使用相对路径，让Vite代理处理
    if (import.meta.env.DEV) {
        return '';
    }

    // 4. 生产环境使用localhost
    return 'http://localhost:8000';
}

// ==================== Axios实例配置 ====================
/**
 * Axios实例，用于API请求
 */
const apiClient = axios.create({
    baseURL: getApiBaseUrl(),
    headers: {
        'Content-Type': 'application/json',
    },
    timeout: 30000, // 30秒超时
});

// 动态更新API地址的函数
export const updateApiBaseUrl = (newUrl?: string) => {
    const url = newUrl || getApiBaseUrl();
    apiClient.defaults.baseURL = url;
};

export default apiClient;

// ==================== 认证配置函数 ====================
/**
 * 配置Axios认证头
 * @param token JWT令牌
 */
export const configureAxiosAuth = (token: string | null) => {
    if (token) {
        apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
    } else {
        delete apiClient.defaults.headers.common['Authorization'];
    }
};

// ==================== 响应拦截器 ====================
/**
 * Axios响应拦截器
 * 处理401未授权错误，自动登出并提示用户
 */
apiClient.interceptors.response.use(
    (response) => response,
    (error) => {
        if (axios.isAxiosError(error) && error.response?.status === 401) {
            if (window.location.pathname !== '/admin/login') {
                eventBus.dispatch('auth:logout');
                toast.error("您的登录已过期或凭据无效，请重新登录。");
            }
        }
        return Promise.reject(error);
    }
);