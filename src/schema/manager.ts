import type { Prisma } from '@prisma/client';
import { z } from 'zod';

export const managerSchema = z.object({
  name: z.string({ required_error: 'name is required' }).trim().min(2, 'name cannot be empty'),
  id_card: z.string({ required_error: 'id_card is required' }).trim().min(17, 'id_card cannot be empty'),
  cert_name: z.string({ required_error: 'cert_name is required' }).trim().min(1, 'cert_name cannot be empty'),
});

export const managerDeleteSchema = z.object({
  id: z.string().uuid({ message: 'id is not a valid uuid' }),
});

export type Manager = z.infer<typeof managerSchema>;

export const listSelect: Prisma.ManagerSelect = {
  id: true,
  name: true,
  id_card: true,
  cert_name: true,
  cert_status: true,
  projects: {
    select: {
      id: true,
      proj_name: true,
    }
  },
  experiences: {
    select: {
      start_date: true,
      end_date: true,
      desc: true,
      company_id: true,
      company: { select: { name: true, } },
    },
  },
  created_at: true,
  updated_at: false,
};
