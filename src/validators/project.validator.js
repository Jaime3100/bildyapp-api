import { z } from 'zod';
import {
  addressSchema,
  normalizedEmailOptional,
  objectId,
  paginationQuerySchema,
  requiredText,
  softDeleteQuerySchema
} from './common.validator.js';

const projectBodySchema = z.object({
  client: objectId('El cliente'),
  name: requiredText('El nombre del proyecto'),
  projectCode: requiredText('El código del proyecto').transform((value) => value.toUpperCase()),
  address: addressSchema,
  email: normalizedEmailOptional,
  notes: z.string().trim().optional(),
  active: z.boolean().optional().default(true)
});

export const createProjectSchema = z.object({ body: projectBodySchema });

export const updateProjectSchema = z.object({
  params: z.object({ id: objectId('El proyecto') }),
  body: projectBodySchema.partial().refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar'
  })
});

export const listProjectsSchema = z.object({
  query: paginationQuerySchema.extend({
    client: objectId('El cliente').optional(),
    name: z.string().trim().optional(),
    active: z.enum(['true', 'false']).transform((value) => value === 'true').optional()
  })
});

export const projectIdSchema = z.object({
  params: z.object({ id: objectId('El proyecto') })
});

export const deleteProjectSchema = z.object({
  params: z.object({ id: objectId('El proyecto') }),
  query: softDeleteQuerySchema
});
