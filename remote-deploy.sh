#!/bin/bash

# 远程部署脚本 - 直接通过SSH部署到服务器
# 服务器: 129.204.143.15:6002

set -e

# 服务器配置
SERVER_HOST="129.204.143.15"
SERVER_PORT="6002"
SERVER_USER="root"
SERVER_PASSWORD="S34oo36121.8"
APP_NAME="legal-document-generator"
APP_DIR="/opt/$APP_NAME"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}=== 远程部署脚本 ===${NC}"
echo -e "${YELLOW}目标服务器: $SERVER_HOST:$SERVER_PORT${NC}"

# 检查sshpass是否安装
if ! command -v sshpass &> /dev/null; then
    echo -e "${YELLOW}安装sshpass...${NC}"
    if [[ "$OSTYPE" == "darwin"* ]]; then
        # macOS
        if ! command -v brew &> /dev/null; then
            echo -e "${RED}请先安装Homebrew${NC}"
            exit 1
        fi
        brew install hudochenkov/sshpass/sshpass
    elif [[ "$OSTYPE" == "linux-gnu"* ]]; then
        # Linux
        sudo apt-get update && sudo apt-get install -y sshpass
    else
        echo -e "${RED}不支持的操作系统，请手动安装sshpass${NC}"
        exit 1
    fi
fi

# 创建临时部署脚本
cat > temp_deploy.sh << 'EOF'
#!/bin/bash
set -e

APP_NAME="legal-document-generator"
APP_DIR="/opt/$APP_NAME"

echo "=== 服务器端部署开始 ==="

# 更新系统
echo "更新系统包..."
apt update && apt upgrade -y

# 安装Docker
echo "安装Docker..."
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    systemctl enable docker
    systemctl start docker
    rm get-docker.sh
fi

# 安装Docker Compose
echo "安装Docker Compose..."
if ! command -v docker-compose &> /dev/null; then
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    ln -s /usr/local/bin/docker-compose /usr/bin/docker-compose
fi

# 创建应用目录
echo "创建应用目录..."
mkdir -p $APP_DIR
cd $APP_DIR

# 停止现有服务
echo "停止现有服务..."
if [ -f "docker-compose.prod.yml" ]; then
    docker-compose -f docker-compose.prod.yml down || true
fi

echo "=== 服务器端准备完成 ==="
EOF

# 上传部署脚本到服务器
echo -e "${BLUE}上传部署脚本到服务器...${NC}"
sshpass -p "$SERVER_PASSWORD" scp -P $SERVER_PORT -o StrictHostKeyChecking=no temp_deploy.sh $SERVER_USER@$SERVER_HOST:/tmp/

# 在服务器上执行准备脚本
echo -e "${BLUE}在服务器上执行准备脚本...${NC}"
sshpass -p "$SERVER_PASSWORD" ssh -p $SERVER_PORT -o StrictHostKeyChecking=no $SERVER_USER@$SERVER_HOST "chmod +x /tmp/temp_deploy.sh && /tmp/temp_deploy.sh"

# 创建生产环境配置
echo -e "${BLUE}创建生产环境配置...${NC}"

# 创建docker-compose.prod.yml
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
      POSTGRES_DB: legal_docs
      POSTGRES_USER: legal_user
      POSTGRES_PASSWORD: LegalPass123!
    volumes:
      - postgres_data:/var/lib/postgresql/data
    networks:
      - app-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U legal_user -d legal_docs"]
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

# 创建后端环境配置
mkdir -p backend
cat > backend/.env.production << 'EOF'
# 生产环境配置
DATABASE_URL=postgresql://legal_user:LegalPass123!@db:5432/legal_docs
REDIS_URL=redis://redis:6379/0
SECRET_KEY=legal-document-generator-super-secret-key-2024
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

# 创建SSL证书目录和自签名证书
mkdir -p ssl
cat > create_ssl.sh << 'EOF'
#!/bin/bash
mkdir -p ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout ssl/key.pem \
    -out ssl/cert.pem \
    -subj "/C=CN/ST=Beijing/L=Beijing/O=Legal/OU=IT/CN=129.204.143.15"
EOF

chmod +x create_ssl.sh
./create_ssl.sh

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
    --exclude='venv' \
    --exclude='.venv' \
    .

# 上传部署包到服务器
echo -e "${BLUE}上传部署包到服务器...${NC}"
sshpass -p "$SERVER_PASSWORD" scp -P $SERVER_PORT -o StrictHostKeyChecking=no $APP_NAME.tar.gz $SERVER_USER@$SERVER_HOST:$APP_DIR/

# 在服务器上执行部署
echo -e "${BLUE}在服务器上执行部署...${NC}"
sshpass -p "$SERVER_PASSWORD" ssh -p $SERVER_PORT -o StrictHostKeyChecking=no $SERVER_USER@$SERVER_HOST << 'EOF'
cd /opt/legal-document-generator

# 解压部署包
echo "解压部署包..."
tar -xzf legal-document-generator.tar.gz
rm legal-document-generator.tar.gz

# 设置权限
echo "设置权限..."
chmod +x docker-compose.prod.yml

# 启动服务
echo "启动服务..."
docker-compose -f docker-compose.prod.yml up -d --build

# 等待服务启动
echo "等待服务启动..."
sleep 60

# 检查服务状态
echo "检查服务状态..."
docker-compose -f docker-compose.prod.yml ps

echo "=== 部署完成 ==="
echo "应用访问地址:"
echo "HTTP:  http://129.204.143.15"
echo "HTTPS: https://129.204.143.15"
echo "管理后台: http://129.204.143.15/admin"
echo ""
echo "默认管理员账户:"
echo "用户名: admin"
echo "密码: AdminPass123!"
echo ""
echo "服务管理命令:"
echo "查看状态: docker-compose -f docker-compose.prod.yml ps"
echo "查看日志: docker-compose -f docker-compose.prod.yml logs -f"
echo "重启服务: docker-compose -f docker-compose.prod.yml restart"
echo "停止服务: docker-compose -f docker-compose.prod.yml down"
EOF

# 清理临时文件
rm -f temp_deploy.sh create_ssl.sh $APP_NAME.tar.gz

echo -e "${GREEN}=== 部署完成 ===${NC}"
echo -e "${YELLOW}应用访问地址:${NC}"
echo -e "${BLUE}HTTP:  http://129.204.143.15${NC}"
echo -e "${BLUE}管理后台: http://129.204.143.15/admin${NC}"

echo -e "${YELLOW}默认管理员账户:${NC}"
echo -e "${BLUE}用户名: admin${NC}"
echo -e "${BLUE}密码: AdminPass123!${NC}"

echo -e "${GREEN}部署完成！${NC}"
