export type AdminRole = 'super_admin' | 'kyc_reviewer' | 'support_agent' | 'auditor' | 'viewer';

export type Permission =
  | 'customers:read'
  | 'customers:write'
  | 'kyc:review'
  | 'approvals:manage'
  | 'alerts:manage'
  | 'complaints:manage'
  | 'audit:read'
  | 'content:manage';

const rolePermissions: Record<AdminRole, Permission[]> = {
  super_admin: [
    'customers:read', 'customers:write', 'kyc:review',
    'approvals:manage', 'alerts:manage', 'complaints:manage',
    'audit:read', 'content:manage',
  ],
  kyc_reviewer: ['customers:read', 'kyc:review'],
  support_agent: ['customers:read', 'complaints:manage'],
  auditor: ['customers:read', 'audit:read'],
  viewer: ['customers:read'],
};

export function hasPermission(role: AdminRole, permission: Permission): boolean {
  return rolePermissions[role]?.includes(permission) ?? false;
}
