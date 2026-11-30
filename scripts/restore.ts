import 'reflect-metadata';
import fs from 'fs';
import path from 'path';
import {
  listLocalBackups,
  readLocalBackup,
  restoreDatabaseData,
} from '../src/server/services/backupService';
import { AppDataSource } from '../src/server/config/database';

async function main() {
  console.log('----------------------------------------------------');
  console.log('⚠️  ProfitZoneBD Database Restore Process');
  console.log('----------------------------------------------------');

  const targetArg = process.argv[2];
  let targetPath = '';

  if (targetArg) {
    targetPath = path.isAbsolute(targetArg)
      ? targetArg
      : path.join(process.cwd(), targetArg);

    if (!fs.existsSync(targetPath)) {
      console.error(`❌ Specified backup file not found: ${targetPath}`);
      process.exit(1);
    }
  } else {
    // Pick latest backup from backups/
    const backups = listLocalBackups();
    if (backups.length === 0) {
      console.error('❌ No backup files found in "backups/" folder.');
      console.log('💡 Run "npm run db:backup" first to generate a backup.');
      process.exit(1);
    }

    const latest = backups[0];
    targetPath = latest.filePath;
    console.log(`ℹ️  No file specified. Using latest backup: ${latest.filename}`);
  }

  const filename = path.basename(targetPath);
  console.log(`📖 Reading backup data from: ${filename}...`);

  try {
    const rawContent = fs.readFileSync(targetPath, 'utf-8');
    const backupData = JSON.parse(rawContent);

    if (!backupData.metadata || !backupData.data) {
      throw new Error('File does not match ProfitZoneBD backup schema.');
    }

    console.log(`📅 Backup Timestamp : ${backupData.metadata.timestamp}`);
    console.log(`📦 Total Records    : ${backupData.metadata.totalRecords}`);
    console.log('⏳ Restoring tables and relations into PostgreSQL...');

    const startTime = Date.now();
    const result = await restoreDatabaseData(backupData, { mode: 'overwrite' });
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`\n🎉 Database restore completed successfully in ${duration}s!`);
    console.log('📊 Restored Record Summary:');
    Object.entries(result.restoredCounts).forEach(([table, count]) => {
      console.log(`   - ${table.padEnd(18)}: ${count} restored`);
    });
    console.log(`   ---------------------------------`);
    console.log(`   Total Restored    : ${result.totalRestored}`);
    console.log('----------------------------------------------------');
  } catch (error: any) {
    console.error('❌ Restore failed:', error?.message || error);
    process.exit(1);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

main();
