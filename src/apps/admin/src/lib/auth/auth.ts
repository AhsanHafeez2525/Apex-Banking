export interface AdminSession {
  userId: string;
  role: string;
  token: string;
}

export function getSession(): AdminSession | null {
  return null;
}
