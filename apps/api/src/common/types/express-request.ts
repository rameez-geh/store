import { Request } from 'express';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: { id: string; key: string | null; name: string; rank: number; isSystem: boolean };
  // Resolved from the role on every request (ADR 0005, ADR 0007).
  permissions: string[];
  mustChangePassword: boolean;
  sessionId: string;
}

export interface RequestWithId extends Request {
  requestId: string;
  user?: AuthUser;
}
