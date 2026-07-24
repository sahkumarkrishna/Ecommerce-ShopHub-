const cloudinary = require('cloudinary').v2;
const path = require('path');
const fs = require('fs');
const config = require('../config/env');

const UPLOADS_DIR = path.join(__dirname, '../../uploads');
const hasCloudinary = Boolean(config.cloudinary.cloudName && config.cloudinary.apiKey && config.cloudinary.apiSecret);

if (hasCloudinary) {
  cloudinary.config({
    cloud_name: config.cloudinary.cloudName,
    api_key: config.cloudinary.apiKey,
    api_secret: config.cloudinary.apiSecret,
  });
}

function ensureUploadsDir(subfolder) {
  const dir = subfolder ? path.join(UPLOADS_DIR, subfolder) : UPLOADS_DIR;
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return dir;
}

function moveToLocal(filePath, subfolder) {
  const dir = ensureUploadsDir(subfolder);
  const filename = `${Date.now()}-${Math.round(Math.random() * 1e9)}${path.extname(filePath)}`;
  const dest = path.join(dir, filename);
  fs.copyFileSync(filePath, dest);
  try { fs.unlinkSync(filePath); } catch {}
  const sub = subfolder ? `/${subfolder}` : '';
  const baseUrl = `http://localhost:${config.port || 5000}`;
  return {
    url: `${baseUrl}/uploads${sub}/${filename}`,
    publicId: `local/${subfolder ? subfolder + '/' : ''}${filename}`,
    format: path.extname(filename).slice(1),
    width: null,
    height: null,
  };
}

const uploadToCloudinary = async (file, options = {}) => {
  const filePath = typeof file === 'string' ? file : file.path;
  const subfolder = options.folder || 'sales-portal';

  if (hasCloudinary) {
    try {
      const result = await cloudinary.uploader.upload(filePath, {
        folder: subfolder,
        transformation: options.transformation || [],
      });
      try { fs.unlinkSync(filePath); } catch {}
      return {
        url: result.secure_url,
        publicId: result.public_id,
        format: result.format,
        width: result.width,
        height: result.height,
      };
    } catch (err) {
      console.warn(`Cloudinary upload failed (${err.message}), falling back to local storage`);
    }
  }

  return moveToLocal(filePath, subfolder);
};

const deleteFromCloudinary = async (publicIdOrUrl) => {
  if (!publicIdOrUrl) return { result: 'ok' };
  if (!hasCloudinary) {
    return deleteLocalFile(publicIdOrUrl);
  }
  if (publicIdOrUrl.startsWith('local/') || publicIdOrUrl.includes('/uploads/')) {
    return deleteLocalFile(publicIdOrUrl);
  }
  try {
    return await cloudinary.uploader.destroy(publicIdOrUrl);
  } catch {
    return { result: 'ok' };
  }
};

function deleteLocalFile(urlOrId) {
  if (urlOrId.includes('/uploads/')) {
    const urlPath = urlOrId.split('/uploads')[1];
    const filePath = path.join(UPLOADS_DIR, urlPath);
    try { if (fs.existsSync(filePath)) fs.unlinkSync(filePath); } catch {}
    return { result: 'ok' };
  }
  return { result: 'ok' };
}

const uploadMultiple = async (files, options = {}) => {
  const uploads = files.map(file => uploadToCloudinary(file.path || file, options));
  return Promise.all(uploads);
};

module.exports = { uploadToCloudinary, deleteFromCloudinary, uploadMultiple, cloudinary };
