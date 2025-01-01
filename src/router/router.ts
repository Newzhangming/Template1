import { Hono } from "hono";

import { AuthController } from "../controllers/auth";
import { ProjectsController } from "../controllers/project.ts";
import { UsersController } from "../controllers/users";

const app = new Hono();
const userController = new UsersController;
const authController = new AuthController;
const project = new ProjectsController();

app.post("/v1/login", authController.login);

// app.use('/v1/users/*', jwt({ secret: Bun.env.JWT_SECRET as string }));
app.get("/v1/users", userController.getAll);
app.post("/v1/users", userController.createUsers);
// projects
app.get("/v1/projects", project.findMany);
app.post("/v1/project", project.create);

export default app;
