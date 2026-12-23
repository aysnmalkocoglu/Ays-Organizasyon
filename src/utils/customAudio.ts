// Client-side persistent storage for user-uploaded invitation audio files.
// Uses IndexedDB so multi-megabyte MP3/M4A/WAV files never exceed localStorage limits.

const DB_NAME = 'davetname-custom-audio';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

export const MAX_CUSTOM_AUDIO_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_AUDIO_EXT_RE = /\.(mp3|m4a|aac|wav|ogg|oga|webm|flac|opus)(\?.*)?$/i;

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
      reject(new Error('Bu tarayıcı yerel ses depolamayı desteklemiyor.'));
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
      reject(request.error ?? new Error('Ses veritabanı açılamadı.'));
  });
}

export function validateCustomAudioFile(file: File): string | null {
  if (!file) return 'Lütfen bir ses dosyası seçin.';
  const isAudioMime = file.type.startsWith('audio/') || file.type === 'video/webm';
  const hasAudioExt = ALLOWED_AUDIO_EXT_RE.test(file.name);
  if (!isAudioMime && !hasAudioExt) {
    return 'Desteklenen ses biçimleri: MP3, M4A, WAV, OGG, AAC veya WebM.';
  }
  if (file.size === 0) {
    return 'Seçilen dosya boş görünüyor.';
  }
  if (file.size > MAX_CUSTOM_AUDIO_BYTES) {
    return 'Ses dosyası en fazla 15 MB olabilir.';
  }
  return null;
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

export function isValidCustomAudioUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 320) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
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
  const validationError = validateCustomAudioFile(file);
  if (validationError) {
    throw new Error(validationError);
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
      reject(tx.error ?? new Error('Ses dosyası tarayıcıya kaydedilemedi.'));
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
