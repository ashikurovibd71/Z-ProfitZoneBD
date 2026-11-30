import { NextResponse } from 'next/server';
import { connectDB, AppDataSource } from '@/server/config/database';
import { User } from '@/server/entities/User';
import { Deposit } from '@/server/entities/Deposit';
import { Withdrawal } from '@/server/entities/Withdrawal';
import { Package } from '@/server/entities/Package';
import { Task } from '@/server/entities/Task';
import { UserPackage } from '@/server/entities/UserPackage';
import { UserTask } from '@/server/entities/UserTask';

export async function DELETE(req: Request) {
  try {
    const { entity, ids } = await req.json();
    if (!ids || ids.length === 0) {
      return NextResponse.json({ error: 'No IDs provided' }, { status: 400 });
    }

    await connectDB();
    let repo: any;
    
    switch(entity) {
      case 'User': repo = AppDataSource.getRepository(User); break;
      case 'Deposit': repo = AppDataSource.getRepository(Deposit); break;
      case 'Withdrawal': repo = AppDataSource.getRepository(Withdrawal); break;
      case 'Package': repo = AppDataSource.getRepository(Package); break;
      case 'Task': repo = AppDataSource.getRepository(Task); break;
      case 'UserPackage': repo = AppDataSource.getRepository(UserPackage); break;
      case 'UserTask': repo = AppDataSource.getRepository(UserTask); break;
      default: return NextResponse.json({ error: 'Invalid entity' }, { status: 400 });
    }
    
    if (entity === 'Task') {
      const userTaskRepo = AppDataSource.getRepository(UserTask);
      await userTaskRepo
        .createQueryBuilder()
        .delete()
        .where('"taskId" IN (:...ids)', { ids })
        .execute();
    }

    if (entity === 'Package') {
      const userPackageRepo = AppDataSource.getRepository(UserPackage);
      await userPackageRepo
        .createQueryBuilder()
        .delete()
        .where('"packageId" IN (:...ids)', { ids })
        .execute();
    }

    if (entity === 'User') {
      await AppDataSource.getRepository(UserTask)
        .createQueryBuilder()
        .delete()
        .where('"userId" IN (:...ids)', { ids })
        .execute();
      await AppDataSource.getRepository(UserPackage)
        .createQueryBuilder()
        .delete()
        .where('"userId" IN (:...ids)', { ids })
        .execute();
      await AppDataSource.getRepository(Deposit)
        .createQueryBuilder()
        .delete()
        .where('"userId" IN (:...ids)', { ids })
        .execute();
      await AppDataSource.getRepository(Withdrawal)
        .createQueryBuilder()
        .delete()
        .where('"userId" IN (:...ids)', { ids })
        .execute();
    }

    await repo.delete(ids);
    
    return NextResponse.json({ success: true, message: `Deleted ${ids.length} records from ${entity}` });
  } catch (error: any) {
    console.error('Generic Delete Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to delete' }, { status: 500 });
  }
}
