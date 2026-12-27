// Client-side persistent storage for user-uploaded invitation audio files.
// Uses IndexedDB so multi-megabyte MP3/M4A/WAV files never exceed localStorage limits.

const DB_NAME = 'davetname-custom-audio';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

export const MAX_CUSTOM_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_AUDIO_EXT_RE = /\.(mp3|m4a|aac|wav|ogg|oga|webm|flac|opus)(\?.*)?$/i;

export type CustomAudioErrorCode =
  | 'storageUnsupported'
  | 'dbOpenFailed'
  | 'fileRequired'
  | 'unsupportedFormat'
  | 'emptyFile'
  | 'fileTooLarge'
  | 'saveFailed'
  | 'invalidUrl';

const CUSTOM_AUDIO_ERROR_MESSAGES: Record<CustomAudioErrorCode, string> = {
  storageUnsupported: 'Bu tarayıcı yerel ses depolamayı desteklemiyor.',
  dbOpenFailed: 'Ses veritabanı açılamadı.',
  fileRequired: 'Lütfen bir ses dosyası seçin.',
  unsupportedFormat: 'Desteklenen ses biçimleri: MP3, M4A, WAV, OGG, AAC veya WebM.',
  emptyFile: 'Seçilen dosya boş görünüyor.',
  fileTooLarge: 'Ses dosyası en fazla 15 MB olabilir.',
  saveFailed: 'Ses dosyası tarayıcıya kaydedilemedi.',
  invalidUrl: 'Lütfen https:// ile başlayan geçerli bir ses bağlantısı girin.',
};

export class CustomAudioError extends Error {
  readonly code: CustomAudioErrorCode;

  constructor(code: CustomAudioErrorCode, message?: string) {
    super(message ?? CUSTOM_AUDIO_ERROR_MESSAGES[code]);
    this.name = 'CustomAudioError';
    this.code = code;
  }
}

export interface StoredCustomAudio {
  templateId: string;
  blob: Blob;
  name: string;
  mimeType: string;
  size: number;
  updatedAt: number;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new CustomAudioError('storageUnsupported'));
      return;
    }
    const request = window.indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'templateId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () =>
      reject(request.error ?? new CustomAudioError('dbOpenFailed'));
  });
}

export function validateCustomAudioFileCode(file: File): CustomAudioErrorCode | null {
  if (!file) return 'fileRequired';
  const isAudioMime = file.type.startsWith('audio/') || file.type === 'video/webm';
  const hasAudioExt = ALLOWED_AUDIO_EXT_RE.test(file.name);
  if (!isAudioMime && !hasAudioExt) {
    return 'unsupportedFormat';
  }
  if (file.size === 0) {
    return 'emptyFile';
  }
  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    return 'fileTooLarge';
  }
  return null;
}

export function validateCustomAudioFile(file: File): string | null {
  const code = validateCustomAudioFileCode(file);
  return code ? CUSTOM_AUDIO_ERROR_MESSAGES[code] : null;
}

export function formatAudioSize(bytes: number): string {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function cleanAudioDisplayName(rawName: string): string {
  const withoutExt = rawName.trim().replace(/\.[a-z0-9]{2,5}$/i, '');
  return (withoutExt || rawName.trim() || 'Özel Müzik').slice(0, 60);
}

const PRIVATE_HOST_RE =
  /^(localhost|127\.\d+\.\d+\.\d+|0\.0\.0\.0|10\.\d+\.\d+\.\d+|169\.254\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(?:1[6-9]|2\d|3[01])\.\d+\.\d+|\[?::1\]?|\[?fc|\[?fd|\[?fe80)/i;

export function isValidCustomAudioUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 320) return false;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') return false;
    if (PRIVATE_HOST_RE.test(parsed.hostname)) return false;
    if (!parsed.hostname.includes('.')) return false;
    return true;
  } catch {
    return false;
  }
}

export function deriveNameFromAudioUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl.trim());
    const lastSeg = parsed.pathname.split('/').filter(Boolean).pop() ?? '';
    const decoded = decodeURIComponent(lastSeg);
    if (decoded) {
      return cleanAudioDisplayName(decoded.replace(/[-_]+/g, ' '));
    }
  } catch {
    // Fallback below
  }
  return 'Özel Müzik Bağlantısı';
}

export async function saveCustomAudio(
  templateId: string,
  file: File
): Promise<StoredCustomAudio> {
  const validationCode = validateCustomAudioFileCode(file);
  if (validationCode) {
    throw new CustomAudioError(validationCode);
  }
  const db = await openDb();
  const record: StoredCustomAudio = {
    templateId,
    blob: file,
    name: cleanAudioDisplayName(file.name),
    mimeType: file.type || 'audio/mpeg',
    size: file.size,
    updatedAt: Date.now(),
  };

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () =>
      reject(tx.error ?? new CustomAudioError('saveFailed'));
  });
  db.close();
  return record;
}

export async function loadCustomAudio(
  templateId: string
): Promise<StoredCustomAudio | null> {
  try {
    const db = await openDb();
    const result = await new Promise<StoredCustomAudio | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).get(templateId);
      req.onsuccess = () => resolve((req.result as StoredCustomAudio) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return result;
  } catch {
    return null;
  }
}

export async function deleteCustomAudio(templateId: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(templateId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore deletion errors if IndexedDB is unavailable
  }
}
