import type {
  Employee,
  Organisation,
  PermissionAction,
  PermissionModule,
  RoleRecord,
  UserPermissionOverride,
} from '../types';

export interface PermissionResolution {
  allowed: boolean;
  source:
    | 'platform_restriction'
    | 'org_restriction'
    | 'account_inactive'
    | 'individual_deny'
    | 'individual_grant'
    | 'role_permission'
    | 'deny_by_default';
  reason: string;
}

/**
 * Precedence order:
 * 1. Platform restrictions (deny)
 * 2. Active account check (suspended/deactivated/invited denied)
 * 3. Organisation restrictions (deny)
 * 4. Individual explicit denials (respecting expiry)
 * 5. Individual explicit grants (respecting expiry)
 * 6. Assigned role permissions
 * 7. Deny-by-default
 */
export function resolvePermission(params: {
  employee: Employee;
  role: RoleRecord | undefined;
  org: Organisation;
  overrides: UserPermissionOverride[];
  module: PermissionModule;
  action: PermissionAction;
  platformRestrictedModules?: PermissionModule[];
  now?: Date;
}): PermissionResolution {
  const {
    employee,
    role,
    org,
    overrides,
    module,
    action,
    platformRestrictedModules = [],
    now = new Date(),
  } = params;

  if (platformRestrictedModules.includes(module)) {
    return {
      allowed: false,
      source: 'platform_restriction',
      reason: `Module "${module}" is restricted at the platform level.`,
    };
  }

  if (employee.status !== 'active') {
    return {
      allowed: false,
      source: 'account_inactive',
      reason: `Account status is "${employee.status}". Active status is required.`,
    };
  }

  if (org.status === 'suspended' || org.restrictedModules.includes(module)) {
    return {
      allowed: false,
      source: 'org_restriction',
      reason: `Module "${module}" is restricted by organisation policy.`,
    };
  }

  const activeOverrides = overrides.filter((ov) => {
    if (ov.employeeId !== employee.id || ov.module !== module || ov.action !== action) {
      return false;
    }
    if (ov.expiresAt) {
      const expiry = new Date(ov.expiresAt);
      if (Number.isNaN(expiry.getTime()) || expiry.getTime() <= now.getTime()) {
        return false;
      }
    }
    return true;
  });

  const denyOverride = activeOverrides.find((ov) => ov.effect === 'deny');
  if (denyOverride) {
    return {
      allowed: false,
      source: 'individual_deny',
      reason: denyOverride.reason || 'Explicit individual denial override.',
    };
  }

  const grantOverride = activeOverrides.find((ov) => ov.effect === 'grant');
  if (grantOverride) {
    return {
      allowed: true,
      source: 'individual_grant',
      reason: grantOverride.reason || 'Explicit individual grant override.',
    };
  }

  if (role && role.isActive) {
    const allowedActions = role.permissions[module] ?? [];
    if (allowedActions.includes(action)) {
      return {
        allowed: true,
        source: 'role_permission',
        reason: `Granted by assigned role "${role.name}".`,
      };
    }
  }

  return {
    allowed: false,
    source: 'deny_by_default',
    reason: 'No matching grant found (deny-by-default).',
  };
}

/**
 * Protects the final active company owner / super administrator from accidental removal or demotion.
 */
export function canModifyOwnerStatus(params: {
  employees: Employee[];
  targetEmployeeId: string;
  nextStatus?: Employee['status'];
  nextRoleId?: string;
  ownerRoleId: string;
}): { allowed: boolean; reason?: string } {
  const { employees, targetEmployeeId, nextStatus, nextRoleId, ownerRoleId } = params;
  const target = employees.find((e) => e.id === targetEmployeeId);
  if (!target) {
    return { allowed: false, reason: 'Employee record not found.' };
  }

  const isCurrentlyActiveOwner =
    target.status === 'active' && (target.isOwner || target.roleId === ownerRoleId);

  if (!isCurrentlyActiveOwner) {
    return { allowed: true };
  }

  const activeOwnersCount = employees.filter(
    (e) => e.status === 'active' && (e.isOwner || e.roleId === ownerRoleId),
  ).length;

  const isDemoting = nextRoleId !== undefined && nextRoleId !== ownerRoleId;
  const isDeactivating = nextStatus !== undefined && nextStatus !== 'active';

  if ((isDemoting || isDeactivating) && activeOwnersCount <= 1) {
    return {
      allowed: false,
      reason:
        'Cannot remove, suspend, or demote the final active Company Owner. Assign another active owner first.',
    };
  }

  return { allowed: true };
}
