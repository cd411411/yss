#!/bin/bash

# 要素式诉辩状智能生成平台 - 生产环境部署脚本
# 服务器: 129.204.143.15:6002

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

# 服务器配置
SERVER_HOST="129.204.143.15"
SERVER_PORT="6002"
SERVER_USER="root"
SERVER_PASSWORD="S34oo36121.8"
APP_NAME="legal-document-generator"
APP_DIR="/opt/$APP_NAME"

echo -e "${BLUE}=== 要素式诉辩状智能生成平台部署脚本 ===${NC}"
echo -e "${YELLOW}目标服务器: $SERVER_HOST:$SERVER_PORT${NC}"
echo -e "${YELLOW}应用目录: $APP_DIR${NC}"

# 检查本地Docker是否安装
    if ! command -v docker &> /dev/null; then
    echo -e "${RED}错误: 本地未安装Docker，请先安装Docker${NC}"
        exit 1
    fi
    
if ! command -v docker-compose &> /dev/null; then
    echo -e "${RED}错误: 本地未安装Docker Compose，请先安装Docker Compose${NC}"
        exit 1
    fi
    
echo -e "${GREEN}✓ 本地环境检查通过${NC}"

# 创建生产环境配置文件
echo -e "${BLUE}创建生产环境配置...${NC}"

# 创建生产环境docker-compose文件
cat > docker-compose.prod.yml << 'EOF'
version: '3.8'

services:
  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: legal_generator_backend
    restart: unless-stopped
    command: ./deployment/start-backend.sh
    ports:
      - "8000:8000"
    env_file:
      - ./backend/.env.production
    volumes:
      - persistent_storage:/app/persistent_storage
      - outputs:/app/outputs
    networks:
      - app-network
    depends_on:
      db:
        condition: service_healthy
      redis:
        condition: service_healthy
      qdrant:
        condition: service_started

  celery_worker:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: legal_generator_celery
    restart: unless-stopped
    command: ./deployment/start-celery.sh
    env_file:
      - ./backend/.env.production
    volumes:
      - persistent_storage:/app/persistent_storage
      - outputs:/app/outputs
    networks:
      - app-network
    depends_on:
      redis:
        condition: service_healthy

  db:
    image: pgvector/pgvector:pg17
    container_name: legal_generator_db
    restart: unless-stopped
    environment:
      POSTGRES_DB: ${POSTGRES_DB:-legal_docs}
      POSTGRES_USER: ${POSTGRES_USER:-legal_user}
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD:-LegalPass123!}
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - app-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U $${POSTGRES_USER:-legal_user} -d $${POSTGRES_DB:-legal_docs}"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:latest
    container_name: legal_generator_redis
    restart: unless-stopped
    networks:
      - app-network
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  qdrant:
    image: qdrant/qdrant:latest
    container_name: legal_generator_qdrant
    restart: unless-stopped
    ports:
      - "6333:6333"
      - "6334:6334"
    volumes:
      - qdrant_storage:/qdrant/storage
    networks:
      - app-network

  nginx:
    image: nginx:alpine
    container_name: legal_generator_nginx
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf:ro
      - ./nginx/conf.d:/etc/nginx/conf.d:ro
      - ./ssl:/etc/nginx/ssl:ro
    depends_on:
      - backend
    networks:
      - app-network

networks:
  app-network:
    driver: bridge

volumes:
  postgres_data:
  qdrant_storage:
  persistent_storage:
  outputs:
EOF

# 创建生产环境后端配置
mkdir -p backend
cat > backend/.env.production << 'EOF'
# 生产环境配置
DATABASE_URL=postgresql://legal_user:LegalPass123!@db:5432/legal_docs
REDIS_URL=redis://redis:6379/0
SECRET_KEY=your-super-secret-key-change-this-in-production
DEBUG=False
API_HOST=0.0.0.0
API_PORT=8000
CORS_ORIGINS=http://129.204.143.15,https://129.204.143.15

# 管理员账户
ADMIN_USERNAME=admin
ADMIN_PASSWORD=AdminPass123!

# AI模型配置（需要根据实际情况修改）
OPENAI_API_KEY=your-openai-api-key
OPENAI_BASE_URL=https://api.openai.com/v1

# 应用模式
APP_MODE=production
EOF

# 创建Nginx配置
mkdir -p nginx/conf.d
cat > nginx/nginx.conf << 'EOF'
user nginx;
worker_processes auto;
error_log /var/log/nginx/error.log warn;
pid /var/run/nginx.pid;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;
    
    log_format main '$remote_addr - $remote_user [$time_local] "$request" '
                    '$status $body_bytes_sent "$http_referer" '
                    '"$http_user_agent" "$http_x_forwarded_for"';
    
    access_log /var/log/nginx/access.log main;
    
    sendfile on;
    tcp_nopush on;
    tcp_nodelay on;
    keepalive_timeout 65;
    types_hash_max_size 2048;
    
    include /etc/nginx/conf.d/*.conf;
}
EOF

cat > nginx/conf.d/default.conf << 'EOF'
upstream backend {
    server backend:8000;
}

server {
    listen 80;
    server_name 129.204.143.15;
    
    # 重定向到HTTPS
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name 129.204.143.15;
    
    # SSL配置（需要配置证书）
    ssl_certificate /etc/nginx/ssl/cert.pem;
    ssl_certificate_key /etc/nginx/ssl/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-RSA-AES128-GCM-SHA256:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    
    # 安全头
    add_header X-Frame-Options DENY;
    add_header X-Content-Type-Options nosniff;
    add_header X-XSS-Protection "1; mode=block";
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
    
    # 前端静态文件
    location / {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
    
    # API代理
    location /api/ {
        proxy_pass http://backend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }
    
    # 静态文件缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        proxy_pass http://backend;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
EOF

# 创建SSL证书目录
mkdir -p ssl

echo -e "${GREEN}✓ 生产环境配置文件创建完成${NC}"

# 构建Docker镜像
echo -e "${BLUE}构建Docker镜像...${NC}"
docker-compose -f docker-compose.prod.yml build --no-cache

echo -e "${GREEN}✓ Docker镜像构建完成${NC}"

# 创建部署包
echo -e "${BLUE}创建部署包...${NC}"
tar -czf $APP_NAME.tar.gz \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='__pycache__' \
    --exclude='*.pyc' \
    --exclude='.env' \
    --exclude='dist' \
    --exclude='build' \
    .

echo -e "${GREEN}✓ 部署包创建完成: $APP_NAME.tar.gz${NC}"

echo -e "${YELLOW}请手动执行以下步骤完成部署:${NC}"
echo -e "${BLUE}1. 将 $APP_NAME.tar.gz 上传到服务器${NC}"
echo -e "${BLUE}2. 在服务器上解压并启动服务${NC}"
echo -e "${BLUE}3. 配置SSL证书${NC}"
echo -e "${BLUE}4. 配置防火墙规则${NC}"

echo -e "${GREEN}部署脚本执行完成！${NC}"