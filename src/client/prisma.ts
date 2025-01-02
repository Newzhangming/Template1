import { Prisma, PrismaClient } from "@prisma/client";
import Bun from "bun";

import { formatToSec } from "../utils/date.ts";

const log: Prisma.LogLevel[] =
  Bun.env.NODE_ENV === "local" ? ["info", "query"] : [];

const prisma = new PrismaClient({
  log: ["warn", "error", ...log],
  errorFormat: "pretty",
});

export const prismaProject = prisma.$extends({
  result: {
    project: {
      created_at: {
        needs: { created_at: true },
        compute: (data: { created_at: Date }) => formatToSec(data.created_at),
      },
      updated_at: {
        needs: { updated_at: true },
        compute: (data: { updated_at: Date }) => formatToSec(data.updated_at),
      },
    },
  },
});

export type { Prisma };
export default prisma;
