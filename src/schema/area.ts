import type { Prisma } from '@prisma/client';

export const listSelect: Prisma.UserSelect = {
  id: true,
  name: true,
};

export const firstSelect: Prisma.UserSelect = {
  id: true,
  name: true,
};
