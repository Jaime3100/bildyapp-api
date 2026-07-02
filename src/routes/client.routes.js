import { Router } from 'express';
import {
  createClient,
  deleteClient,
  getClient,
  listArchivedClients,
  listClients,
  restoreClient,
  updateClient
} from '../controllers/client.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireCompany } from '../middleware/company.middleware.js';
import { validate } from '../middleware/validate.js';
import {
  clientIdSchema,
  createClientSchema,
  deleteClientSchema,
  listClientsSchema,
  updateClientSchema
} from '../validators/client.validator.js';

export const clientRouter = Router();

clientRouter.use(authenticate, requireCompany);

clientRouter.post('/', validate(createClientSchema), createClient);
clientRouter.get('/', validate(listClientsSchema), listClients);
clientRouter.get('/archived', listArchivedClients);
clientRouter.get('/:id', validate(clientIdSchema), getClient);
clientRouter.put('/:id', validate(updateClientSchema), updateClient);
clientRouter.delete('/:id', validate(deleteClientSchema), deleteClient);
clientRouter.patch('/:id/restore', validate(clientIdSchema), restoreClient);
