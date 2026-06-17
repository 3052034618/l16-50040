import mongoose from 'mongoose';
import { config } from '../config';
import { User } from '../models/User';

const seedDatabase = async () => {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('已连接到数据库');

    const adminEmail = 'admin@example.com';
    const existingAdmin = await User.findOne({ email: adminEmail });

    if (existingAdmin) {
      console.log('管理员账号已存在:', adminEmail);
    } else {
      const admin = new User({
        email: adminEmail,
        password: 'admin123',
        name: '系统管理员',
        role: 'admin',
        isVerified: true,
      });
      await admin.save();
      console.log('管理员账号已创建:');
      console.log('邮箱:', adminEmail);
      console.log('密码: admin123');
    }

    const testEmail = 'user@example.com';
    const existingUser = await User.findOne({ email: testEmail });

    if (existingUser) {
      console.log('测试用户账号已存在:', testEmail);
    } else {
      const user = new User({
        email: testEmail,
        password: 'user123',
        name: '测试用户',
        role: 'user',
        isVerified: true,
      });
      await user.save();
      console.log('测试用户账号已创建:');
      console.log('邮箱:', testEmail);
      console.log('密码: user123');
    }

    console.log('数据库初始化完成');
    process.exit(0);
  } catch (error) {
    console.error('数据库初始化失败:', error);
    process.exit(1);
  }
};

seedDatabase();
