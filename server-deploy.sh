#!/bin/bash

# 服务器端部署脚本
# 在Ubuntu服务器上执行

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

APP_NAME="legal-document-generator"
APP_DIR="/opt/$APP_NAME"

echo -e "${BLUE}=== 服务器端部署脚本 ===${NC}"

# 更新系统
echo -e "${BLUE}更新系统包...${NC}"
apt update && apt upgrade -y

# 安装Docker
echo -e "${BLUE}安装Docker...${NC}"
if ! command -v docker &> /dev/null; then
    curl -fsSL https://get.docker.com -o get-docker.sh
    sh get-docker.sh
    systemctl enable docker
    systemctl start docker
    rm get-docker.sh
fi

# 安装Docker Compose
echo -e "${BLUE}安装Docker Compose...${NC}"
if ! command -v docker-compose &> /dev/null; then
    curl -L "https://github.com/docker/compose/releases/latest/download/docker-compose-$(uname -s)-$(uname -m)" -o /usr/local/bin/docker-compose
    chmod +x /usr/local/bin/docker-compose
    ln -s /usr/local/bin/docker-compose /usr/bin/docker-compose
fi

# 创建应用目录
echo -e "${BLUE}创建应用目录...${NC}"
mkdir -p $APP_DIR
cd $APP_DIR

# 解压部署包
echo -e "${BLUE}解压部署包...${NC}"
if [ -f "$APP_NAME.tar.gz" ]; then
    tar -xzf $APP_NAME.tar.gz
    rm $APP_NAME.tar.gz
else
    echo -e "${RED}错误: 未找到部署包 $APP_NAME.tar.gz${NC}"
    echo -e "${YELLOW}请先将部署包上传到服务器${NC}"
    exit 1
fi

# 设置权限
echo -e "${BLUE}设置权限...${NC}"
chmod +x deploy.sh
chmod +x docker-compose.prod.yml

# 创建SSL自签名证书（临时）
echo -e "${BLUE}创建SSL证书...${NC}"
mkdir -p ssl
openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
    -keyout ssl/key.pem \
    -out ssl/cert.pem \
    -subj "/C=CN/ST=Beijing/L=Beijing/O=Legal/OU=IT/CN=129.204.143.15"

# 启动服务
echo -e "${BLUE}启动服务...${NC}"
docker-compose -f docker-compose.prod.yml up -d

# 等待服务启动
echo -e "${BLUE}等待服务启动...${NC}"
sleep 30

# 检查服务状态
echo -e "${BLUE}检查服务状态...${NC}"
docker-compose -f docker-compose.prod.yml ps

# 显示访问信息
echo -e "${GREEN}=== 部署完成 ===${NC}"
echo -e "${YELLOW}应用访问地址:${NC}"
echo -e "${BLUE}HTTP:  http://129.204.143.15${NC}"
echo -e "${BLUE}HTTPS: https://129.204.143.15${NC}"
echo -e "${BLUE}管理后台: https://129.204.143.15/admin${NC}"

echo -e "${YELLOW}默认管理员账户:${NC}"
echo -e "${BLUE}用户名: admin${NC}"
echo -e "${BLUE}密码: AdminPass123!${NC}"

echo -e "${YELLOW}服务管理命令:${NC}"
echo -e "${BLUE}查看状态: docker-compose -f docker-compose.prod.yml ps${NC}"
echo -e "${BLUE}查看日志: docker-compose -f docker-compose.prod.yml logs -f${NC}"
echo -e "${BLUE}重启服务: docker-compose -f docker-compose.prod.yml restart${NC}"
echo -e "${BLUE}停止服务: docker-compose -f docker-compose.prod.yml down${NC}"

echo -e "${GREEN}部署完成！${NC}"
