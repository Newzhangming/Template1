import { z } from 'zod';

export const IdSchema = z.object({
  id: z.string().uuid({ message: 'ID 必须是有效的 UUID' }),
});

export const uuidRegex = /^[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}$/;
