/**
 * Optimisation automatique des médias Cloudinary (format, qualité, largeur).
 * Les autres URL (fichiers locaux, Unsplash…) sont renvoyées telles quelles.
 */
export function cdn(url, { width, video = false } = {}) {
  if (!url) return '';
  if (!url.includes('res.cloudinary.com') || !url.includes('/upload/')) return url;
  const parts = video ? ['q_auto', 'vc_auto'] : ['f_auto', 'q_auto', width ? `w_${width}` : null, 'c_limit'];
  return url.replace('/upload/', `/upload/${parts.filter(Boolean).join(',')}/`);
}

/** Image d'aperçu générée par Cloudinary pour une vidéo */
export function videoPoster(url) {
  if (!url || !url.includes('res.cloudinary.com') || !url.includes('/video/upload/')) return '';
  return url.replace('/upload/', '/upload/so_0.5,f_jpg,q_auto,w_1280/').replace(/\.(mp4|webm|mov)$/i, '.jpg');
}

export const DEFAULT_VIDEO = {
  portrait: '/videos/hero-portrait.mp4',
  landscape: '/videos/hero-landscape.mp4',
  posterPortrait: '/videos/hero-poster.jpg',
  posterLandscape: '/videos/hero-poster-landscape.jpg',
};
