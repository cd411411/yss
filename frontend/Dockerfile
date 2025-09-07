# ./frontend/Dockerfile
# 前端多阶段构建 Dockerfile

# --- Stage 1: Dependencies ---
FROM node:20-alpine AS dependencies
WORKDIR /app

# 复制 package.json 和 lock 文件
COPY package*.json ./

# 安装依赖
RUN npm ci --only=production && npm cache clean --force

# --- Stage 2: Builder ---
FROM node:20-alpine AS builder
WORKDIR /app

# 复制 package.json 和 lock 文件
COPY package*.json ./

# 安装所有依赖（包括开发依赖）
RUN npm ci

# 复制源代码
COPY . .

# 构建应用
RUN npm run build

# --- Stage 3: Production ---
FROM nginx:alpine AS production
WORKDIR /app

# 安装 curl 用于健康检查
RUN apk add --no-cache curl

# 复制构建好的静态文件
COPY --from=builder /app/dist ./dist

# 复制 Nginx 配置（如果有的话）
# COPY nginx.conf /etc/nginx/nginx.conf

# 暴露端口
EXPOSE 80

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD curl -f http://localhost/ || exit 1

# 启动 Nginx
CMD ["nginx", "-g", "daemon off;"]

# --- Stage 4: Development ---
FROM node:20-alpine AS development
WORKDIR /app

# 安装 curl 用于健康检查
RUN apk add --no-cache curl

# 复制 package.json 和 lock 文件
COPY package*.json ./

# 安装所有依赖
RUN npm ci

# 复制源代码
COPY . .

# 暴露端口
EXPOSE 5173

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=10s --retries=3 \
  CMD curl -f http://localhost:5173/ || exit 1

# 启动开发服务器
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0"]