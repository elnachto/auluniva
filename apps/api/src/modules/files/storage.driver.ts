import { createReadStream } from 'node:fs';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import type { Readable } from 'node:stream';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const FILE_STORAGE_DRIVER = Symbol('FileStorageDriver');

export interface FileStorageDriver {
  put(storageKey: string, data: Buffer): Promise<void>;
  getStream(storageKey: string): Promise<Readable>;
  remove(storageKey: string): Promise<void>;
}

@Injectable()
export class LocalDiskStorageDriver implements FileStorageDriver {
  private readonly rootDir: string;

  constructor(config: ConfigService) {
    const configured = config.get<string>('FILE_STORAGE_DIR')?.trim();
    this.rootDir = resolve(configured || join(process.cwd(), 'storage', 'files'));
  }

  private resolveSafePath(storageKey: string): string {
    const cleaned = storageKey.replace(/^[/\\]+/, '');
    const full = resolve(this.rootDir, cleaned);
    if (!full.startsWith(this.rootDir)) {
      throw new Error('Ruta de archivo fuera del directorio permitido.');
    }
    return full;
  }

  async put(storageKey: string, data: Buffer): Promise<void> {
    const target = this.resolveSafePath(storageKey);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, data);
  }

  async getStream(storageKey: string): Promise<Readable> {
    const target = this.resolveSafePath(storageKey);
    return createReadStream(target);
  }

  async remove(storageKey: string): Promise<void> {
    const target = this.resolveSafePath(storageKey);
    try {
      await unlink(target);
    } catch {}
  }
}
