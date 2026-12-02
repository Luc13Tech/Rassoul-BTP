import { post, AdminError } from './api.js';

const MAX_VIDEO = 100 * 1024 * 1024; // limite d'un envoi simple Cloudinary
const MAX_IMAGE = 15 * 1024 * 1024;

/**
 * Envoie un fichier directement du navigateur vers Cloudinary (signature fournie
 * par l'API), puis l'enregistre dans la médiathèque. Retourne un objet média
 * { url, publicId, resourceType, width, height }.
 */
export async function uploadFile(file, { folder = 'divers', onProgress } = {}) {
  const resourceType = file.type.startsWith('video/') ? 'video' : 'image';
  if (!file.type.startsWith('video/') && !file.type.startsWith('image/')) {
    throw new AdminError(400, `« ${file.name} » n’est ni une image ni une vidéo.`);
  }
  const max = resourceType === 'video' ? MAX_VIDEO : MAX_IMAGE;
  if (file.size > max) {
    throw new AdminError(413, `« ${file.name} » dépasse ${Math.round(max / 1024 / 1024)} Mo. Compressez-le avant l’envoi.`);
  }

  const sig = await post('/admin/media/signature', { resourceType, folder });
  const form = new FormData();
  form.append('file', file);
  form.append('api_key', sig.apiKey);
  form.append('timestamp', sig.timestamp);
  form.append('signature', sig.signature);
  form.append('folder', sig.folder);

  const result = await new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', sig.uploadUrl);
    xhr.upload.onprogress = (e) => e.lengthComputable && onProgress?.(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      let data = {};
      try {
        data = JSON.parse(xhr.responseText);
      } catch {
        /* réponse vide */
      }
      if (xhr.status >= 200 && xhr.status < 300) resolve(data);
      else reject(new AdminError(xhr.status, data.error?.message || 'Envoi vers Cloudinary refusé.'));
    };
    xhr.onerror = () => reject(new AdminError(0, 'Connexion interrompue pendant l’envoi.'));
    xhr.send(form);
  });

  await post('/admin/media', { publicId: result.public_id, resourceType, originalName: file.name.slice(0, 200) });
  return {
    url: result.secure_url,
    publicId: result.public_id,
    resourceType,
    width: result.width,
    height: result.height,
  };
}
