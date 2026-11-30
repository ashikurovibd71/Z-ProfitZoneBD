import { NextResponse } from 'next/server';
import { connectDB, AppDataSource } from '@/server/config/database';
import { Deposit } from '@/server/entities/Deposit';
import { User } from '@/server/entities/User';

export async function GET(req: Request) {
  try {
    await connectDB();
    const depositRepository = AppDataSource.getRepository(Deposit);
    
    // Fetch all deposits, order by newest first
    const deposits = await depositRepository.find({
      relations: { user: true },
      order: {
        createdAt: 'DESC'
      }
    });

    // Remove password hashes from users before sending to frontend
    const safeDeposits = deposits.map(deposit => {
      const { passwordHash, ...safeUser } = deposit.user;
      return { ...deposit, user: safeUser };
    });

    return NextResponse.json({ deposits: safeDeposits }, { status: 200 });
  } catch (error) {
    console.error('Failed to fetch deposits:', error);
    return NextResponse.json({ error: 'Internal Server Error' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { userId, amount, paymentMethod, transactionId, lastDigitNumber, note } = body;

    const numAmount = Number(amount);
    if (!userId || isNaN(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: 'Please provide a valid user and positive amount' }, { status: 400 });
    }

    await connectDB();
    const userRepository = AppDataSource.getRepository(User);
    const depositRepository = AppDataSource.getRepository(Deposit);

    const user = await userRepository.findOne({ where: { id: userId } });
    if (!user) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    const finalMethod = (paymentMethod && paymentMethod.trim()) || 'Manual (Admin)';
    const finalTrxId = (transactionId && transactionId.trim()) 
      ? transactionId.trim() 
      : `ADM-${Date.now().toString(36).toUpperCase()}-${Math.floor(1000 + Math.random() * 9000)}`;
    const finalLastDigit = (note && note.trim()) || (lastDigitNumber && lastDigitNumber.trim()) || 'ADMIN';

    // Credit user's wallet balance
    user.walletBalance = Number(user.walletBalance || 0) + numAmount;
    await userRepository.save(user);

    // Create approved deposit record
    const deposit = depositRepository.create({
      user,
      amount: numAmount,
      paymentMethod: finalMethod,
      lastDigitNumber: finalLastDigit,
      transactionId: finalTrxId,
      status: 'approved'
    });

    await depositRepository.save(deposit);

    return NextResponse.json({
      success: true,
      message: `৳${numAmount.toFixed(2)} credited successfully to ${user.fullName} (${user.phone})`,
      deposit: {
        id: deposit.id,
        amount: deposit.amount,
        paymentMethod: deposit.paymentMethod,
        transactionId: deposit.transactionId,
        status: deposit.status,
        createdAt: deposit.createdAt,
        user: {
          id: user.id,
          fullName: user.fullName,
          phone: user.phone,
          walletBalance: user.walletBalance
        }
      }
    }, { status: 201 });
  } catch (error: any) {
    console.error('Failed to create manual deposit:', error);
    return NextResponse.json({ error: error.message || 'Internal Server Error' }, { status: 500 });
  }
}
