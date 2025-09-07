#!/bin/bash

# 部署到Ubuntu服务器脚本
# 服务器信息
SERVER_HOST="129.204.143.15"
SERVER_PORT="6002"
SERVER_USER="root"
SERVER_PASSWORD="S34oo36121.8"
APP_NAME="yss-complaint-generator"
REMOTE_DIR="/opt/$APP_NAME"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}开始部署到Ubuntu服务器...${NC}"

# 1. 创建部署包
echo -e "${BLUE}1. 创建部署包...${NC}"
tar -czf $APP_NAME.tar.gz \
    --exclude='node_modules' \
    --exclude='.git' \
    --exclude='__pycache__' \
    --exclude='*.pyc' \
    --exclude='backend/.env' \
    --exclude='frontend/dist' \
    --exclude='frontend/node_modules' \
    --exclude='backend/venv' \
    --exclude='backend/outputs' \
    --exclude='*.log' \
    .

echo -e "${GREEN}✓ 部署包创建完成${NC}"

# 2. 上传到服务器
echo -e "${BLUE}2. 上传文件到服务器...${NC}"
sshpass -p "$SERVER_PASSWORD" scp -P $SERVER_PORT -o StrictHostKeyChecking=no $APP_NAME.tar.gz $SERVER_USER@$SERVER_HOST:/tmp/

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 文件上传成功${NC}"
else
    echo -e "${RED}✗ 文件上传失败${NC}"
    exit 1
fi

# 3. 在服务器上执行部署命令
echo -e "${BLUE}3. 在服务器上执行部署...${NC}"
sshpass -p "$SERVER_PASSWORD" ssh -p $SERVER_PORT -o StrictHostKeyChecking=no $SERVER_USER@$SERVER_HOST << 'EOF'

# 服务器端部署脚本
APP_NAME="yss-complaint-generator"
REMOTE_DIR="/opt/$APP_NAME"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${BLUE}在服务器上开始部署...${NC}"

# 停止现有服务
echo -e "${BLUE}停止现有服务...${NC}"
if [ -d "$REMOTE_DIR" ]; then
    cd $REMOTE_DIR
    docker-compose down 2>/dev/null || true
fi

# 创建应用目录
echo -e "${BLUE}创建应用目录...${NC}"
mkdir -p $REMOTE_DIR
cd $REMOTE_DIR

# 备份旧版本
if [ -f "docker-compose.yml" ]; then
    echo -e "${BLUE}备份旧版本...${NC}"
    mkdir -p backup/$(date +%Y%m%d_%H%M%S)
    cp -r * backup/$(date +%Y%m%d_%H%M%S)/ 2>/dev/null || true
fi

# 解压新版本
echo -e "${BLUE}解压新版本...${NC}"
tar -xzf /tmp/$APP_NAME.tar.gz -C $REMOTE_DIR --strip-components=0

# 创建后端环境文件
echo -e "${BLUE}创建环境配置文件...${NC}"
cat > backend/.env << 'ENVEOF'
# 应用配置
APP_MODE=court
ENVIRONMENT=production
DEBUG=false

# 数据库配置
DATABASE_URL=postgresql://yss_user:yss_password_2024@db:5432/yss_db
POSTGRES_DB=yss_db
POSTGRES_USER=yss_user
POSTGRES_PASSWORD=yss_password_2024

# Redis配置
REDIS_URL=redis://redis:6379/0

# Qdrant配置
QDRANT_URL=http://qdrant:6333
QDRANT_API_KEY=

# 管理员配置
ADMIN_USERNAME=admin
ADMIN_PASSWORD=Admin@2024!Secure

# JWT配置
SECRET_KEY=your-super-secret-jwt-key-change-this-in-production-2024
ALGORITHM=HS256
ACCESS_TOKEN_EXPIRE_MINUTES=480

# 文件上传配置
MAX_FILE_SIZE=50MB
UPLOAD_DIR=/app/persistent_storage/uploads

# AI配置
OPENAI_API_KEY=
OPENAI_BASE_URL=

# Celery配置
CELERY_BROKER_URL=redis://redis:6379/0
CELERY_RESULT_BACKEND=redis://redis:6379/0
ENVEOF

# 创建前端环境文件
cat > frontend/.env.production << 'ENVEOF'
VITE_API_BASE_URL=http://129.204.143.15:6002/api
VITE_APP_TITLE=诉状生成系统
VITE_APP_VERSION=1.0.0
ENVEOF

# 更新Docker Compose配置以适应生产环境
cat > docker-compose.prod.yml << 'COMPOSEEOF'
version: '3.8'

services:
  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
      target: production
    container_name: yss_frontend
    restart: unless-stopped
    ports:
      - "80:80"
    networks:
      - app-network
    depends_on:
      - backend

  backend:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: yss_backend
    restart: unless-stopped
    command: ./deployment/start-backend.sh
    ports:
      - "8000:8000"
    env_file:
      - ./backend/.env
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
    container_name: yss_celery
    restart: unless-stopped
    command: ./deployment/start-celery.sh
    env_file:
      - ./backend/.env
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
    container_name: yss_db
    restart: unless-stopped
    environment:
      POSTGRES_DB: yss_db
      POSTGRES_USER: yss_user
      POSTGRES_PASSWORD: yss_password_2024
    volumes:
      - postgres_data:/var/lib/postgresql/data
    ports:
      - "5432:5432"
    networks:
      - app-network
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U yss_user -d yss_db"]
      interval: 30s
      timeout: 10s
      retries: 5

  redis:
    image: redis:7-alpine
    container_name: yss_redis
    restart: unless-stopped
    ports:
      - "6379:6379"
    volumes:
      - redis_data:/data
    networks:
      - app-network
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 30s
      timeout: 10s
      retries: 5

  qdrant:
    image: qdrant/qdrant:latest
    container_name: yss_qdrant
    restart: unless-stopped
    ports:
      - "6333:6333"
      - "6334:6334"
    volumes:
      - qdrant_data:/qdrant/storage
    networks:
      - app-network

  nginx:
    image: nginx:alpine
    container_name: yss_nginx
    restart: unless-stopped
    ports:
      - "6002:80"
    volumes:
      - ./nginx/conf.d:/etc/nginx/conf.d
      - ./nginx/nginx.conf:/etc/nginx/nginx.conf
    networks:
      - app-network
    depends_on:
      - frontend
      - backend

volumes:
  postgres_data:
  redis_data:
  qdrant_data:
  persistent_storage:
  outputs:

networks:
  app-network:
    driver: bridge
COMPOSEEOF

# 创建nginx配置
mkdir -p nginx/conf.d
cat > nginx/conf.d/default.conf << 'NGINXEOF'
server {
    listen 80;
    server_name _;
    client_max_body_size 50M;

    # 前端静态文件
    location / {
        proxy_pass http://frontend;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # API代理到后端
    location /api/ {
        proxy_pass http://backend:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 300s;
        proxy_connect_timeout 75s;
    }

    # 静态文件缓存
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg)$ {
        proxy_pass http://frontend;
        expires 1y;
        add_header Cache-Control "public, immutable";
    }
}
NGINXEOF

# 安装Docker和Docker Compose（如果未安装）
echo -e "${BLUE}检查并安装Docker...${NC}"
if ! command -v docker &> /dev/null; then
    echo -e "${BLUE}安装Docker...${NC}"
    apt-get update
    apt-get install -y apt-transport-https ca-certificates curl gnupg lsb-release
    curl -fsSL https://download.docker.com/linux/ubuntu/gpg | gpg --dearmor -o /usr/share/keyrings/docker-archive-keyring.gpg
    echo "deb [arch=amd64 signed-by=/usr/share/keyrings/docker-archive-keyring.gpg] https://download.docker.com/linux/ubuntu $(lsb_release -cs) stable" | tee /etc/apt/sources.list.d/docker.list > /dev/null
    apt-get update
    apt-get install -y docker-ce docker-ce-cli containerd.io
    systemctl start docker
    systemctl enable docker
else
    echo -e "${GREEN}✓ Docker已安装${NC}"
fi

if ! command -v docker-compose &> /dev/null; then
    echo -e "${BLUE}安装Docker Compose...${NC}"
    curl -L "https://github.com/docker/compose/releases/download/v2.20.0/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
else
    echo -e "${GREEN}✓ Docker Compose已安装${NC}"
fi

# 构建并启动服务
echo -e "${BLUE}构建并启动服务...${NC}"
docker-compose -f docker-compose.prod.yml down 2>/dev/null || true
docker-compose -f docker-compose.prod.yml build --no-cache
docker-compose -f docker-compose.prod.yml up -d

# 等待服务启动
echo -e "${BLUE}等待服务启动...${NC}"
sleep 30

# 检查服务状态
echo -e "${BLUE}检查服务状态...${NC}"
docker-compose -f docker-compose.prod.yml ps

# 清理临时文件
rm -f /tmp/$APP_NAME.tar.gz

echo -e "${GREEN}✓ 服务器端部署完成！${NC}"
echo -e "${YELLOW}应用访问地址: http://129.204.143.15:6002${NC}"
echo -e "${YELLOW}API地址: http://129.204.143.15:6002/api${NC}"
echo -e "${YELLOW}管理员账号: admin${NC}"
echo -e "${YELLOW}管理员密码: Admin@2024!Secure${NC}"

EOF

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ 服务器部署成功！${NC}"
    echo -e "${YELLOW}应用访问地址: http://129.204.143.15:6002${NC}"
    echo -e "${YELLOW}API文档地址: http://129.204.143.15:6002/api/docs${NC}"
else
    echo -e "${RED}✗ 服务器部署失败${NC}"
    exit 1
fi

# 清理本地临时文件
rm -f $APP_NAME.tar.gz

echo -e "${GREEN}部署完成！${NC}"