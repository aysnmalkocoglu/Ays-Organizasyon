const MAX_DATA_URL_LENGTH = 260_000;

export type PhotoUploadErrorCode =
  | 'unsupportedFormat'
  | 'fileTooLarge'
  | 'loadFailed'
  | 'canvasUnsupported';

const PHOTO_UPLOAD_ERROR_MESSAGES: Record<PhotoUploadErrorCode, string> = {
  unsupportedFormat: 'Lütfen JPG, PNG veya WebP formatında bir fotoğraf seçin.',
  fileTooLarge: 'Fotoğraf boyutu çok büyük (en fazla 18 MB).',
  loadFailed: 'Fotoğraf okunamadı. Lütfen farklı bir görsel deneyin.',
  canvasUnsupported: 'Tarayıcınız görsel işlemeyi desteklemiyor.',
};

export class PhotoUploadError extends Error {
  readonly code: PhotoUploadErrorCode;

  constructor(code: PhotoUploadErrorCode, message?: string) {
    super(message ?? PHOTO_UPLOAD_ERROR_MESSAGES[code]);
    this.name = 'PhotoUploadError';
    this.code = code;
  }
}

function loadFileImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new PhotoUploadError('loadFailed'));
    };
    img.src = objectUrl;
  });
}

function encodeScaledJpeg(
  img: HTMLImageElement,
  maxDimension: number,
  quality: number
): string {
  const ratio = Math.min(1, maxDimension / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * ratio));
  const height = Math.max(1, Math.round(img.height * ratio));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new PhotoUploadError('canvasUnsupported');
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, width, height);
  ctx.drawImage(img, 0, 0, width, height);
  return canvas.toDataURL('image/jpeg', quality);
}

/**
 * Resizes and compresses a user-selected image client-side so it renders crisply
 * on Retina screens while staying compact enough for localStorage and short share links.
 */
export async function compressUploadedPhoto(file: File): Promise<string> {
  if (!file.type.startsWith('image/')) {
    throw new PhotoUploadError('unsupportedFormat');
  }
  if (file.size > 18 * 1024 * 1024) {
    throw new PhotoUploadError('fileTooLarge');
  }

  const img = await loadFileImage(file);
  const attempts: [number, number][] = [
    [960, 0.82],
    [840, 0.74],
    [720, 0.66],
    [600, 0.58],
  ];

  for (const [maxDim, quality] of attempts) {
    const dataUrl = encodeScaledJpeg(img, maxDim, quality);
    if (dataUrl.length <= MAX_DATA_URL_LENGTH) {
      return dataUrl;
    }
  }

  return encodeScaledJpeg(img, 520, 0.5);
}
