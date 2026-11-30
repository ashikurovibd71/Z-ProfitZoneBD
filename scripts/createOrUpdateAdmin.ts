import 'reflect-metadata';
import { connectDB, AppDataSource } from '../src/server/config/database';
import { User } from '../src/server/entities/User';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('🔄 Connecting to database...');
  await connectDB();

  const userRepository = AppDataSource.getRepository(User);
  const identifier = 'admin@admin.com';
  const password = '1234';

  // Check if a user with phone or email 'admin@admin.com' exists
  let user = await userRepository.findOne({
    where: [
      { phone: identifier },
      { email: identifier },
      { phone: '01000000000' }
    ]
  });

  const passwordHash = await bcrypt.hash(password, 10);

  if (user) {
    console.log(`ℹ️ Existing user found (ID: ${user.id}). Updating to admin credentials...`);
    user.phone = identifier;
    user.email = identifier;
    user.passwordHash = passwordHash;
    user.role = 'admin';
    user.kycStatus = 'approved';
    user.isActive = true;
    if (!user.fullName) user.fullName = 'Admin User';
    await userRepository.save(user);
    console.log('✅ Admin user updated successfully!');
  } else {
    console.log('ℹ️ Creating new admin user...');
    user = userRepository.create({
      fullName: 'Admin User',
      phone: identifier,
      email: identifier,
      passwordHash: passwordHash,
      role: 'admin',
      kycStatus: 'approved',
      isActive: true,
      walletBalance: 0
    });
    await userRepository.save(user);
    console.log('✅ New admin user created successfully!');
  }

  console.log('-----------------------------------------');
  console.log('📋 Admin Credentials:');
  console.log(`   Phone/Email: ${user.phone}`);
  console.log(`   Password   : ${password}`);
  console.log(`   Role       : ${user.role}`);
  console.log(`   Status     : ${user.isActive ? 'Active' : 'Inactive'}`);
  console.log('-----------------------------------------');

  await AppDataSource.destroy();
  process.exit(0);
}

main().catch(err => {
  console.error('❌ Error creating admin user:', err);
  process.exit(1);
});
