import type { Employee, Invitation, PlanLimits } from '../types';

export interface AuthMatchResult {
  allowed: boolean;
  employee?: Employee;
  reason: string;
}

/**
 * Mandatory CyberShield authentication policy:
 * 1. Exact registered work email match ONLY (never domain-only auto-join).
 * 2. Suspended or deactivated employees are strictly denied.
 * 3. Invited accounts require accepting an invitation token matching the exact email.
 */
export function verifyExactWorkEmailAccess(
  employees: Employee[],
  authenticatedEmail: string,
): AuthMatchResult {
  const normalized = authenticatedEmail.trim().toLowerCase();
  if (!normalized) {
    return { allowed: false, reason: 'An authenticated work email is required.' };
  }

  const matched = employees.find((emp) => emp.email.trim().toLowerCase() === normalized);
  if (!matched) {
    return {
      allowed: false,
      reason:
        'This email address is not registered by your company administrator. Same-domain self-registration is disabled.',
    };
  }

  if (matched.status === 'suspended') {
    return {
      allowed: false,
      reason: 'This account has been suspended by your organisation administrator.',
    };
  }

  if (matched.status === 'deactivated') {
    return {
      allowed: false,
      reason: 'This account has been deactivated and cannot access workspace resources.',
    };
  }

  if (matched.status === 'invited') {
    return {
      allowed: false,
      reason: 'Account activation pending. Please complete invitation verification before signing in.',
    };
  }

  return { allowed: true, employee: matched, reason: 'Exact registered work email verified.' };
}

/**
 * Resolves organisation-scoped username login.
 */
export function resolveUsernameLogin(
  employees: Employee[],
  usernameInput: string,
): AuthMatchResult {
  const normalized = usernameInput.trim().toLowerCase();
  if (!normalized) {
    return { allowed: false, reason: 'Username is required.' };
  }

  const matched = employees.find((emp) => emp.username.trim().toLowerCase() === normalized);
  if (!matched) {
    return { allowed: false, reason: 'Invalid username or password.' };
  }

  if (matched.status !== 'active') {
    return {
      allowed: false,
      reason: `Account is currently "${matched.status}" and cannot access protected resources.`,
    };
  }

  return { allowed: true, employee: matched, reason: 'Username resolved to active employee account.' };
}

/**
 * Validates that an invitation is pending, unexpired, and matches the exact invited email.
 */
export function validateInvitationAcceptance(
  invitation: Invitation,
  acceptingEmail: string,
  now: Date = new Date(),
): { valid: boolean; reason: string } {
  if (invitation.status !== 'pending') {
    return { valid: false, reason: `Invitation is no longer valid (status: ${invitation.status}).` };
  }

  const expiry = new Date(invitation.expiresAt);
  if (Number.isNaN(expiry.getTime()) || expiry.getTime() <= now.getTime()) {
    return { valid: false, reason: 'Invitation token has expired. Request a new invitation.' };
  }

  if (invitation.email.trim().toLowerCase() !== acceptingEmail.trim().toLowerCase()) {
    return {
      valid: false,
      reason: 'Invitations can only be accepted using the exact work email address invited.',
    };
  }

  return { valid: true, reason: 'Invitation verified for exact invited email.' };
}

/**
 * Enforces SaaS plan quota limits.
 */
export function checkPlanQuota(
  limits: PlanLimits,
  metric: 'employees' | 'assets' | 'aiAssessments' | 'reports' | 'storageMb',
  currentUsage: number,
  increment: number = 1,
): { allowed: boolean; reason?: string } {
  const capMap: Record<typeof metric, number> = {
    employees: limits.maxEmployees,
    assets: limits.maxAssets,
    aiAssessments: limits.maxAiAssessmentsPerMonth,
    reports: limits.maxReportsPerMonth,
    storageMb: limits.maxStorageMb,
  };
  const cap = capMap[metric];
  if (currentUsage + increment > cap) {
    return {
      allowed: false,
      reason: `${limits.name} plan limit reached for ${metric} (${currentUsage}/${cap}). Upgrade your plan to continue.`,
    };
  }
  return { allowed: true };
}
