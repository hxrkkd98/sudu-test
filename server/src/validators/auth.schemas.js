import { z } from 'zod';

const email = z
  .string({ error: 'email is required' })
  .trim()
  .toLowerCase()
  .pipe(z.email('A valid email is required'));

export const registerBody = z.object({
  email,
  password: z.string({ error: 'password is required' }).min(8, 'Password must be at least 8 characters').max(128),
  name: z.string().trim().max(100).optional(),
});

export const loginBody = z.object({
  email,
  password: z.string({ error: 'password is required' }).min(1, 'password is required'),
});
