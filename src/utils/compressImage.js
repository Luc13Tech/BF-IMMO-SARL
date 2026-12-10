/**
 * Réduit une photo de téléphone (souvent 4 à 8 Mo) avant l'envoi :
 * 1 920 px maximum, JPEG qualité 0,85. Plus rapide sur la 4G et sous la
 * limite du serveur. Si la réduction échoue, la photo d'origine est envoyée.
 */
export async function compressImage(file, maxSide = 1920, quality = 0.85) {
  try {
    if (!file.type.startsWith('image/') || file.type === 'image/gif') return file;
    const url = URL.createObjectURL(file);
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = reject;
      i.src = url;
    });
    URL.revokeObjectURL(url);

    const ratio = Math.min(1, maxSide / Math.max(img.width, img.height));
    if (ratio === 1 && file.size < 1.5 * 1024 * 1024) return file;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(img.width * ratio);
    canvas.height = Math.round(img.height * ratio);
    canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.[^.]+$/, '') + '.jpg', { type: 'image/jpeg' });
  } catch {
    return file;
  }
}
