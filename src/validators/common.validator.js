import { z } from 'zod';

export const objectId = (field = 'id') => z
  .string({ required_error: `${field} es obligatorio` })
  .regex(/^[0-9a-fA-F]{24}$/, `${field} no es un ObjectId válido`);

export const requiredText = (field) => z
  .string({ required_error: `${field} es obligatorio` })
  .trim()
  .min(1, `${field} no puede estar vacío`);

export const normalizedEmailOptional = z
  .string()
  .trim()
  .email('El email no tiene un formato válido')
  .transform((email) => email.toLowerCase())
  .optional();

export const addressSchema = z.object({
  street: requiredText('La calle'),
  number: requiredText('El número'),
  postal: requiredText('El código postal'),
  city: requiredText('La ciudad'),
  province: requiredText('La provincia')
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional().default(1),
  limit: z.coerce.number().int().min(1).max(100).optional().default(10),
  sort: z.string().trim().optional().default('-createdAt')
});

export const softDeleteQuerySchema = z.object({
  soft: z
    .enum(['true', 'false'])
    .optional()
    .default('true')
    .transform((value) => value === 'true')
});
