import nodemailer from 'nodemailer';
import { config } from '../config';

const transporter = nodemailer.createTransport({
  host: config.email.host,
  port: config.email.port,
  secure: config.email.port === 465,
  auth: {
    user: config.email.user,
    pass: config.email.pass,
  },
});

interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

export const sendEmail = async (options: EmailOptions): Promise<void> => {
  try {
    await transporter.sendMail({
      from: config.email.from,
      to: options.to,
      subject: options.subject,
      html: options.html,
    });
  } catch (error) {
    console.error('发送邮件失败:', error);
    if (config.nodeEnv === 'development') {
      console.log('📧 开发环境邮件内容:');
      console.log('收件人:', options.to);
      console.log('主题:', options.subject);
      console.log('内容:', options.html);
    }
  }
};

export const sendVerificationEmail = async (to: string, name: string, token: string): Promise<void> => {
  const verificationUrl = `${config.frontendUrl}/verify-email?token=${token}`;
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>欢迎加入，${name}！</h2>
      <p>请点击下面的按钮验证您的邮箱地址：</p>
      <a href="${verificationUrl}" style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">验证邮箱</a>
      <p>如果按钮无法点击，请复制以下链接到浏览器：</p>
      <p style="word-break: break-all; color: #666;">${verificationUrl}</p>
      <p>此链接将在24小时后失效。</p>
      <p>如果您没有注册此账号，请忽略此邮件。</p>
      <hr>
      <p style="color: #999; font-size: 12px;">这是一封自动发送的邮件，请勿回复。</p>
    </div>
  `;
  await sendEmail({ to, subject: '请验证您的邮箱', html });
};

export const sendNewDeviceLoginAlert = async (
  to: string,
  name: string,
  deviceInfo: { browser: string; os: string; ip: string; time: string }
): Promise<void> => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>安全提醒：新设备登录</h2>
      <p>您好，${name}！</p>
      <p>我们检测到您的账号在一台新设备上登录：</p>
      <div style="background-color: #F3F4F6; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <p><strong>浏览器：</strong>${deviceInfo.browser}</p>
        <p><strong>操作系统：</strong>${deviceInfo.os}</p>
        <p><strong>IP地址：</strong>${deviceInfo.ip}</p>
        <p><strong>登录时间：</strong>${deviceInfo.time}</p>
      </div>
      <p>如果这是您本人的操作，您可以忽略此提醒。</p>
      <p>如果您怀疑这是未授权的访问，请立即：</p>
      <ul>
        <li>修改您的密码</li>
        <li>在账号管理中注销所有会话</li>
        <li>联系我们的客服团队</li>
      </ul>
      <a href="${config.frontendUrl}/account" style="display: inline-block; padding: 12px 24px; background-color: #EF4444; color: white; text-decoration: none; border-radius: 6px; margin: 10px 0;">查看账号安全</a>
      <hr>
      <p style="color: #999; font-size: 12px;">这是一封自动发送的邮件，请勿回复。</p>
    </div>
  `;
  await sendEmail({ to, subject: '安全提醒：新设备登录检测', html });
};

export const sendForceLogoutNotification = async (to: string, name: string): Promise<void> => {
  const html = `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2>账号安全通知</h2>
      <p>您好，${name}！</p>
      <p>由于安全原因，您的账号已被管理员强制下线。</p>
      <p>所有活跃会话已被注销，您需要重新登录才能访问您的账号。</p>
      <p>如果您对此有任何疑问，请联系我们的客服团队。</p>
      <a href="${config.frontendUrl}/login" style="display: inline-block; padding: 12px 24px; background-color: #4F46E5; color: white; text-decoration: none; border-radius: 6px; margin: 20px 0;">重新登录</a>
      <hr>
      <p style="color: #999; font-size: 12px;">这是一封自动发送的邮件，请勿回复。</p>
    </div>
  `;
  await sendEmail({ to, subject: '账号安全通知：您的账号已被强制下线', html });
};
