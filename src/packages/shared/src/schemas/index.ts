import { z } from 'zod';

export const currencySchema = z.enum(['PKR', 'USD', 'GBP']);

export const moneySchema = z.object({
  amount: z.string().regex(/^\d+(\.\d{1,4})?$/, 'Invalid decimal amount'),
  currency: currencySchema,
});

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const uuidSchema = z.string().uuid();

export const cnicSchema = z.string().regex(/^\d{5}-\d{7}-\d$/, 'Invalid CNIC format');

export const pakistanPhoneSchema = z.string().regex(/^\+92\d{10}$/, 'Must be a valid Pakistani phone number');
