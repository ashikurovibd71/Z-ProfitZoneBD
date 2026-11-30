import { NextResponse } from 'next/server';
import { connectDB, AppDataSource } from '@/server/config/database';
import { Task } from '@/server/entities/Task';

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    await connectDB();
    const taskRepository = AppDataSource.getRepository(Task);

    const task = await taskRepository.findOne({ where: { id } });
    if (!task) return NextResponse.json({ error: 'Task not found' }, { status: 404 });

    await taskRepository.remove(task);
    return NextResponse.json({ message: 'Task deleted successfully' }, { status: 200 });
  } catch (error) {
    console.error('Failed to delete task:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params;
    const body = await req.json();
    const { title, url, type, rewardAmount, durationSeconds, isActive } = body;

    await connectDB();
    const taskRepository = AppDataSource.getRepository(Task);

    const task = await taskRepository.findOne({ where: { id } });
    if (!task) {
      return NextResponse.json({ error: 'Task not found' }, { status: 404 });
    }

    if (title !== undefined) task.title = title;
    if (url !== undefined) task.url = url;
    if (type !== undefined) task.type = type;
    if (rewardAmount !== undefined) task.rewardAmount = Number(rewardAmount);
    if (durationSeconds !== undefined) task.durationSeconds = Number(durationSeconds);
    if (isActive !== undefined) task.isActive = Boolean(isActive);

    await taskRepository.save(task);

    return NextResponse.json({ message: 'Task updated successfully', task }, { status: 200 });
  } catch (error) {
    console.error('Failed to update task:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}
