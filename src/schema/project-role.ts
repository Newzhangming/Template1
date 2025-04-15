import type { Prisma } from '../client/prisma';

export const listSelect: Prisma.ProjectRoleSelect = {
  id: true,
  name: true,
  duration: true,
  amount: true,
  area: { select: { id: true, name: true } },
};

export const firstSelect: Prisma.ProjectRoleSelect = {
  id: true,
  name: true,
  duration: true,
  amount: true,
  area: { select: { id: true, name: true } },
};
