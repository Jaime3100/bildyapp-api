import { Client } from '../models/Client.js';
import { Project } from '../models/Project.js';
import { AppError } from '../utils/AppError.js';
import { escapeRegex, getPagination, normalizeSort, paginatedResponse } from '../utils/query.js';
import { emitToCompany } from '../services/socket.service.js';

const findClientInCompany = async (id, company, deleted = false) => {
  const client = await Client.findOne({ _id: id, company, deleted });
  if (!client) throw AppError.notFound('Cliente no encontrado');
  return client;
};

export const createClient = async (req, res) => {
  const exists = await Client.findOne({
    company: req.user.company,
    cif: req.body.cif,
    deleted: false
  });

  if (exists) {
    throw AppError.conflict('Ya existe un cliente activo con ese CIF/NIF en esta compañía');
  }

  const client = await Client.create({
    ...req.body,
    user: req.user._id,
    company: req.user.company
  });

  emitToCompany(req.user.company, 'client:new', { clientId: client._id.toString(), name: client.name });

  res.status(201).json({ success: true, data: { client } });
};

export const updateClient = async (req, res) => {
  const client = await findClientInCompany(req.params.id, req.user.company);

  if (req.body.cif && req.body.cif !== client.cif) {
    const exists = await Client.findOne({
      company: req.user.company,
      cif: req.body.cif,
      deleted: false,
      _id: { $ne: client._id }
    });

    if (exists) throw AppError.conflict('Ya existe otro cliente con ese CIF/NIF en esta compañía');
  }

  Object.assign(client, req.body);
  await client.save();

  res.json({ success: true, data: { client } });
};

export const listClients = async (req, res) => {
  const { page, limit, skip } = getPagination(req.validatedQuery);
  const { name, cif } = req.validatedQuery;
  const query = { company: req.user.company, deleted: false };

  if (name) query.name = { $regex: escapeRegex(name), $options: 'i' };
  if (cif) query.cif = cif;

  const sort = normalizeSort(req.validatedQuery.sort, ['createdAt', 'updatedAt', 'name', 'cif']);

  const [items, totalItems] = await Promise.all([
    Client.find(query).sort(sort).skip(skip).limit(limit),
    Client.countDocuments(query)
  ]);

  res.json({ success: true, data: paginatedResponse({ items, totalItems, page, limit }) });
};

export const getClient = async (req, res) => {
  const client = await findClientInCompany(req.params.id, req.user.company);
  res.json({ success: true, data: { client } });
};

export const deleteClient = async (req, res) => {
  const client = await findClientInCompany(req.params.id, req.user.company);

  const projectCount = await Project.countDocuments({ client: client._id, company: req.user.company, deleted: false });
  if (!req.validatedQuery.soft && projectCount > 0) {
    throw AppError.conflict('No se puede borrar definitivamente un cliente con proyectos activos');
  }

  if (req.validatedQuery.soft) {
    client.deleted = true;
    await client.save();
  } else {
    await Client.deleteOne({ _id: client._id });
  }

  res.json({ success: true, message: req.validatedQuery.soft ? 'Cliente archivado correctamente' : 'Cliente borrado definitivamente' });
};

export const listArchivedClients = async (req, res) => {
  const clients = await Client.find({ company: req.user.company, deleted: true }).sort('-updatedAt');
  res.json({ success: true, data: { clients } });
};

export const restoreClient = async (req, res) => {
  const client = await findClientInCompany(req.params.id, req.user.company, true);

  const exists = await Client.findOne({
    company: req.user.company,
    cif: client.cif,
    deleted: false,
    _id: { $ne: client._id }
  });

  if (exists) throw AppError.conflict('No se puede restaurar porque ya existe un cliente activo con ese CIF/NIF');

  client.deleted = false;
  await client.save();

  res.json({ success: true, data: { client } });
};
