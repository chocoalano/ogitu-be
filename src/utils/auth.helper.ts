import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { appConfig } from '../config/app';

export class AuthHelper {
  static async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, appConfig.bcrypt.rounds);
  }

  static async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }

  static generateToken(payload: any): string {
    return jwt.sign(payload, appConfig.jwt.secret, {
      expiresIn: appConfig.jwt.expiresIn as any,
    });
  }

  static generateRefreshToken(payload: any): string {
    return jwt.sign(payload, appConfig.jwt.secret, {
      expiresIn: appConfig.jwt.refreshExpiresIn as any,
    });
  }

  static verifyToken(token: string): any {
    try {
      return jwt.verify(token, appConfig.jwt.secret);
    } catch (error) {
      return null;
    }
  }

  static decodeToken(token: string): any {
    return jwt.decode(token);
  }
}

export default AuthHelper;
