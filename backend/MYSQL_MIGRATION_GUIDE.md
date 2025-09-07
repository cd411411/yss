# MySQL数据库迁移指南

本指南详细说明如何将项目从PostgreSQL/SQLite迁移到MySQL数据库。

## 前提条件

1. 已安装MySQL 5.7或更高版本
2. 已安装Python依赖包（见requirements.txt）
3. 具有MySQL管理员权限

## 迁移步骤

### 1. 安装MySQL服务器

#### Windows:
```bash
# 下载并安装MySQL Community Server
# https://dev.mysql.com/downloads/mysql/
```

#### Docker方式:
```bash
docker run --name mysql-server -e MYSQL_ROOT_PASSWORD=rootpassword -p 3306:3306 -d mysql:8.0
```

### 2. 创建数据库和用户

```bash
# 连接到MySQL
mysql -u root -p

# 执行初始化脚本
source mysql_init.sql

# 或者手动执行
CREATE DATABASE IF NOT EXISTS mydatabase CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
CREATE USER IF NOT EXISTS 'myuser'@'%' IDENTIFIED BY 'mypassword';
GRANT ALL PRIVILEGES ON mydatabase.* TO 'myuser'@'%';
FLUSH PRIVILEGES;
```

### 3. 更新项目配置

已完成的配置更新：
- ✅ requirements.txt - 已将asyncpg替换为aiomysql
- ✅ config/config.py - 已更新数据库连接字符串
- ✅ .env文件 - 已更新DATABASE_URL

### 4. 安装新的依赖包

```bash
cd backend
pip install -r requirements.txt
```

### 5. 运行数据库迁移

```bash
# 生成新的迁移文件（如果需要）
alembic revision --autogenerate -m "Migrate to MySQL"

# 应用迁移
alembic upgrade head
```

### 6. 数据迁移（如果有现有数据）

#### 从SQLite迁移：
```bash
# 导出SQLite数据
sqlite3 ./db/sqlite/documents.db .dump > sqlite_dump.sql

# 手动转换SQL语法差异并导入MySQL
# 注意：需要处理数据类型和语法差异
```

#### 从PostgreSQL迁移：
```bash
# 使用pg_dump导出数据
pg_dump -h localhost -U myuser mydatabase > postgres_dump.sql

# 转换PostgreSQL特有语法为MySQL兼容语法
# 然后导入MySQL
```

### 7. 验证迁移

```bash
# 启动应用
python -m uvicorn app.main:app --reload

# 检查数据库连接
# 访问 http://localhost:8000/docs 查看API文档
# 测试基本功能
```

## 配置说明

### 数据库连接字符串格式
```
mysql+aiomysql://用户名:密码@主机:端口/数据库名
```

### 环境变量配置
```bash
DATABASE_URL="mysql+aiomysql://myuser:mypassword@localhost:3306/mydatabase"
```

## 注意事项

1. **字符集**：MySQL使用utf8mb4字符集以支持完整Unicode
2. **时区**：建议设置为UTC时区
3. **JSON支持**：MySQL 5.7+原生支持JSON数据类型
4. **索引**：SQLAlchemy会自动创建必要的索引
5. **约束**：外键约束和唯一约束会自动创建

## 常见问题

### Q: 连接失败怎么办？
A: 检查以下项目：
- MySQL服务是否启动
- 用户名密码是否正确
- 主机和端口是否正确
- 防火墙设置

### Q: 字符编码问题？
A: 确保：
- 数据库使用utf8mb4字符集
- 连接字符串包含charset=utf8mb4参数

### Q: 迁移后数据丢失？
A: 
- 检查迁移脚本是否正确执行
- 验证数据导入是否成功
- 查看应用日志获取错误信息

## 回滚方案

如果迁移出现问题，可以：
1. 恢复原始的.env配置
2. 重新安装原始依赖包
3. 使用原始数据库备份

## 性能优化建议

1. 配置MySQL连接池
2. 优化MySQL配置参数
3. 创建适当的索引
4. 定期维护数据库

---

迁移完成后，请测试所有核心功能以确保系统正常运行。