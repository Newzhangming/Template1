# hono-boilerplate

My experimental project, crafting boilerplate for honojs & prisma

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
docker build -t hono-api -f Dockerfile --no-cache --progress=plain .
```

### Run
```shell
docker rm -f api;docker run -p 3000:3000 --name api --env-file .env hono-api:latest
```

This project was created using `bun init` in bun v1.1.42. [Bun](https://bun.sh) is a fast all-in-one JavaScript runtime.
