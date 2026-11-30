import { NextResponse } from 'next/server';
import { connectDB, AppDataSource } from '@/server/config/database';
import { Package } from '@/server/entities/Package';
import { UserPackage } from '@/server/entities/UserPackage';

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;

    await connectDB();
    const packageRepository = AppDataSource.getRepository(Package);
    const userPackageRepository = AppDataSource.getRepository(UserPackage);

    const pkg = await packageRepository.findOne({ where: { id } });

    if (!pkg) {
      return NextResponse.json({ error: 'Package not found' }, { status: 404 });
    }

    // Delete associated user_packages before deleting the package
    await userPackageRepository
      .createQueryBuilder()
      .delete()
      .where('"packageId" = :id', { id })
      .execute();

    await packageRepository.remove(pkg);

    return NextResponse.json({ message: 'Package deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Failed to delete package:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { name, description, price, durationDays, dailyTasks } = body;

    await connectDB();
    const packageRepository = AppDataSource.getRepository(Package);

    const pkg = await packageRepository.findOne({ where: { id } });
    if (!pkg) {
      return NextResponse.json({ error: 'Package not found' }, { status: 404 });
    }

    if (name !== undefined) pkg.name = name;
    if (description !== undefined) pkg.description = description;
    if (price !== undefined) pkg.price = Number(price);
    if (durationDays !== undefined) pkg.durationDays = Number(durationDays);
    if (dailyTasks !== undefined) pkg.dailyTasks = Number(dailyTasks);

    await packageRepository.save(pkg);

    return NextResponse.json({ message: 'Package updated successfully', package: pkg }, { status: 200 });
  } catch (error) {
    console.error('Failed to update package:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
