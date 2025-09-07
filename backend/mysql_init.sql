-- MySQL数据库初始化脚本
-- 用于将项目从PostgreSQL/SQLite迁移到MySQL

-- 创建数据库
CREATE DATABASE IF NOT EXISTS mydatabase CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- 创建用户并授权（如果不存在）
CREATE USER IF NOT EXISTS 'myuser'@'%' IDENTIFIED BY 'mypassword';
GRANT ALL PRIVILEGES ON mydatabase.* TO 'myuser'@'%';
FLUSH PRIVILEGES;

-- 使用数据库
USE mydatabase;

-- 注意：以下表结构将由Alembic自动创建
-- 这里仅作为参考，实际应该使用 alembic upgrade head 命令

/*
主要表结构参考：

1. cases - 案件表
2. defendants - 被告表
3. documents - 文档表
4. ai_models - AI模型配置表
5. vector_stores - 向量存储表
6. document_groups - 文档组表
7. rag_models - RAG模型表
8. users - 用户表
9. permanent_qa_cache - 永久问答缓存表
10. feature_flags - 功能标志表
11. ai_usage_log - AI使用日志表

注意事项：
- MySQL使用utf8mb4字符集以支持完整的Unicode字符
- 时间戳字段使用TIMESTAMP类型
- JSON字段在MySQL 5.7+中原生支持
- 索引和约束会由SQLAlchemy自动创建
*/

-- 设置时区（可选）
SET time_zone = '+00:00';

-- 显示创建结果
SHOW DATABASES LIKE 'mydatabase';
SELECT User, Host FROM mysql.user WHERE User = 'myuser';