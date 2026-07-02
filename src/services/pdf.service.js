import fs from 'node:fs';
import PDFDocument from 'pdfkit';
import sharp from 'sharp';
import { getLocalFilePathFromUrl } from './storage.service.js';

const writeAddress = (doc, label, address) => {
  if (!address) return;
  doc.fontSize(10).text(label, { continued: false });
  doc.text(`${address.street}, ${address.number}`);
  doc.text(`${address.postal} ${address.city}, ${address.province}`);
};

const collectPdf = (doc) => new Promise((resolve, reject) => {
  const chunks = [];
  doc.on('data', (chunk) => chunks.push(chunk));
  doc.on('end', () => resolve(Buffer.concat(chunks)));
  doc.on('error', reject);
});

export const generateDeliveryNotePdf = async (deliveryNote) => {
  const note = deliveryNote.toObject ? deliveryNote.toObject() : deliveryNote;
  const doc = new PDFDocument({ margin: 50, size: 'A4' });
  const pdfPromise = collectPdf(doc);

  doc.fontSize(20).text('BildyApp - Albarán', { align: 'center' });
  doc.moveDown();

  doc.fontSize(12).text(`Albarán ID: ${note._id}`);
  doc.text(`Fecha de trabajo: ${new Date(note.workDate).toLocaleDateString('es-ES')}`);
  doc.text(`Formato: ${note.format === 'hours' ? 'Horas' : 'Materiales'}`);
  doc.text(`Estado: ${note.signed ? 'Firmado' : 'Pendiente de firma'}`);
  doc.moveDown();

  doc.fontSize(14).text('Compañía / usuario', { underline: true });
  doc.fontSize(11).text(`Usuario: ${note.user?.fullName ?? `${note.user?.name ?? ''} ${note.user?.lastName ?? ''}`.trim() ?? 'N/D'}`);
  doc.text(`Email usuario: ${note.user?.email ?? 'N/D'}`);
  doc.moveDown();

  doc.fontSize(14).text('Cliente', { underline: true });
  doc.fontSize(11).text(`Nombre: ${note.client?.name ?? 'N/D'}`);
  doc.text(`CIF/NIF: ${note.client?.cif ?? 'N/D'}`);
  doc.text(`Email: ${note.client?.email ?? 'N/D'}`);
  writeAddress(doc, 'Dirección:', note.client?.address);
  doc.moveDown();

  doc.fontSize(14).text('Proyecto', { underline: true });
  doc.fontSize(11).text(`Nombre: ${note.project?.name ?? 'N/D'}`);
  doc.text(`Código: ${note.project?.projectCode ?? 'N/D'}`);
  doc.text(`Email: ${note.project?.email ?? 'N/D'}`);
  writeAddress(doc, 'Dirección:', note.project?.address);
  doc.moveDown();

  doc.fontSize(14).text('Detalle del albarán', { underline: true });
  doc.fontSize(11).text(`Descripción: ${note.description}`);

  if (note.format === 'material') {
    doc.text(`Material: ${note.material}`);
    doc.text(`Cantidad: ${note.quantity} ${note.unit}`);
  } else {
    if (note.hours) doc.text(`Horas totales: ${note.hours}`);
    if (note.workers?.length) {
      doc.moveDown(0.5);
      doc.text('Trabajadores:');
      note.workers.forEach((worker) => doc.text(`- ${worker.name}: ${worker.hours} horas`));
    }
  }

  if (note.signed) {
    doc.moveDown();
    doc.fontSize(14).text('Firma', { underline: true });
    doc.fontSize(11).text(`Firmado el: ${new Date(note.signedAt).toLocaleString('es-ES')}`);

    const signaturePath = getLocalFilePathFromUrl(note.signatureUrl);
    if (signaturePath && fs.existsSync(signaturePath)) {
      try {
        const signatureBuffer = await sharp(signaturePath)
          .resize({ width: 800, withoutEnlargement: true })
          .png()
          .toBuffer();
        doc.moveDown(0.5);
        doc.image(signatureBuffer, { fit: [220, 100] });
      } catch {
        doc.text(`Firma almacenada en: ${note.signatureUrl}`);
      }
    } else if (note.signatureUrl) {
      doc.text(`Firma almacenada en: ${note.signatureUrl}`);
    }
  }

  doc.end();
  return pdfPromise;
};
