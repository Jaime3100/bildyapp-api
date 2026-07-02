import { Router } from 'express';
import {
  createProject,
  deleteProject,
  getProject,
  listArchivedProjects,
  listProjects,
  restoreProject,
  updateProject
} from '../controllers/project.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireCompany } from '../middleware/company.middleware.js';
import { validate } from '../middleware/validate.js';
import {
  createProjectSchema,
  deleteProjectSchema,
  listProjectsSchema,
  projectIdSchema,
  updateProjectSchema
} from '../validators/project.validator.js';

export const projectRouter = Router();

projectRouter.use(authenticate, requireCompany);

projectRouter.post('/', validate(createProjectSchema), createProject);
projectRouter.get('/', validate(listProjectsSchema), listProjects);
projectRouter.get('/archived', listArchivedProjects);
projectRouter.get('/:id', validate(projectIdSchema), getProject);
projectRouter.put('/:id', validate(updateProjectSchema), updateProject);
projectRouter.delete('/:id', validate(deleteProjectSchema), deleteProject);
projectRouter.patch('/:id/restore', validate(projectIdSchema), restoreProject);
