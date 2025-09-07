import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0', // 允许所有网络接口访问
    port: 5173,
    allowedHosts: [
      'localhost',
      '127.0.0.1',
      '.ngrok.io',
      '.ngrok-free.app',
      '.ngrok.app', // 支持所有ngrok域名
    ],
    proxy: {
      // 将所有以 /api 开头的请求代理到后端
      '/api': {
        target: process.env.VITE_BACKEND_URL || 'http://127.0.0.1:8000',
        changeOrigin: true,
        secure: false,
        headers: {
          'X-Forwarded-Host': 'localhost:5173'
        },
        configure: (proxy, _options) => {
          proxy.on('error', (err, _req, _res) => {
            if (import.meta.env.DEV) {
              console.error('Proxy error:', err);
            }
          });
        },
      }
    }
  },
  define: {
    // 在构建时替换环境变量
    __DEV__: JSON.stringify(process.env.NODE_ENV === 'development'),
  },
  build: {
    // 生产环境构建优化
    target: 'es2015',
    minify: 'terser',
    terserOptions: {
      compress: {
        drop_console: true, // 移除console.log
        drop_debugger: true, // 移除debugger
      },
    },
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          router: ['react-router-dom'],
          ui: ['lucide-react', 'react-hot-toast'],
          charts: ['recharts'],
        },
      },
    },
    chunkSizeWarningLimit: 1000,
  },
  optimizeDeps: {
    include: [
      'react',
      'react-dom',
      'react-router-dom',
      'axios',
      'lucide-react',
      'react-hot-toast',
      'react-hook-form',
      '@tanstack/react-query',
    ],
  },
})
