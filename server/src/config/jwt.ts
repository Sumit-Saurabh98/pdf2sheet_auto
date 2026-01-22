
import jwt, { SignOptions } from 'jsonwebtoken';
import { StringValue } from 'ms';
import dotenv from "dotenv";
dotenv.config()

export interface JWTPayload {
  userId: string;
  email: string;
}

export const generateToken = (payload: JWTPayload): string => {
  const secret = process.env.JWT_SECRET || 'fallback-secret-key-change-in-production';
  const expiresIn = (process.env.JWT_EXPIRES_IN || '7d') as StringValue;

  const options: SignOptions = { expiresIn };
  return jwt.sign(payload, secret, options);
}

export const verifyToken = (token: string): JWTPayload => {
  const secret = process.env.JWT_SECRET || 'fallback-secret-key-change-in-production';

  try {
    const decoded = jwt.verify(token, secret) as JWTPayload;
    return decoded;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
};

export const extractTokenFromHeader = (authHeader: string | undefined): string | null => {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.substring(7); // Remove 'Bearer ' prefix
};
