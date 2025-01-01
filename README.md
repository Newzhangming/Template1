# Construction Project Manager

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
docker build -t cpm-api -f Dockerfile --no-cache --progress=plain .
```

### Run
```shell
docker rm -f cpm-api;docker run -p 3000:3000 --name api --env-file .env cpm-api:latest
```
