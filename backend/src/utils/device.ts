import { Request } from 'express';
import UAParser from 'ua-parser-js';
import crypto from 'crypto';
import { DeviceInfo } from '../types';

export const getDeviceInfo = (req: Request): DeviceInfo => {
  const userAgent = req.headers['user-agent'] || 'unknown';
  const parser = new UAParser(userAgent);
  const result = parser.getResult();

  const browser = result.browser.name || 'Unknown Browser';
  const os = result.os.name || 'Unknown OS';
  const device = result.device.type || 'Desktop';
  const ip = getClientIp(req);
  const fingerprint = generateFingerprint(req);

  return {
    userAgent,
    browser,
    os,
    device,
    ip,
    fingerprint,
  };
};

export const getClientIp = (req: Request): string => {
  const forwarded = req.headers['x-forwarded-for'] as string;
  if (forwarded) {
    return forwarded.split(',')[0].trim();
  }
  const realIp = req.headers['x-real-ip'] as string;
  if (realIp) {
    return realIp;
  }
  return req.socket.remoteAddress || 'unknown';
};

export const generateFingerprint = (req: Request): string => {
  const userAgent = req.headers['user-agent'] || '';
  const acceptLanguage = req.headers['accept-language'] || '';
  const acceptEncoding = req.headers['accept-encoding'] || '';
  const accept = req.headers['accept'] || '';
  const connection = req.headers['connection'] || '';

  const raw = `${userAgent}|${acceptLanguage}|${acceptEncoding}|${accept}|${connection}`;
  return crypto.createHash('sha256').update(raw).digest('hex');
};

export const isNewDevice = async (
  userId: string,
  fingerprint: string,
  SessionModel: { findOne: (query: object) => Promise<unknown> }
): Promise<boolean> => {
  const existingSession = await SessionModel.findOne({
    userId,
    fingerprint,
    isActive: true,
  });
  return !existingSession;
};
