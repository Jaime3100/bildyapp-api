import { Router } from 'express';
import {
  createDeliveryNote,
  deleteDeliveryNote,
  downloadDeliveryNotePdf,
  getDeliveryNote,
  listDeliveryNotes,
  signDeliveryNote
} from '../controllers/deliverynote.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireCompany } from '../middleware/company.middleware.js';
import { uploadSignature } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import {
  createDeliveryNoteSchema,
  deliveryNoteIdSchema,
  listDeliveryNotesSchema
} from '../validators/deliverynote.validator.js';

export const deliveryNoteRouter = Router();

deliveryNoteRouter.use(authenticate, requireCompany);

deliveryNoteRouter.post('/', validate(createDeliveryNoteSchema), createDeliveryNote);
deliveryNoteRouter.get('/', validate(listDeliveryNotesSchema), listDeliveryNotes);
deliveryNoteRouter.get('/pdf/:id', validate(deliveryNoteIdSchema), downloadDeliveryNotePdf);
deliveryNoteRouter.get('/:id', validate(deliveryNoteIdSchema), getDeliveryNote);
deliveryNoteRouter.patch('/:id/sign', validate(deliveryNoteIdSchema), uploadSignature.single('signature'), signDeliveryNote);
deliveryNoteRouter.delete('/:id', validate(deliveryNoteIdSchema), deleteDeliveryNote);
