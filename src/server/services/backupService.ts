import fs from 'fs';
import path from 'path';
import { AppDataSource, connectDB } from '@/server/config/database';

export const BACKUP_TABLES = [
  'users',
  'packages',
  'tasks',
  'system_settings',
  'deposits',
  'withdrawals',
  'user_packages',
  'user_tasks',
] as const;

export type TableName = (typeof BACKUP_TABLES)[number];

export interface BackupMetadata {
  version: string;
  timestamp: string;
  appName: string;
  totalRecords: number;
  counts: Record<string, number>;
}

export interface BackupFileStructure {
  metadata: BackupMetadata;
  data: Record<string, Record<string, any>[]>;
}

export interface BackupFileInfo {
  filename: string;
  size: number;
  createdAt: Date;
  filePath: string;
  metadata?: BackupMetadata | null;
}

const BACKUPS_DIR = path.join(process.cwd(), 'backups');

function ensureBackupsDir(): string {
  if (!fs.existsSync(BACKUPS_DIR)) {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  }
  return BACKUPS_DIR;
}

/**
 * Fetch all database data and counts
 */
export async function exportDatabaseData(): Promise<BackupFileStructure> {
  await connectDB();

  const data: Record<string, Record<string, any>[]> = {};
  const counts: Record<string, number> = {};
  let totalRecords = 0;

  for (const table of BACKUP_TABLES) {
    try {
      const rows = await AppDataSource.query(`SELECT * FROM "${table}"`);
      data[table] = rows || [];
      counts[table] = (rows || []).length;
      totalRecords += counts[table];
    } catch (err: any) {
      console.warn(`Warning: Could not export table "${table}":`, err?.message || err);
      data[table] = [];
      counts[table] = 0;
    }
  }

  return {
    metadata: {
      version: '1.0',
      timestamp: new Date().toISOString(),
      appName: 'profitzonebd',
      totalRecords,
      counts,
    },
    data,
  };
}

/**
 * Creates a local JSON backup file in the backups/ directory
 */
export async function createLocalBackup(): Promise<{
  filename: string;
  filePath: string;
  size: number;
  metadata: BackupMetadata;
}> {
  const backup = await exportDatabaseData();
  const dir = ensureBackupsDir();

  const timestamp = new Date()
    .toISOString()
    .replace(/[:]/g, '-')
    .replace(/\..+/, '');
  const filename = `backup-${timestamp}.json`;
  const filePath = path.join(dir, filename);

  const jsonContent = JSON.stringify(backup, null, 2);
  fs.writeFileSync(filePath, jsonContent, 'utf-8');

  const stat = fs.statSync(filePath);

  return {
    filename,
    filePath,
    size: stat.size,
    metadata: backup.metadata,
  };
}

/**
 * Lists all existing backup files on server
 */
export function listLocalBackups(): BackupFileInfo[] {
  const dir = ensureBackupsDir();
  const files = fs.readdirSync(dir).filter(f => f.startsWith('backup-') && f.endsWith('.json'));

  const results: BackupFileInfo[] = [];

  for (const file of files) {
    try {
      const filePath = path.join(dir, file);
      const stat = fs.statSync(filePath);
      let metadata: BackupMetadata | null = null;

      try {
        const content = fs.readFileSync(filePath, 'utf-8');
        const parsed = JSON.parse(content);
        if (parsed?.metadata) {
          metadata = parsed.metadata;
        }
      } catch {
        // ignore parse errors for corrupt or partial files
      }

      results.push({
        filename: file,
        size: stat.size,
        createdAt: stat.mtime || stat.birthtime,
        filePath,
        metadata,
      });
    } catch {
      // skip unreadable files
    }
  }

  // Sort by newest first
  return results.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

/**
 * Deletes a local backup file
 */
export function deleteLocalBackup(filename: string): boolean {
  // Sanitize filename to prevent directory traversal
  const safeFilename = path.basename(filename);
  if (!safeFilename.startsWith('backup-') || !safeFilename.endsWith('.json')) {
    throw new Error('Invalid backup filename');
  }

  const filePath = path.join(ensureBackupsDir(), safeFilename);
  if (fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
    return true;
  }
  return false;
}

/**
 * Read backup content from file
 */
export function readLocalBackup(filename: string): BackupFileStructure {
  const safeFilename = path.basename(filename);
  const filePath = path.join(ensureBackupsDir(), safeFilename);

  if (!fs.existsSync(filePath)) {
    throw new Error(`Backup file "${safeFilename}" not found`);
  }

  const content = fs.readFileSync(filePath, 'utf-8');
  return JSON.parse(content);
}

/**
 * Get current table counts and stats from live database
 */
export async function getDatabaseStats(): Promise<{
  counts: Record<string, number>;
  totalRecords: number;
}> {
  await connectDB();
  const counts: Record<string, number> = {};
  let totalRecords = 0;

  for (const table of BACKUP_TABLES) {
    try {
      const res = await AppDataSource.query(`SELECT COUNT(*)::int as count FROM "${table}"`);
      const count = parseInt(res[0]?.count || '0', 10);
      counts[table] = count;
      totalRecords += count;
    } catch {
      counts[table] = 0;
    }
  }

  return { counts, totalRecords };
}

/**
 * Restore data from a backup structure into the database
 */
export async function restoreDatabaseData(
  backup: BackupFileStructure,
  options: { mode?: 'overwrite' | 'upsert' } = { mode: 'overwrite' }
): Promise<{
  success: boolean;
  restoredCounts: Record<string, number>;
  totalRestored: number;
}> {
  if (!backup || !backup.data || typeof backup.data !== 'object') {
    throw new Error('Invalid backup format: missing "data" property');
  }

  await connectDB();

  const queryRunner = AppDataSource.createQueryRunner();
  await queryRunner.connect();
  await queryRunner.startTransaction();

  const restoredCounts: Record<string, number> = {};
  let totalRestored = 0;

  try {
    // If overwrite mode, safely truncate all tables in reverse dependency order
    if (options.mode === 'overwrite') {
      const tablesInReverse = [...BACKUP_TABLES].reverse();
      const quotedTableList = tablesInReverse.map(t => `"${t}"`).join(', ');
      await queryRunner.query(`TRUNCATE TABLE ${quotedTableList} RESTART IDENTITY CASCADE;`);
    }

    // Insert data in forward dependency order
    for (const table of BACKUP_TABLES) {
      const rows = backup.data[table];
      if (!Array.isArray(rows) || rows.length === 0) {
        restoredCounts[table] = 0;
        continue;
      }

      let insertedCount = 0;

      for (const row of rows) {
        if (!row || typeof row !== 'object') continue;
        const keys = Object.keys(row);
        if (keys.length === 0) continue;

        const cols = keys.map(k => `"${k}"`).join(', ');
        const placeholders = keys.map((_, i) => `$${i + 1}`).join(', ');
        const values = keys.map(k => row[k]);

        if (options.mode === 'overwrite') {
          await queryRunner.query(
            `INSERT INTO "${table}" (${cols}) VALUES (${placeholders})`,
            values
          );
          insertedCount++;
        } else {
          // Upsert mode: handle conflict on primary key if possible
          // For system_settings, conflict on "key"
          // For other tables, conflict on "id"
          const conflictTarget = table === 'system_settings' ? '"key"' : '"id"';
          const updateSet = keys
            .filter(k => (table === 'system_settings' ? k !== 'key' : k !== 'id'))
            .map(k => `"${k}" = EXCLUDED."${k}"`)
            .join(', ');

          const upsertSql = updateSet
            ? `INSERT INTO "${table}" (${cols}) VALUES (${placeholders}) ON CONFLICT (${conflictTarget}) DO UPDATE SET ${updateSet}`
            : `INSERT INTO "${table}" (${cols}) VALUES (${placeholders}) ON CONFLICT (${conflictTarget}) DO NOTHING`;

          await queryRunner.query(upsertSql, values);
          insertedCount++;
        }
      }

      restoredCounts[table] = insertedCount;
      totalRestored += insertedCount;
    }

    await queryRunner.commitTransaction();

    return {
      success: true,
      restoredCounts,
      totalRestored,
    };
  } catch (error) {
    await queryRunner.rollbackTransaction();
    console.error('Database restore error:', error);
    throw error;
  } finally {
    await queryRunner.release();
  }
}
