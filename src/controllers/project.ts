import type { Context } from "hono";

import prisma, { type Prisma, prismaProject } from "../client/prisma";
import {
  createSchema,
  createSelect,
  listSelect,
  type ProjectCreate,
} from "../schema/projects";

export class ProjectsController {
  async findFirst(c: Context) {
    try {
      const { proj_name, proj_no, id } = c.req.query();
      const where: Prisma.ProjectWhereInput = {};
      if (proj_name) {
        where.proj_name = proj_name;
      }
      if (proj_no) {
        where.proj_no = proj_no;
      }
      if (id) {
        where.id = id;
      }
      const orderBy: Prisma.ProjectOrderByWithRelationInput = {};
      const prismaArgs: Prisma.ProjectFindFirstArgs = {
        select: listSelect,
        where,
        orderBy,
      };
      const result = await prismaProject.project.findFirst(prismaArgs);
      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  async findMany(c: Context) {
    try {
      const where: Prisma.ProjectWhereInput = {};
      const prismaArgs: Prisma.ProjectFindManyArgs = {
        select: listSelect,
        where,
        orderBy: { id: "desc" },
      };
      const [result, total] = await Promise.all([
        prismaProject.project.findMany(prismaArgs),
        prisma.project.count({ where }),
      ]);
      return c.json({ msg: "success", total, data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }

  public async create(c: Context) {
    try {
      const body: ProjectCreate = await c.req.json();
      const { success, error, data } = createSchema.safeParse(body);
      if (!success) {
        return c.json({ msg: error }, 200);
      }

      const prismaArgs: Prisma.ProjectCreateArgs = {
        select: createSelect,
        data,
      };
      const result = await prismaProject.project.create(prismaArgs);

      return c.json({ msg: "success", data: result }, 200);
    } catch (e: unknown) {
      console.error(`Error: ${e}`);
      return c.json({ msg: e }, 200);
    }
  }
}
