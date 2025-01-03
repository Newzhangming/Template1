# Construction Project Manager

这是一个工程项目经理人才筛选 API 项目

## 技术栈
- Hono.js
- Bun.js
- Prisma Client
- Docker

## 数据存储
- Redis
- PostgreSQL

## 项目结构
- prisma: 数据库模型
- src: 项目源码
- test: 测试用例
- e2e: 端到端测试(http-client)

To install dependencies:

```bash
bun install
```

To run:

```bash
bun run index.ts
```
### Build
```shell
docker build -t cpm-api -f Dockerfile --no-cache --progress=plain .
```

### Run
```shell
docker rm -f cpm-api;docker run -p 3000:3000 --name api --env-file .env cpm-api:latest
```
