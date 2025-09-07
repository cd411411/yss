# YSS投诉生成系统

一个基于AI的智能法律文书生成系统，支持多种案件类型的投诉书和答辩书自动生成。

## 项目特点

- 🤖 **AI驱动**: 基于大语言模型的智能文书生成
- 📋 **多模板支持**: 涵盖民事、商事、知识产权等多个领域
- 🎨 **现代化UI**: 基于React + TypeScript的响应式界面
- 🐳 **容器化部署**: 支持Docker一键部署
- 🔒 **安全可靠**: 完整的用户认证和权限管理

## 技术栈

### 前端
- React 18 + TypeScript
- Vite 构建工具
- Tailwind CSS + DaisyUI
- React Router

### 后端
- Python FastAPI
- SQLAlchemy ORM
- MySQL 数据库
- Celery 异步任务
- Redis 缓存

### 部署
- Docker + Docker Compose
- Nginx 反向代理
- 支持云服务器部署

## 快速开始

### 本地开发

1. 克隆项目
```bash
git clone https://github.com/YOUR_USERNAME/yss-complaint-generator.git
cd yss-complaint-generator
```

2. 启动后端
```bash
cd backend
pip install -r requirements.txt
python -m app.main
```

3. 启动前端
```bash
cd frontend
npm install
npm run dev
```

### Docker部署

```bash
docker-compose up -d
```

访问 http://localhost:3000 查看应用

## 功能模块

- **案件管理**: 创建、编辑、查看案件信息
- **模板选择**: 多种法律文书模板
- **AI生成**: 智能生成投诉书和答辩书
- **文档导出**: 支持Word、PDF格式导出
- **用户管理**: 完整的用户注册登录系统
- **管理后台**: 案件审核、模板管理等

## 贡献

欢迎提交Issue和Pull Request来改进项目。

## 许可证

MIT License