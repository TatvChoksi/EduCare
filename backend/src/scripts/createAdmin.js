import bcrypt from 'bcryptjs';
import { connectDB, disconnectDB } from '../config/db.js';
import { User } from '../models/User.js';

async function createAdmin() {
  const email = process.env.ADMIN_EMAIL || 'admin@edunova.local';
  const password = process.env.ADMIN_PASSWORD || 'Admin@123456';
  const name = process.env.ADMIN_NAME || 'Platform Administrator';

  await connectDB();

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`Admin already exists: ${email}`);
    await disconnectDB();
    return;
  }

  const passwordHash = await bcrypt.hash(password, 12);
  await User.create({
    name,
    email,
    mobile: '9999999999',
    passwordHash,
    role: 'admin',
    isVerified: true,
    isActive: true
  });

  console.log(`Admin created successfully: ${email}`);
  await disconnectDB();
}

createAdmin().catch(async (err) => {
  console.error('Failed to create admin:', err);
  await disconnectDB();
  process.exit(1);
});
