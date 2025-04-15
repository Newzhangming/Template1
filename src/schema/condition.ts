import type { Prisma } from '../client/prisma';

export const listSelect: Prisma.ConditionSelect = {
  id: true,
  content: true,
  desc: true,
  area: { select: { name: true } },
  role: { select: { name: true } },
};

export const firstSelect: Prisma.ConditionSelect = {
  id: true,
  content: true,
  desc: true,
  area_id: true,
  role_id: true,
  area: { select: { name: true } },
  role: { select: { name: true } },
};
