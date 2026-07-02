import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { v2 as cloudinary } from 'cloudinary';
import { config, hasCloudinaryConfig } from '../config/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const uploadsRoot = path.join(__dirname, '../../uploads');

if (hasCloudinaryConfig()) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret
  });
}

const uploadToCloudinary = (buffer, { folder, publicId, resourceType }) => new Promise((resolve, reject) => {
  const stream = cloudinary.uploader.upload_stream(
    {
      folder,
      public_id: publicId,
      resource_type: resourceType,
      overwrite: true
    },
    (error, result) => {
      if (error) return reject(error);
      resolve(result.secure_url);
    }
  );

  stream.end(buffer);
});

const saveLocal = async (buffer, { folder, filename }) => {
  const directory = path.join(uploadsRoot, folder);
  await fs.mkdir(directory, { recursive: true });
  const filepath = path.join(directory, filename);
  await fs.writeFile(filepath, buffer);
  return `/uploads/${folder}/${filename}`;
};

export const uploadBuffer = async (buffer, { folder = 'generated', filename, mimetype = 'application/octet-stream' }) => {
  if (hasCloudinaryConfig()) {
    const resourceType = mimetype === 'application/pdf' ? 'raw' : 'image';
    const publicId = path.parse(filename).name;
    return uploadToCloudinary(buffer, {
      folder: `${config.cloudinary.folder}/${folder}`,
      publicId,
      resourceType
    });
  }

  return saveLocal(buffer, { folder, filename });
};

export const getLocalFilePathFromUrl = (url) => {
  if (!url?.startsWith('/uploads/')) return null;
  return path.join(uploadsRoot, url.replace('/uploads/', ''));
};
