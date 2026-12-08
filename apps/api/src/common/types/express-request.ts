import { Request } from 'express';
import { Role } from '../../generated/prisma/client.js';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: Role;
  mustChangePassword: boolean;
  sessionId: string;
}

export interface RequestWithId extends Request {
  requestId: string;
  user?: AuthUser;
}
