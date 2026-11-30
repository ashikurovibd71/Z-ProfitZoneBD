import 'reflect-metadata';
import { createLocalBackup } from '../src/server/services/backupService';
import { AppDataSource } from '../src/server/config/database';

async function main() {
  console.log('----------------------------------------------------');
  console.log('🔄 ProfitZoneBD Database Backup Started...');
  console.log('----------------------------------------------------');

  const startTime = Date.now();

  try {
    const result = await createLocalBackup();
    const duration = ((Date.now() - startTime) / 1000).toFixed(2);

    console.log(`✅ Backup successfully created in ${duration}s!`);
    console.log(`📁 File: ${result.filename}`);
    console.log(`📍 Path: ${result.filePath}`);
    console.log(`💾 Size: ${(result.size / 1024).toFixed(2)} KB`);
    console.log('📊 Table Record Summary:');
    
    Object.entries(result.metadata.counts).forEach(([table, count]) => {
      console.log(`   - ${table.padEnd(18)}: ${count} records`);
    });
    console.log(`   ---------------------------------`);
    console.log(`   Total Records     : ${result.metadata.totalRecords}`);
    console.log('----------------------------------------------------');
  } catch (error: any) {
    console.error('❌ Backup failed:', error?.message || error);
    process.exit(1);
  } finally {
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
  }
}

main();
