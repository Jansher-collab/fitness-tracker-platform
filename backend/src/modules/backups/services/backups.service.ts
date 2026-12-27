import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import mongoose from 'mongoose';
import { BackupsModel } from '../models/backups.model';
import { IBackups } from '../types/backups.types';
import { ActivityLogsModel } from '../../activity-logs/models/activity-logs.model';
import { AppError } from '../../../shared/errors/AppError';
import { logBestEffortFailure, runBestEffortDbWrite } from '../../../utils/databaseErrors';

const BACKUPS_DIR = path.resolve(process.cwd(), 'backups');

export class BackupsService {
  private ensureBackupsDir() {
    if (!fs.existsSync(BACKUPS_DIR)) {
      fs.mkdirSync(BACKUPS_DIR, { recursive: true });
    }
  }

  getBackupsDirectory(): string {
    this.ensureBackupsDir();
    return BACKUPS_DIR;
  }

  async findAll(query: Record<string, any> = {}, options: { skip?: number; limit?: number } = {}) {
    return BackupsModel.find(query)
      .sort({ createdAt: -1, _id: -1 })
      .skip(options.skip || 0)
      .limit(options.limit || 20)
      .exec();
  }

  async findById(id: string) {
    const item = await BackupsModel.findById(id).exec();
    if (!item) {
      throw new AppError('Backups record not found', 404);
    }
    return item;
  }

  async create(data: Partial<IBackups>) {
    return BackupsModel.create(data);
  }

  async createRealSnapshot(params?: {
    triggeredBy?: string;
    label?: string;
    type?: 'manual' | 'scheduled';
  }) {
    const db = mongoose.connection.db;
    if (!db || mongoose.connection.readyState !== 1) {
      throw new AppError('Database connection is not active; cannot create snapshot.', 500);
    }

    this.ensureBackupsDir();

    const startedAt = new Date();
    const stamp = startedAt.toISOString().replace(/[:.]/g, '-');
    const fileName = `fitness-tracker-snapshot-${stamp}.json.gz`;
    const targetPath = path.join(BACKUPS_DIR, fileName);

    const collectionInfos = await db.listCollections().toArray();
    const collectionsData: Record<string, any[]> = {};
    let totalRecords = 0;

    for (const info of collectionInfos) {
      if (!info.name || info.name.startsWith('system.')) continue;
      const docs = await db.collection(info.name).find({}).toArray();
      collectionsData[info.name] = docs;
      totalRecords += docs.length;
    }

    const payload = {
      snapshotVersion: '1.0',
      database: db.databaseName,
      createdAt: startedAt.toISOString(),
      triggeredBy: params?.triggeredBy || 'Admin Console',
      collectionsCount: Object.keys(collectionsData).length,
      recordsCount: totalRecords,
      collections: collectionsData,
    };

    const jsonString = JSON.stringify(payload);
    const gzipBuffer = zlib.gzipSync(Buffer.from(jsonString, 'utf-8'));
    const checksum = crypto.createHash('sha256').update(gzipBuffer).digest('hex');

    try {
      fs.writeFileSync(targetPath, gzipBuffer);
      const stats = fs.statSync(targetPath);
      if (!stats || stats.size <= 0) {
        throw new Error('Generated snapshot file on disk is empty.');
      }

      const fileSizeMb = Number((stats.size / (1024 * 1024)).toFixed(4));
      const record = await BackupsModel.create({
        name: params?.label || `MongoDB Snapshot (${startedAt.toISOString().slice(0, 10)})`,
        title: `Automated Snapshot - ${fileName}`,
        description: `Real compressed archive containing ${totalRecords} documents across ${
          Object.keys(collectionsData).length
        } collections.`,
        status: 'completed',
        metadata: {
          type: params?.type || 'manual',
          fileName,
          localPath: targetPath,
          storageEngine: 'Local Gzipped JSON Archive',
          fileSizeBytes: stats.size,
          fileSizeMb: Math.max(0.001, fileSizeMb),
          checksum,
          checksumAlgorithm: 'SHA-256',
          collectionsCount: Object.keys(collectionsData).length,
          recordsCount: totalRecords,
          triggeredBy: params?.triggeredBy || 'Admin Console',
          durationMs: Date.now() - startedAt.getTime(),
        },
      });

      await runBestEffortDbWrite('snapshot activity log', () =>
        ActivityLogsModel.create({
          name: 'Database Snapshot Created',
          title: `Created archive ${fileName}`,
          description: `${totalRecords} records across ${
            Object.keys(collectionsData).length
          } collections (${stats.size} bytes gzipped).`,
          status: 'active',
          metadata: {
            module: 'Backups',
            action: 'SNAPSHOT_CREATED',
            backupId: record._id.toString(),
            fileName,
            checksum,
          },
        })
      );

      return record;
    } catch (error) {
      if (fs.existsSync(targetPath)) {
        try {
          fs.unlinkSync(targetPath);
        } catch (error) {
          logBestEffortFailure('snapshot archive cleanup', error);
        }
      }
      throw new AppError(
        `Failed to create database snapshot: ${(error as Error).message || 'Disk write error'}`,
        500
      );
    }
  }

  private resolveArchivePath(candidate: string): string {
    const baseDir = this.getBackupsDirectory();
    const resolved = path.resolve(candidate);
    const relative = path.relative(baseDir, resolved);

    // path.relative avoids the sibling-prefix bypass of a plain startsWith
    // check (for example `/backups-evil/...` sharing the `/backups` prefix).
    if (relative.startsWith('..') || path.isAbsolute(relative)) {
      throw new AppError('Invalid archive file location.', 400);
    }
    return resolved;
  }

  async resolveDownloadFile(id: string): Promise<{ filePath: string; fileName: string }> {
    const item = await this.findById(id);
    const meta = (item.metadata || {}) as Record<string, any>;
    const fileName = String(meta.fileName || '').trim();
    if (!fileName) {
      throw new AppError(
        'No archive file is attached to this legacy backup entry. Create a new DB snapshot to generate a downloadable archive.',
        404
      );
    }

    const baseDir = this.getBackupsDirectory();
    const resolved = this.resolveArchivePath(
      meta.localPath ? String(meta.localPath) : path.join(baseDir, path.basename(fileName))
    );

    if (!fs.existsSync(resolved)) {
      throw new AppError(
        'Backup archive file was not found on disk. Trigger a fresh snapshot to download a current archive.',
        404
      );
    }

    return { filePath: resolved, fileName: path.basename(resolved) };
  }

  async update(id: string, data: Partial<IBackups>) {
    const item = await BackupsModel.findByIdAndUpdate(id, data, { returnDocument: 'after' }).exec();
    if (!item) {
      throw new AppError('Backups record not found to update', 404);
    }
    return item;
  }

  async remove(id: string) {
    const item = await BackupsModel.findByIdAndDelete(id).exec();
    if (!item) {
      throw new AppError('Backups record not found to delete', 404);
    }
    const localPath = (item.metadata as Record<string, any>)?.localPath;
    if (localPath) {
      try {
        const archivePath = this.resolveArchivePath(String(localPath));
        if (fs.existsSync(archivePath)) {
          fs.unlinkSync(archivePath);
        }
      } catch (error) {
        logBestEffortFailure('backup archive removal', error);
      }
    }
    return item;
  }
}

export const backupsService = new BackupsService();
