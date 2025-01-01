import { type Context, Hono } from "hono";
import { cors } from "hono/cors";
import { etag } from "hono/etag";
import { logger } from "hono/logger";
import { prettyJSON } from "hono/pretty-json";

import prisma from "./src/client/prisma";
import apiRouter from "./src/router/router";

const app = new Hono();

app.use("*", etag(), logger());
app.use("*", prettyJSON());
app.use("*", cors());

app.get("/", (c) => {
  return c.json({ msg: "Welcome To Hono Api!", });
});

app.get("/seed", (async (c: Context) => {
  await prisma.user.create({
    data:{
      email: `kenny${Math.random()}@mail.com`,
      name: "Kenny",
      password: await Bun.password.hash("123456789", { algorithm: 'bcrypt', cost: 10 })
    }
  });

  return c.json({ msg: "Data Seed" }, 201);
}));

app.mount("/api", apiRouter.fetch);
app.notFound((c) => c.json({ msg: "Not Found" }, 404));

export default { port: process.env.PORT || 3000, fetch: app.fetch };
