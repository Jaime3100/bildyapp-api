import { Client } from '../models/Client.js';
import { DeliveryNote } from '../models/DeliveryNote.js';
import { Project } from '../models/Project.js';
import { emitToCompany } from '../services/socket.service.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, getPagination, normalizeSort, paginatedResponse } from '../utils/query.js';

const findProjectInCompany = async (id, company, deleted = false) => {
  const project = await Project.findOne({ _id: id, company, deleted }).populate('client');
  if (!project) throw AppError.notFound('Proyecto no encontrado');
  return project;
};

const assertClientBelongsToCompany = async (clientId, company) => {
  const client = await Client.findOne({ _id: clientId, company, deleted: false });
  if (!client) throw AppError.badRequest('El cliente indicado no existe en esta compañía');
  return client;
};

export const createProject = async (req, res) => {
  await assertClientBelongsToCompany(req.body.client, req.user.company);

  const exists = await Project.findOne({
    company: req.user.company,
    projectCode: req.body.projectCode,
    deleted: false
  });

  if (exists) throw AppError.conflict('Ya existe un proyecto activo con ese código en esta compañía');

  const project = await Project.create({
    ...req.body,
    user: req.user._id,
    company: req.user.company
  });

  const populatedProject = await Project.findById(project._id).populate('client');

  emitToCompany(req.user.company, 'project:new', {
    projectId: project._id.toString(),
    name: project.name,
    client: project.client.toString()
  });

  res.status(201).json({ success: true, data: { project: populatedProject } });
};

export const updateProject = async (req, res) => {
  const project = await findProjectInCompany(req.params.id, req.user.company);

  if (req.body.client) {
    await assertClientBelongsToCompany(req.body.client, req.user.company);
  }

  if (req.body.projectCode && req.body.projectCode !== project.projectCode) {
    const exists = await Project.findOne({
      company: req.user.company,
      projectCode: req.body.projectCode,
      deleted: false,
      _id: { $ne: project._id }
    });

    if (exists) throw AppError.conflict('Ya existe otro proyecto con ese código en esta compañía');
  }

  Object.assign(project, req.body);
  await project.save();

  const populatedProject = await Project.findById(project._id).populate('client');
  res.json({ success: true, data: { project: populatedProject } });
};

export const listProjects = async (req, res) => {
  const { page, limit, skip } = getPagination(req.validatedQuery);
  const { client, name, active } = req.validatedQuery;
  const query = { company: req.user.company, deleted: false };

  if (client) query.client = client;
  if (name) query.name = { $regex: escapeRegex(name), $options: 'i' };
  if (typeof active === 'boolean') query.active = active;

  const sort = normalizeSort(req.validatedQuery.sort, ['createdAt', 'updatedAt', 'name', 'projectCode', 'active']);

  const [items, totalItems] = await Promise.all([
    Project.find(query).populate('client').sort(sort).skip(skip).limit(limit),
    Project.countDocuments(query)
  ]);

  res.json({ success: true, data: paginatedResponse({ items, totalItems, page, limit }) });
};

export const getProject = async (req, res) => {
  const project = await findProjectInCompany(req.params.id, req.user.company);
  res.json({ success: true, data: { project } });
};

export const deleteProject = async (req, res) => {
  const project = await findProjectInCompany(req.params.id, req.user.company);

  const deliveryCount = await DeliveryNote.countDocuments({ project: project._id, company: req.user.company, deleted: false });
  if (!req.validatedQuery.soft && deliveryCount > 0) {
    throw AppError.conflict('No se puede borrar definitivamente un proyecto con albaranes activos');
  }

  if (req.validatedQuery.soft) {
    project.deleted = true;
    await project.save();
  } else {
    await Project.deleteOne({ _id: project._id });
  }

  res.json({ success: true, message: req.validatedQuery.soft ? 'Proyecto archivado correctamente' : 'Proyecto borrado definitivamente' });
};

export const listArchivedProjects = async (req, res) => {
  const projects = await Project.find({ company: req.user.company, deleted: true }).populate('client').sort('-updatedAt');
  res.json({ success: true, data: { projects } });
};

export const restoreProject = async (req, res) => {
  const project = await findProjectInCompany(req.params.id, req.user.company, true);

  const client = await Client.findOne({ _id: project.client, company: req.user.company, deleted: false });
  if (!client) throw AppError.conflict('No se puede restaurar porque el cliente asociado está archivado o no existe');

  const exists = await Project.findOne({
    company: req.user.company,
    projectCode: project.projectCode,
    deleted: false,
    _id: { $ne: project._id }
  });

  if (exists) throw AppError.conflict('No se puede restaurar porque ya existe un proyecto activo con ese código');

  project.deleted = false;
  await project.save();

  const populatedProject = await Project.findById(project._id).populate('client');
  res.json({ success: true, data: { project: populatedProject } });
};
