import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateRiskScore, classifyRiskLevel } from './riskEngine';
import { resolvePermission, canModifyOwnerStatus } from './permissionEngine';
import { validateEmployeeImportRows, validateInventoryImportRows } from './importValidator';
import {
  verifyExactWorkEmailAccess,
  resolveUsernameLogin,
  validateInvitationAcceptance,
  checkPlanQuota,
} from './authPolicy';
import { PLAN_CATALOG, type Employee, type Organisation, type RoleRecord, type UserPermissionOverride } from '../types';

const baseOrg: Organisation = {
  id: 'org-1',
  legalName: 'Apex Systems Ltd',
  displayName: 'Apex Systems',
  email: 'security@apex.example',
  website: 'https://apex.example',
  industry: 'Technology',
  companySize: '50-200',
  country: 'India',
  state: 'Maharashtra',
  city: 'Pune',
  address: 'Hinjawadi Phase 2',
  contactNumber: '+91-20-5555-0100',
  description: 'Test org',
  ownerUid: 'uid-owner',
  ownerEmail: 'owner@apex.example',
  plan: 'professional',
  status: 'active',
  securityObjectives: ['ISO 27001 readiness'],
  onboardingCompleted: true,
  restrictedModules: ['integrations'],
  aiAssessmentsUsedThisMonth: 2,
  reportsGeneratedThisMonth: 1,
  storageUsedMb: 12,
  renewalDate: '2027-01-01',
  createdAt: '2026-01-01T00:00:00Z',
  updatedAt: '2026-01-01T00:00:00Z',
};

const analystRole: RoleRecord = {
  id: 'role-analyst',
  orgId: 'org-1',
  name: 'Security Analyst',
  description: 'Analyst',
  isSystem: true,
  isActive: true,
  permissions: {
    dashboard: ['view'],
    vulnerabilities: ['view', 'create', 'edit'],
    integrations: ['view'],
  },
  createdAt: '2026-01-01T00:00:00Z',
};

const activeEmployee: Employee = {
  id: 'emp-1',
  orgId: 'org-1',
  employeeId: 'EMP-001',
  fullName: 'Riya Patel',
  email: 'riya@apex.example',
  username: 'riya.patel',
  department: 'Security',
  designation: 'Security Analyst',
  roleId: 'role-analyst',
  contactNumber: '555-0101',
  joiningDate: '2025-04-10',
  status: 'active',
  createdAt: '2026-01-01T00:00:00Z',
};

const ownerEmployee: Employee = {
  ...activeEmployee,
  id: 'emp-owner',
  employeeId: 'EMP-000',
  fullName: 'Owner Admin',
  email: 'owner@apex.example',
  username: 'owner.admin',
  roleId: 'role-owner',
  isOwner: true,
};

test('deterministic risk formula calculates score and classification accurately', () => {
  const high = calculateRiskScore(4, 4, 4);
  assert.equal(high.score, 80);
  assert.equal(high.level, 'Critical');

  const med = calculateRiskScore(2, 2, 2);
  assert.equal(med.score, 40);
  assert.equal(med.level, 'Medium');

  const low = calculateRiskScore(1, 1, 1);
  assert.equal(low.score, 20);
  assert.equal(low.level, 'Low');

  const highBand = calculateRiskScore(3, 3, 3);
  assert.equal(highBand.score, 60);
  assert.equal(highBand.level, 'High');

  assert.equal(classifyRiskLevel(24), 'Low');
  assert.equal(classifyRiskLevel(25), 'Medium');
  assert.equal(classifyRiskLevel(49), 'Medium');
  assert.equal(classifyRiskLevel(50), 'High');
  assert.equal(classifyRiskLevel(74), 'High');
  assert.equal(classifyRiskLevel(75), 'Critical');
  assert.throws(() => calculateRiskScore(0, 3, 3));
  assert.throws(() => calculateRiskScore(3, 6, 3));
});

test('permission resolution respects org restriction, explicit deny, explicit grant, expiry, and deny-by-default', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  const overrides: UserPermissionOverride[] = [
    {
      id: 'ov-1',
      orgId: 'org-1',
      employeeId: 'emp-1',
      module: 'vulnerabilities',
      action: 'edit',
      effect: 'deny',
      reason: 'Under audit freeze',
      createdBy: 'owner@apex.example',
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'ov-2',
      orgId: 'org-1',
      employeeId: 'emp-1',
      module: 'reports',
      action: 'download',
      effect: 'grant',
      reason: 'Temporary audit window',
      expiresAt: '2026-12-30T00:00:00Z',
      createdBy: 'owner@apex.example',
      createdAt: '2026-12-01T00:00:00Z',
    },
    {
      id: 'ov-3',
      orgId: 'org-1',
      employeeId: 'emp-1',
      module: 'auditLogs',
      action: 'view',
      effect: 'grant',
      reason: 'Expired grant',
      expiresAt: '2026-12-01T00:00:00Z',
      createdBy: 'owner@apex.example',
      createdAt: '2026-11-01T00:00:00Z',
    },
  ];

  // Org restriction overrides role permission
  const orgDenied = resolvePermission({
    employee: activeEmployee,
    role: analystRole,
    org: baseOrg,
    overrides,
    module: 'integrations',
    action: 'view',
    now,
  });
  assert.equal(orgDenied.allowed, false);
  assert.equal(orgDenied.source, 'org_restriction');

  // Individual deny overrides role permission
  const indDenied = resolvePermission({
    employee: activeEmployee,
    role: analystRole,
    org: baseOrg,
    overrides,
    module: 'vulnerabilities',
    action: 'edit',
    now,
  });
  assert.equal(indDenied.allowed, false);
  assert.equal(indDenied.source, 'individual_deny');

  // Unexpired individual grant succeeds
  const indGranted = resolvePermission({
    employee: activeEmployee,
    role: analystRole,
    org: baseOrg,
    overrides,
    module: 'reports',
    action: 'download',
    now,
  });
  assert.equal(indGranted.allowed, true);
  assert.equal(indGranted.source, 'individual_grant');

  // Expired individual grant falls through to deny-by-default
  const expired = resolvePermission({
    employee: activeEmployee,
    role: analystRole,
    org: baseOrg,
    overrides,
    module: 'auditLogs',
    action: 'view',
    now,
  });
  assert.equal(expired.allowed, false);
  assert.equal(expired.source, 'deny_by_default');
});

test('final active company owner cannot be suspended or demoted', () => {
  const blocked = canModifyOwnerStatus({
    employees: [ownerEmployee, activeEmployee],
    targetEmployeeId: 'emp-owner',
    nextStatus: 'suspended',
    ownerRoleId: 'role-owner',
  });
  assert.equal(blocked.allowed, false);

  const allowedWithSecondOwner = canModifyOwnerStatus({
    employees: [
      ownerEmployee,
      { ...activeEmployee, roleId: 'role-owner', isOwner: true },
    ],
    targetEmployeeId: 'emp-owner',
    nextStatus: 'suspended',
    ownerRoleId: 'role-owner',
  });
  assert.equal(allowedWithSecondOwner.allowed, true);
});

test('auth policy enforces exact work email, blocks same-domain self-join, checks suspension and invitation expiry', () => {
  const list = [activeEmployee, { ...activeEmployee, id: 'emp-2', email: 'suspended@apex.example', username: 'susp.user', status: 'suspended' as const }];

  // Same domain but unregistered email MUST be denied
  assert.equal(verifyExactWorkEmailAccess(list, 'stranger@apex.example').allowed, false);

  // Registered active email allowed
  assert.equal(verifyExactWorkEmailAccess(list, 'RIYA@APEX.EXAMPLE').allowed, true);

  // Suspended employee denied
  assert.equal(verifyExactWorkEmailAccess(list, 'suspended@apex.example').allowed, false);
  assert.equal(resolveUsernameLogin(list, 'susp.user').allowed, false);

  // Active username allowed
  assert.equal(resolveUsernameLogin(list, 'riya.patel').allowed, true);

  // Invitation email mismatch rejected
  const invite = {
    id: 'inv-1',
    orgId: 'org-1',
    employeeRecordId: 'emp-3',
    email: 'invited@apex.example',
    roleId: 'role-analyst',
    tokenHash: 'hash',
    expiresAt: '2026-12-30T00:00:00Z',
    status: 'pending' as const,
    invitedBy: 'owner@apex.example',
    createdAt: '2026-12-20T00:00:00Z',
  };
  assert.equal(validateInvitationAcceptance(invite, 'other@apex.example', new Date('2026-12-24T00:00:00Z')).valid, false);
  assert.equal(validateInvitationAcceptance(invite, 'invited@apex.example', new Date('2027-01-05T00:00:00Z')).valid, false);
  assert.equal(validateInvitationAcceptance(invite, 'invited@apex.example', new Date('2026-12-24T00:00:00Z')).valid, true);
});

test('excel import validators catch duplicates, missing fields, and invalid owner references', () => {
  const empRes = validateEmployeeImportRows(
    [
      {
        'Employee ID': 'EMP-100',
        'Full Name': 'Maya Rao',
        'Official Work Email': 'maya@apex.example',
        Username: 'maya.rao',
        Department: 'IT',
        Designation: 'Engineer',
        Role: 'Security Analyst',
        'Account Status': 'active',
      },
      {
        'Employee ID': 'EMP-100',
        'Full Name': 'Duplicate Row',
        'Official Work Email': 'maya@apex.example',
        Username: 'maya.rao',
        Role: 'Unknown Role',
      },
    ],
    {},
    new Set(['riya@apex.example']),
    new Set(['emp-001']),
    new Set(['riya.patel']),
    new Set(['security analyst', 'employee']),
  );

  assert.equal(empRes.validRows.length, 1);
  // Active status in CSV must downgrade to invited until identity verification
  assert.equal(empRes.validRows[0].data.status, 'invited');
  assert.equal(empRes.invalidRows.length, 1);
  assert.equal(empRes.duplicateRows, 1);

  const assetRes = validateInventoryImportRows(
    [
      {
        'Asset ID': 'AST-50',
        'Asset Name': 'Core Prod DB',
        'Asset Category': 'Database',
        'Owner Employee ID': 'EMP-001',
        'Asset Criticality': 'Critical',
        Environment: 'Production',
        Status: 'Active',
      },
      {
        'Asset ID': 'AST-51',
        'Asset Name': 'Orphan Server',
        'Asset Category': 'Server',
        'Owner Employee ID': 'EMP-999',
        'Asset Criticality': 'Extreme',
      },
    ],
    {},
    new Set(['ast-001']),
    new Set(['emp-001']),
  );
  assert.equal(assetRes.validRows.length, 1);
  assert.equal(assetRes.invalidRows.length, 1);
});

test('plan quota enforcement blocks overages', () => {
  assert.equal(checkPlanQuota(PLAN_CATALOG.trial, 'employees', 25, 1).allowed, false);
  assert.equal(checkPlanQuota(PLAN_CATALOG.trial, 'employees', 24, 1).allowed, true);
});
