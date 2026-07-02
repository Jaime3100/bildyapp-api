import sharp from 'sharp';
import { DeliveryNote } from '../models/DeliveryNote.js';
import { Project } from '../models/Project.js';
import { generateDeliveryNotePdf } from '../services/pdf.service.js';
import { emitToCompany } from '../services/socket.service.js';
import { uploadBuffer } from '../services/storage.service.js';
import { AppError } from '../utils/AppError.js';
import { getPagination, normalizeSort, paginatedResponse } from '../utils/query.js';

const populateDeliveryNote = (query) => query
  .populate('user', 'email name lastName fullName')
  .populate('client')
  .populate('project');

const findDeliveryNoteInCompany = async (id, company, deleted = false) => {
  const note = await populateDeliveryNote(DeliveryNote.findOne({ _id: id, company, deleted }));
  if (!note) throw AppError.notFound('Albarán no encontrado');
  return note;
};

const assertProjectBelongsToCompany = async (projectId, company) => {
  const project = await Project.findOne({ _id: projectId, company, deleted: false }).populate('client');
  if (!project) throw AppError.badRequest('El proyecto indicado no existe en esta compañía');
  if (!project.client || project.client.deleted) throw AppError.badRequest('El cliente del proyecto no está activo');
  return project;
};

export const createDeliveryNote = async (req, res) => {
  const project = await assertProjectBelongsToCompany(req.body.project, req.user.company);

  const payload = {
    ...req.body,
    user: req.user._id,
    company: req.user.company,
    client: project.client._id,
    project: project._id
  };

  if (payload.format === 'material') {
    payload.hours = null;
    payload.workers = [];
  }

  if (payload.format === 'hours') {
    payload.material = null;
    payload.quantity = null;
    payload.unit = null;
  }

  const deliveryNote = await DeliveryNote.create(payload);
  const populatedNote = await findDeliveryNoteInCompany(deliveryNote._id, req.user.company);

  emitToCompany(req.user.company, 'deliverynote:new', {
    deliveryNoteId: deliveryNote._id.toString(),
    project: project._id.toString(),
    client: project.client._id.toString(),
    format: deliveryNote.format
  });

  res.status(201).json({ success: true, data: { deliveryNote: populatedNote } });
};

export const listDeliveryNotes = async (req, res) => {
  const { page, limit, skip } = getPagination(req.validatedQuery);
  const { project, client, format, signed, from, to } = req.validatedQuery;
  const query = { company: req.user.company, deleted: false };

  if (project) query.project = project;
  if (client) query.client = client;
  if (format) query.format = format;
  if (typeof signed === 'boolean') query.signed = signed;
  if (from || to) {
    query.workDate = {};
    if (from) query.workDate.$gte = from;
    if (to) query.workDate.$lte = to;
  }

  const sort = normalizeSort(req.validatedQuery.sort, ['createdAt', 'updatedAt', 'workDate', 'format', 'signed']);

  const [items, totalItems] = await Promise.all([
    populateDeliveryNote(DeliveryNote.find(query)).sort(sort).skip(skip).limit(limit),
    DeliveryNote.countDocuments(query)
  ]);

  res.json({ success: true, data: paginatedResponse({ items, totalItems, page, limit }) });
};

export const getDeliveryNote = async (req, res) => {
  const deliveryNote = await findDeliveryNoteInCompany(req.params.id, req.user.company);
  res.json({ success: true, data: { deliveryNote } });
};

export const downloadDeliveryNotePdf = async (req, res) => {
  const deliveryNote = await findDeliveryNoteInCompany(req.params.id, req.user.company);
  const pdfBuffer = await generateDeliveryNotePdf(deliveryNote);

  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', `attachment; filename="albaran-${deliveryNote._id}.pdf"`);
  res.send(pdfBuffer);
};

export const signDeliveryNote = async (req, res) => {
  const deliveryNote = await findDeliveryNoteInCompany(req.params.id, req.user.company);

  if (deliveryNote.signed) {
    throw AppError.conflict('El albarán ya está firmado');
  }

  if (!req.file) {
    throw AppError.badRequest('Debes subir una imagen de firma en el campo signature');
  }

  const optimizedSignature = await sharp(req.file.buffer)
    .resize({ width: 800, withoutEnlargement: true })
    .png()
    .toBuffer();

  const signatureUrl = await uploadBuffer(optimizedSignature, {
    folder: 'signatures',
    filename: `signature-${deliveryNote._id}.png`,
    mimetype: 'image/png'
  });

  deliveryNote.signed = true;
  deliveryNote.signedAt = new Date();
  deliveryNote.signatureUrl = signatureUrl;
  await deliveryNote.save();

  const signedNote = await findDeliveryNoteInCompany(deliveryNote._id, req.user.company);
  const pdfBuffer = await generateDeliveryNotePdf(signedNote);
  const pdfUrl = await uploadBuffer(pdfBuffer, {
    folder: 'generated',
    filename: `albaran-${deliveryNote._id}.pdf`,
    mimetype: 'application/pdf'
  });

  signedNote.pdfUrl = pdfUrl;
  await signedNote.save();

  emitToCompany(req.user.company, 'deliverynote:signed', {
    deliveryNoteId: signedNote._id.toString(),
    signatureUrl,
    pdfUrl
  });

  res.json({ success: true, data: { deliveryNote: signedNote } });
};

export const deleteDeliveryNote = async (req, res) => {
  const deliveryNote = await findDeliveryNoteInCompany(req.params.id, req.user.company);

  if (deliveryNote.signed) {
    throw AppError.conflict('No se puede borrar un albarán firmado');
  }

  await DeliveryNote.deleteOne({ _id: deliveryNote._id });
  res.json({ success: true, message: 'Albarán borrado correctamente' });
};
