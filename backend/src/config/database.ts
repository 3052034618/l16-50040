import mongoose from 'mongoose';
import { config } from './index';

export const connectDatabase = async (): Promise<void> => {
  try {
    await mongoose.connect(config.mongodbUri);
    console.log('✅ 成功连接到 MongoDB 数据库');

    mongoose.connection.on('error', (error) => {
      console.error('❌ 数据库连接错误:', error);
    });

    mongoose.connection.on('disconnected', () => {
      console.log('⚠️  数据库连接已断开');
    });
  } catch (error) {
    console.error('❌ 连接数据库失败:', error);
    process.exit(1);
  }
};
