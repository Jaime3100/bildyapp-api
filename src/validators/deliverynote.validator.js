import { z } from 'zod';
import { objectId, paginationQuerySchema, requiredText } from './common.validator.js';

const workerSchema = z.object({
  name: requiredText('El nombre del trabajador'),
  hours: z.coerce.number().positive('Las horas del trabajador deben ser mayores que 0')
});

const baseDeliveryNoteSchema = z.object({
  project: objectId('El proyecto'),
  description: requiredText('La descripción'),
  workDate: z.coerce.date({ required_error: 'La fecha del trabajo es obligatoria' })
});

const materialDeliveryNoteSchema = baseDeliveryNoteSchema.extend({
  format: z.literal('material'),
  material: requiredText('El material'),
  quantity: z.coerce.number().positive('La cantidad debe ser mayor que 0'),
  unit: requiredText('La unidad')
});

const hoursDeliveryNoteSchema = baseDeliveryNoteSchema.extend({
  format: z.literal('hours'),
  hours: z.coerce.number().positive('Las horas deben ser mayores que 0').optional(),
  workers: z.array(workerSchema).optional().default([])
});

export const createDeliveryNoteSchema = z.object({
  body: z.discriminatedUnion('format', [materialDeliveryNoteSchema, hoursDeliveryNoteSchema])
    .superRefine((data, ctx) => {
      if (data.format === 'hours' && !data.hours && data.workers.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: 'En un albarán de horas debes indicar hours o workers',
          path: ['hours']
        });
      }
    })
});

export const listDeliveryNotesSchema = z.object({
  query: paginationQuerySchema.extend({
    project: objectId('El proyecto').optional(),
    client: objectId('El cliente').optional(),
    format: z.enum(['material', 'hours']).optional(),
    signed: z.enum(['true', 'false']).transform((value) => value === 'true').optional(),
    from: z.coerce.date().optional(),
    to: z.coerce.date().optional()
  })
});

export const deliveryNoteIdSchema = z.object({
  params: z.object({ id: objectId('El albarán') })
});
