import { Prisma, PrismaClient } from '@prisma/client';

import { formatToSec } from "../utils/date.ts";

const prisma = new PrismaClient({
  log: ['info', 'error', 'query', 'warn'],
  errorFormat: 'pretty'
});

export const prismaProject = prisma.$extends({
  result: {
    project: {
      created_at: { needs: { created_at: true }, compute: (data: { created_at: Date }) => formatToSec(data.created_at) },
      updated_at: { needs: { updated_at: true }, compute: (data: { updated_at: Date }) => formatToSec(data.updated_at) },
    },
  },
});

export type { Prisma };
export default prisma;
