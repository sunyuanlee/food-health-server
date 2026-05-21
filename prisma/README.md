# 数据库说明

## 基本信息

- **类型**：SQLite
- **文件**：`prisma/dev.db`（相对于项目根目录）
- **ORM**：Prisma v5

## 查看数据库的方式

### 方式一：Prisma Studio（推荐）

提供 Web UI，可可视化查看和编辑所有表数据。

```bash
cd dazi-app-server
npx prisma studio
```

启动后自动在浏览器打开 `http://localhost:5555`。

---

### 方式二：命令行 sqlite3

```bash
sqlite3 prisma/dev.db
```

常用命令：

```sql
.tables                  -- 查看所有表
.schema User             -- 查看 User 表结构

SELECT * FROM User;
SELECT * FROM RefreshToken;

.quit                    -- 退出
```

---

### 方式三：VS Code 插件

安装插件：[SQLite Viewer](https://marketplace.visualstudio.com/items?itemName=qwtel.sqlite-viewer)

安装后直接在 VS Code 文件树中点击 `prisma/dev.db` 即可查看。

---

## 常用 Prisma 命令

```bash
# 查看迁移状态
npx prisma migrate status

# 应用迁移（生产环境）
npx prisma migrate deploy

# 重建数据库（仅开发环境，会清空数据）
npx prisma db push --force-reset

# 生成 Prisma Client
npx prisma generate
```

## 数据模型

### User

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键，自增 |
| phone | String | 手机号，唯一 |
| passwordHash | String? | 密码哈希，号码认证用户为 null |
| nickname | String | 昵称 |
| avatarUrl | String? | 头像 URL |
| bio | String? | 个人简介 |
| city | String? | 城市 |
| createdAt | DateTime | 创建时间 |
| updatedAt | DateTime | 更新时间 |

### RefreshToken

| 字段 | 类型 | 说明 |
|------|------|------|
| id | Int | 主键，自增 |
| token | String | Token 值，唯一 |
| userId | Int | 关联 User.id |
| expiresAt | DateTime | 过期时间 |
| createdAt | DateTime | 创建时间 |
