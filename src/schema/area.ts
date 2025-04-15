import type { Prisma } from '../client/prisma';

export const listSelect: Prisma.UserSelect = {
  id: true,
  name: true,
};

export const firstSelect: Prisma.UserSelect = {
  id: true,
  name: true,
};
