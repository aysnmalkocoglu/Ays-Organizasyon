import fs from 'node:fs';
import path from 'node:path';
import {
  resolveShortCodeForStore,
  SHORT_LINK_CODE_RE,
  type StoredShortInvitation,
} from './sharePayload.ts';

/**
 * Storage-agnostic repository contract for invitation short links (`/d/:code`).
 *
 * Allows swapping the current ephemeral local file store for a persistent
 * multi-instance database backend (e.g. PostgreSQL / Supabase / Firestore)
 * in a future stage without changing Express routes or frontend share logic.
 */
export interface ShortLinkRepository {
  readonly kind: 'ephemeral-file' | 'persistent-db';
  readonly isPersistentAcrossInstances: boolean;
  getByCode(code: string): Promise<StoredShortInvitation | null>;
  saveOrResolveCode(
    payload: StoredShortInvitation,
    sha256Bytes: (input: string) => Uint8Array,
    randomSalt: () => string
  ): Promise<{ code: string; isNew: boolean }>;
}

export interface FileBackedShortLinkRepositoryOptions {
  dataDir: string;
  fileName?: string;
  maxEntries?: number;
}

/**
 * Default single-instance file-backed implementation.
 *
 * Note: On stateless platforms like Cloud Run, container disk is ephemeral and
 * is NOT shared across instances or restarts. Swap in a persistent
 * `ShortLinkRepository` implementation once a durable database is provisioned.
 */
export class FileBackedEphemeralShortLinkRepository implements ShortLinkRepository {
  readonly kind = 'ephemeral-file' as const;
  readonly isPersistentAcrossInstances = false;

  private readonly dataDir: string;
  private readonly filePath: string;
  private readonly maxEntries: number;
  private readonly store: Map<string, StoredShortInvitation>;

  constructor(options: FileBackedShortLinkRepositoryOptions) {
    this.dataDir = path.resolve(options.dataDir);
    this.filePath = path.resolve(this.dataDir, options.fileName ?? 'short-links.json');
    this.maxEntries = options.maxEntries ?? 5000;
    this.store = this.loadFromDisk();
  }

  private isSafeDataPath(target: string): boolean {
    return target.startsWith(this.dataDir + path.sep);
  }

  private loadFromDisk(): Map<string, StoredShortInvitation> {
    const map = new Map<string, StoredShortInvitation>();
    try {
      if (!this.isSafeDataPath(this.filePath)) return map;
      if (!fs.existsSync(this.filePath)) return map;
      const raw = JSON.parse(fs.readFileSync(this.filePath, 'utf-8')) as Record<
        string,
        StoredShortInvitation
      >;
      if (!raw || typeof raw !== 'object') return map;
      for (const [code, value] of Object.entries(raw)) {
        if (SHORT_LINK_CODE_RE.test(code) && value && typeof value === 'object') {
          map.set(code, value);
        }
      }
    } catch {
      // Fallback to empty in-memory map if persistence file is unavailable
    }
    return map;
  }

  private persistToDisk(): void {
    try {
      if (!this.isSafeDataPath(this.filePath)) return;
      fs.mkdirSync(this.dataDir, { recursive: true });
      const obj: Record<string, StoredShortInvitation> = {};
      for (const [key, val] of this.store.entries()) {
        obj[key] = val;
      }
      const tmpPath = path.resolve(this.dataDir, `short-links.${process.pid}.tmp`);
      if (!this.isSafeDataPath(tmpPath)) return;
      fs.writeFileSync(tmpPath, JSON.stringify(obj), 'utf-8');
      fs.renameSync(tmpPath, this.filePath);
    } catch {
      // Ignore write failure on read-only hosts; keep working in memory
    }
  }

  async getByCode(code: string): Promise<StoredShortInvitation | null> {
    const normalized = code.toLowerCase();
    if (!SHORT_LINK_CODE_RE.test(normalized)) return null;
    return this.store.get(normalized) ?? null;
  }

  async saveOrResolveCode(
    payload: StoredShortInvitation,
    sha256Bytes: (input: string) => Uint8Array,
    randomSalt: () => string
  ): Promise<{ code: string; isNew: boolean }> {
    const result = resolveShortCodeForStore(
      this.store,
      payload,
      sha256Bytes,
      randomSalt
    );

    if (result.isNew) {
      if (this.store.size >= this.maxEntries) {
        const oldestKey = this.store.keys().next().value;
        if (oldestKey) this.store.delete(oldestKey);
      }
      this.store.set(result.code, payload);
      this.persistToDisk();
    }

    return result;
  }
}
