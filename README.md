# 用户认证与账号安全系统

一个完整的企业级用户认证与账号安全系统，支持邮箱注册、邮件验证、双Token认证、设备指纹识别、会话管理等功能。

## 功能特性

### 🔐 核心安全功能
- **邮箱注册与验证**：注册后发送验证邮件，未验证账号不允许登录
- **双Token方案**：
  - Access Token：有效期15分钟，存储在HttpOnly Cookie中
  - Refresh Token：有效期7天，存储在HttpOnly Cookie中
  - 所有Token均使用HttpOnly和SameSite属性，防范XSS攻击
- **自动静默刷新**：前端在Access Token过期时自动静默刷新，刷新失败则清除状态并跳转登录页
- **管理员强制下线**：管理员可对指定账号强制下线，操作后该账号所有Token立即失效
- **统一鉴权中间件**：所有受保护接口通过统一鉴权中间件拦截，未授权请求返回标准401响应
- **设备指纹与IP记录**：登录时记录设备指纹和IP地址
- **新设备登录提醒**：检测到新设备登录时向绑定邮箱发送安全提醒
- **会话管理**：用户可在账号管理页查看并注销任意活跃会话

### 🏗️ 技术架构

**后端**
- Node.js + Express + TypeScript
- MongoDB + Mongoose
- JWT (jsonwebtoken)
- Nodemailer (邮件发送)
- bcryptjs (密码哈希)
- ua-parser-js (设备信息解析)
- Zod (参数验证)
- Helmet + CORS (安全防护)
- express-rate-limit (限流防护)

**前端**
- React 18 + TypeScript
- Vite (构建工具)
- React Router v6 (路由)
- Zustand (状态管理)
- Axios (HTTP客户端)
- Tailwind CSS (样式)

### 📁 项目结构
```
50040/
├── backend/                 # 后端服务
│   ├── src/
│   │   ├── config/         # 配置文件
│   │   ├── controllers/    # 控制器
│   │   ├── middleware/     # 中间件
│   │   ├── models/         # 数据库模型
│   │   ├── routes/         # 路由定义
│   │   ├── scripts/        # 脚本（数据种子）
│   │   ├── types/          # TypeScript类型
│   │   ├── utils/          # 工具函数
│   │   └── index.ts        # 入口文件
│   ├── package.json
│   ├── tsconfig.json
│   └── .env
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── components/     # 公共组件
│   │   ├── lib/            # 库配置
│   │   ├── pages/          # 页面组件
│   │   ├── services/       # API服务
│   │   ├── store/          # 状态管理
│   │   ├── types/          # TypeScript类型
│   │   └── main.tsx        # 入口文件
│   ├── package.json
│   ├── tsconfig.json
│   ├── vite.config.ts
│   └── tailwind.config.js
└── README.md
```

## 🚀 快速开始

### 前置要求
- Node.js >= 18.x
- MongoDB >= 5.x
- npm 或 yarn

### 安装与启动

#### 1. 启动 MongoDB
确保本地MongoDB服务已启动，或使用MongoDB Atlas。

#### 2. 启动后端服务
```bash
cd backend
npm install
cp .env.example .env
# 编辑 .env 文件，配置数据库连接和邮件服务
npm run seed    # 初始化测试数据（可选）
npm run dev     # 开发模式启动
```
后端服务将运行在 http://localhost:5000

#### 3. 启动前端服务
```bash
cd frontend
npm install
npm run dev
```
前端服务将运行在 http://localhost:5173

### 测试账号
系统预置以下测试账号（执行 `npm run seed` 后可用）：

| 角色 | 邮箱 | 密码 |
|------|------|------|
| 管理员 | admin@example.com | admin123 |
| 普通用户 | user@example.com | user123 |

## 📚 API 文档

### 认证相关接口

#### 注册
```http
POST /api/auth/register
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "用户名"
}
```

#### 邮箱验证
```http
GET /api/auth/verify-email?token=verification_token
```

#### 重新发送验证邮件
```http
POST /api/auth/resend-verification
Content-Type: application/json

{
  "email": "user@example.com"
}
```

#### 登录
```http
POST /api/auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### 刷新Token
```http
POST /api/auth/refresh-token
Cookie: refreshToken=your_refresh_token
```

#### 登出
```http
POST /api/auth/logout
Authorization: Bearer your_access_token
```

#### 获取当前用户信息
```http
GET /api/auth/me
Authorization: Bearer your_access_token
```

#### 获取活跃会话
```http
GET /api/auth/sessions
Authorization: Bearer your_access_token
```

#### 注销指定会话
```http
POST /api/auth/sessions/revoke
Content-Type: application/json
Authorization: Bearer your_access_token

{
  "sessionId": "session_id"
}
```

#### 注销所有会话
```http
POST /api/auth/sessions/revoke-all
Authorization: Bearer your_access_token
```

#### 强制下线用户（管理员）
```http
POST /api/auth/force-logout
Content-Type: application/json
Authorization: Bearer admin_access_token

{
  "userId": "user_id"
}
```

### 用户相关接口

#### 获取受保护数据
```http
GET /api/users/protected
Authorization: Bearer your_access_token
```

#### 获取管理员数据
```http
GET /api/users/admin
Authorization: Bearer admin_access_token
```

#### 更新个人信息
```http
PUT /api/users/profile
Content-Type: application/json
Authorization: Bearer your_access_token

{
  "name": "新姓名"
}
```

#### 获取所有用户（管理员）
```http
GET /api/users
Authorization: Bearer admin_access_token
```

#### 更新用户角色（管理员）
```http
PUT /api/users/:id/role
Content-Type: application/json
Authorization: Bearer admin_access_token

{
  "role": "admin"  // 或 "user"
}
```

## 🔒 安全设计

### Token安全
- 双Token机制：Access Token（15分钟）+ Refresh Token（7天）
- 所有Token存储在HttpOnly Cookie中，防止XSS攻击
- SameSite=Strict 属性防止CSRF攻击
- Secure 属性在生产环境启用，仅通过HTTPS传输
- Token黑名单机制，支持主动失效

### 密码安全
- 使用 bcryptjs 进行密码哈希，盐轮数12
- 密码哈希存储，永不存储明文密码

### 设备安全
- 登录时记录User-Agent、浏览器、操作系统、IP地址
- 基于浏览器指纹识别新设备
- 新设备登录时发送邮件提醒

### 接口安全
- 统一鉴权中间件，所有受保护接口自动校验
- 登录/注册接口限流（15分钟10次）
- 普通API接口限流（15分钟100次）
- 输入参数使用Zod验证
- Helmet安全头防护
- CORS跨域配置

### 会话管理
- 每个登录设备创建独立会话
- 用户可查看所有活跃会话
- 支持注销单个会话或所有会话
- 管理员可强制下线任意用户
- 会话自动过期清理（基于Token过期时间）

## 🛠️ 开发指南

### 后端开发
```bash
cd backend
npm run dev          # 开发模式（热重载）
npm run build        # 构建生产版本
npm start            # 运行生产版本
npm run seed         # 初始化测试数据
```

### 前端开发
```bash
cd frontend
npm run dev          # 开发模式
npm run build        # 构建生产版本
npm run preview      # 预览生产版本
```

### 环境变量配置

**后端 (.env)**
```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/auth-system

JWT_ACCESS_SECRET=your-access-token-secret
JWT_REFRESH_SECRET=your-refresh-token-secret
JWT_ACCESS_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

EMAIL_HOST=smtp.example.com
EMAIL_PORT=587
EMAIL_USER=your-email@example.com
EMAIL_PASS=your-email-password
EMAIL_FROM=no-reply@example.com

FRONTEND_URL=http://localhost:5173
BCRYPT_SALT_ROUNDS=12
```

## 📧 邮件服务配置

### 开发环境
开发环境下，邮件发送失败时会在控制台打印邮件内容，方便开发调试。

### 生产环境
推荐使用以下邮件服务：
- SendGrid
- Mailgun
- AWS SES
- 企业邮箱SMTP服务

## 🎯 前端功能页面

1. **首页** (`/`) - 展示系统信息和快速入口
2. **登录页** (`/login`) - 用户登录
3. **注册页** (`/register`) - 用户注册
4. **邮箱验证页** (`/verify-email`) - 验证邮箱
5. **账号管理页** (`/account`) - 个人信息、会话管理
6. **管理员面板** (`/admin`) - 用户管理、强制下线

## 🔄 自动刷新Token流程

1. 用户请求受保护接口
2. 后端返回401，错误码为 `TOKEN_INVALID`
3. 前端Axios拦截器自动捕获401响应
4. 调用 `/api/auth/refresh-token` 接口刷新Token
5. 刷新成功后，自动重试原请求
6. 刷新失败时，清除登录状态并跳转登录页
7. 整个过程对用户无感知

## 📝 License

MIT License
