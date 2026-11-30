import { NextResponse } from 'next/server';
import jwt from 'jsonwebtoken';
import { cookies } from 'next/headers';
import fs from 'fs';
import path from 'path';
import {
  exportDatabaseData,
  createLocalBackup,
  listLocalBackups,
  deleteLocalBackup,
  readLocalBackup,
  getDatabaseStats,
  restoreDatabaseData,
} from '@/server/services/backupService';

const JWT_SECRET = process.env.JWT_SECRET || 'your-super-secret-jwt-key';

async function checkAdminAuth() {
  const cookieStore = await cookies();
  const token = cookieStore.get('token')?.value;

  if (!token) return { authorized: false, status: 401, error: 'Unauthorized' };

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { role?: string };
    if (decoded.role !== 'admin') {
      return { authorized: false, status: 403, error: 'Forbidden' };
    }
    return { authorized: true };
  } catch {
    return { authorized: false, status: 401, error: 'Invalid or expired token' };
  }
}

export async function GET(req: Request) {
  const auth = await checkAdminAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { searchParams } = new URL(req.url);
  const action = searchParams.get('action');

  try {
    // 1. Instant Live Database Download as JSON attachment
    if (action === 'download') {
      const backupData = await exportDatabaseData();
      const dateStr = new Date().toISOString().replace(/[:.]/g, '-');
      const filename = `profitzonebd-backup-${dateStr}.json`;

      return new Response(JSON.stringify(backupData, null, 2), {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${filename}"`,
        },
      });
    }

    // 2. Download specific file from server backups
    if (action === 'download-file') {
      const filename = searchParams.get('filename');
      if (!filename) {
        return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
      }

      const safeFilename = path.basename(filename);
      const filePath = path.join(process.cwd(), 'backups', safeFilename);
      if (!fs.existsSync(filePath)) {
        return NextResponse.json({ error: 'File not found' }, { status: 404 });
      }

      const fileContent = fs.readFileSync(filePath, 'utf-8');
      return new Response(fileContent, {
        status: 200,
        headers: {
          'Content-Type': 'application/json',
          'Content-Disposition': `attachment; filename="${safeFilename}"`,
        },
      });
    }

    // 3. Stats only
    if (action === 'stats') {
      const stats = await getDatabaseStats();
      return NextResponse.json(stats);
    }

    // 4. Default: list server backups and stats
    const backups = listLocalBackups();
    let stats = { counts: {}, totalRecords: 0 };
    try {
      stats = await getDatabaseStats();
    } catch (e: any) {
      console.warn('Could not fetch live stats:', e.message);
    }

    return NextResponse.json({
      backups,
      stats,
    });
  } catch (error: any) {
    console.error('Backup GET error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to process backup request' },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  const auth = await checkAdminAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const action = body.action || 'create';

    // 1. Create a server backup
    if (action === 'create') {
      const backupInfo = await createLocalBackup();
      return NextResponse.json({
        success: true,
        message: 'Backup created successfully on server',
        backup: backupInfo,
      });
    }

    // 2. Restore from server backup file
    if (action === 'restore-file') {
      const filename = body.filename;
      if (!filename) {
        return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
      }

      const backupData = readLocalBackup(filename);
      const result = await restoreDatabaseData(backupData, {
        mode: body.mode || 'overwrite',
      });

      return NextResponse.json({
        success: true,
        message: `Database successfully restored from ${filename}`,
        result,
      });
    }

    // 3. Restore from directly uploaded JSON backup data
    if (action === 'restore-upload') {
      const backupData = body.backupData;
      if (!backupData || !backupData.metadata || !backupData.data) {
        return NextResponse.json(
          { error: 'Invalid backup file structure. Missing metadata or data.' },
          { status: 400 }
        );
      }

      const result = await restoreDatabaseData(backupData, {
        mode: body.mode || 'overwrite',
      });

      return NextResponse.json({
        success: true,
        message: 'Database successfully restored from uploaded file',
        result,
      });
    }

    return NextResponse.json({ error: 'Invalid action specified' }, { status: 400 });
  } catch (error: any) {
    console.error('Backup POST error:', error);
    return NextResponse.json(
      { error: error?.message || 'Backup operation failed' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  const auth = await checkAdminAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  try {
    const { searchParams } = new URL(req.url);
    let filename = searchParams.get('filename');

    if (!filename) {
      const body = await req.json().catch(() => ({}));
      filename = body.filename;
    }

    if (!filename) {
      return NextResponse.json({ error: 'Filename is required' }, { status: 400 });
    }

    const deleted = deleteLocalBackup(filename);
    if (!deleted) {
      return NextResponse.json({ error: 'File not found or could not be deleted' }, { status: 404 });
    }

    return NextResponse.json({
      success: true,
      message: `Backup ${filename} deleted successfully`,
    });
  } catch (error: any) {
    console.error('Backup DELETE error:', error);
    return NextResponse.json(
      { error: error?.message || 'Failed to delete backup' },
      { status: 500 }
    );
  }
}
