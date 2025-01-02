# Construction Project Manager

这是一个工程项目经理人才筛选 API 项目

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
