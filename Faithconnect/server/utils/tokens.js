import jwt from 'jsonwebtoken';
import crypto from 'crypto';
export const signAccess = (u) => jwt.sign({ id: u._id, role: u.role }, process.env.JWT_SECRET, { expiresIn: '15m', algorithm: 'HS256' });
export const signRefresh = (u) => jwt.sign({ id: u._id }, process.env.JWT_REFRESH_SECRET, { expiresIn: '7d', algorithm: 'HS256' });
export const sha = (s) => crypto.createHash('sha256').update(s).digest('hex');
export const otp4 = () => String(crypto.randomInt(1000, 10000));
export const bookingNo = () => 'FC' + Date.now().toString(36).toUpperCase() + crypto.randomInt(100, 999);
