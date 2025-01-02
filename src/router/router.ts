import Bun from "bun";
import { Hono } from "hono";
import { jwt } from "hono/jwt";
import { poweredBy } from "hono/powered-by";
import { secureHeaders } from "hono/secure-headers";

import { AuthController } from "../controllers/auth";
import { ProjectsController } from "../controllers/project.ts";
import { UsersController } from "../controllers/users";
import { checkHeader } from "./check.ts";

const app = new Hono();
app.use(secureHeaders());
app.use(poweredBy());

const userController = new UsersController();
const authController = new AuthController();
const project = new ProjectsController();

app.post("/v1/login", authController.login);

app.use("/v1/users/*", jwt({ secret: Bun.env.JWT_SECRET as string }));
app.get("/v1/users", userController.getAll);
app.post("/v1/users", userController.createUsers);
// projects
app.use("/v1/projects", checkHeader);
app.use("/v1/project", checkHeader);
app.get("/v1/projects", project.findMany);
app.get("/v1/project", project.findFirst);
app.post("/v1/project", project.create);

export default app;
