# 前端项目部署指南

## 项目概述
要素式诉辩状智能生成平台前端 - 基于React + TypeScript + Vite构建的现代化法律文书生成系统。

## 技术栈
- **框架**: React 19.1.0 + TypeScript
- **构建工具**: Vite 7.0.0
- **样式**: Tailwind CSS 4.1.11 + DaisyUI 5.0.43
- **状态管理**: React Query (@tanstack/react-query)
- **路由**: React Router DOM 7.6.2
- **表单**: React Hook Form 7.58.1
- **图标**: Lucide React 0.525.0
- **通知**: React Hot Toast 2.5.2

## 开发环境启动

### 1. 安装依赖
```bash
npm install
```

### 2. 启动开发服务器
```bash
npm run dev
```

### 3. 访问应用
- 前端: http://localhost:5173
- 后端API: http://localhost:8000

## 生产环境构建

### 1. 类型检查
```bash
npm run type-check
```

### 2. 代码检查
```bash
npm run lint
```

### 3. 构建生产版本
```bash
npm run build
```

### 4. 预览构建结果
```bash
npm run preview
```

## 构建优化特性

### 代码分割
- vendor: React核心库
- router: 路由相关
- ui: UI组件库
- charts: 图表库

### 生产优化
- 自动移除console.log和debugger
- Terser压缩
- Tree shaking
- 依赖预构建

### 性能优化
- 懒加载路由
- 组件代码分割
- 图片优化
- CSS优化

## 环境变量配置

### 开发环境 (.env.development)
```
VITE_API_BASE_URL=http://localhost:8000
```

### 生产环境 (.env.production)
```
VITE_API_BASE_URL=http://your-backend-domain:8000
```

## 部署说明

### 1. 静态文件部署
构建完成后，将`dist`目录部署到Web服务器：
- Nginx
- Apache
- CDN
- 静态托管服务

### 2. Nginx配置示例
```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/dist;
    index index.html;

    location / {
        try_files $uri $uri/ /index.html;
    }

    location /api {
        proxy_pass http://localhost:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
    }
}
```

### 3. Docker部署
```dockerfile
FROM node:18-alpine as builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/nginx.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
```

## 代码质量

### ESLint配置
- TypeScript支持
- React Hooks规则
- 代码风格统一

### 类型检查
- 严格的TypeScript配置
- 构建前类型检查

### 性能监控
- Bundle分析
- 性能指标监控

## 浏览器支持
- Chrome >= 87
- Firefox >= 78
- Safari >= 14
- Edge >= 88

## 故障排除

### 常见问题
1. **API连接失败**: 检查后端服务是否启动
2. **构建失败**: 运行`npm run type-check`检查类型错误
3. **样式问题**: 确认Tailwind CSS配置正确

### 调试模式
开发环境下启用详细日志：
```bash
DEBUG=true npm run dev
```

## 更新日志
- v0.1.0: 初始版本发布
- 支持多种法律文书类型
- 现代化UI设计
- 响应式布局
- 性能优化
