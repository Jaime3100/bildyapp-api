import { z } from 'zod';
import {
  addressSchema,
  normalizedEmailOptional,
  objectId,
  paginationQuerySchema,
  requiredText,
  softDeleteQuerySchema
} from './common.validator.js';

const clientBodySchema = z.object({
  name: requiredText('El nombre del cliente'),
  cif: requiredText('El CIF/NIF del cliente').transform((value) => value.toUpperCase()),
  email: normalizedEmailOptional,
  phone: z.string().trim().optional(),
  address: addressSchema
});

export const createClientSchema = z.object({ body: clientBodySchema });

export const updateClientSchema = z.object({
  params: z.object({ id: objectId('El cliente') }),
  body: clientBodySchema.partial().refine((data) => Object.keys(data).length > 0, {
    message: 'Debes enviar al menos un campo para actualizar'
  })
});

export const listClientsSchema = z.object({
  query: paginationQuerySchema.extend({
    name: z.string().trim().optional(),
    cif: z.string().trim().transform((value) => value.toUpperCase()).optional()
  })
});

export const clientIdSchema = z.object({
  params: z.object({ id: objectId('El cliente') })
});

export const deleteClientSchema = z.object({
  params: z.object({ id: objectId('El cliente') }),
  query: softDeleteQuerySchema
});
