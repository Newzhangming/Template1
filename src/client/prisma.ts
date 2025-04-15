import Bun from 'bun';

import { type Prisma, PrismaClient, type Project } from '../generated/prisma';

const log: Prisma.LogLevel[] = Bun.env.NODE_ENV === 'local' ? ['query', 'info', 'warn', 'error'] : ['error'];

const prisma = new PrismaClient({ log, errorFormat: Bun.env.NODE_ENV === 'local' ? 'pretty' : 'colorless' });

if (Bun.env.NODE_ENV === 'local') {
  // eslint-disable-next-line @typescript-eslint/ban-ts-comment
  // @ts-ignore
  prisma.$on('query', (e: Prisma.QueryEvent) => {
    // console.log('Query: ' + e.query);
    console.log('Params: ' + e.params);
    console.log('Duration: ' + e.duration + 'ms');
  });
}

export type { Prisma, Project };
export default prisma;
