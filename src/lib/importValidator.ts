import type { AccountStatus, AssetCategory, Criticality } from '../types';

export interface RowError {
  row: number;
  field: string;
  message: string;
}

export interface ValidatedImportResult<T> {
  validRows: { rowNumber: number; data: T }[];
  invalidRows: { rowNumber: number; raw: Record<string, string>; errors: RowError[] }[];
  duplicateRows: number;
  totalRows: number;
  errors: RowError[];
}

export const EMPLOYEE_IMPORT_FIELDS = [
  'Employee ID',
  'Full Name',
  'Official Work Email',
  'Username',
  'Department',
  'Designation',
  'Reporting Manager',
  'Role',
  'Contact Number',
  'Joining Date',
  'Account Status',
] as const;

export const INVENTORY_IMPORT_FIELDS = [
  'Asset ID',
  'Asset Name',
  'Asset Category',
  'Description',
  'Owner Employee ID',
  'Department',
  'IP Address',
  'Operating System',
  'Technology/Version',
  'Environment',
  'Location',
  'Asset Criticality',
  'Registration Date',
  'Status',
] as const;

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_CATEGORIES = new Set<AssetCategory>([
  'Laptop',
  'Desktop',
  'Server',
  'Database',
  'Application',
  'Cloud Infrastructure',
  'Network Device',
  'Firewall',
  'Storage',
  'Mobile Device',
]);
const VALID_CRITICALITY = new Set<Criticality>(['Low', 'Medium', 'High', 'Critical']);
const VALID_ENVS = new Set(['Production', 'Staging', 'Development', 'Internal']);
const VALID_ASSET_STATUS = new Set(['Active', 'Maintenance', 'Retired', 'Archived']);
const VALID_EMP_STATUS = new Set<AccountStatus>(['active', 'invited', 'suspended', 'deactivated']);

export interface ParsedEmployeeRow {
  employeeId: string;
  fullName: string;
  email: string;
  username: string;
  department: string;
  designation: string;
  managerId: string;
  roleName: string;
  contactNumber: string;
  joiningDate: string;
  status: AccountStatus;
}

export interface ParsedAssetRow {
  assetId: string;
  name: string;
  category: AssetCategory;
  description: string;
  ownerEmployeeId: string;
  department: string;
  ipAddress: string;
  operatingSystem: string;
  techVersion: string;
  environment: 'Production' | 'Staging' | 'Development' | 'Internal';
  location: string;
  criticality: Criticality;
  registrationDate: string;
  status: 'Active' | 'Maintenance' | 'Retired' | 'Archived';
}

function getMappedValue(
  row: Record<string, string>,
  mapping: Record<string, string>,
  targetField: string,
): string {
  const sourceCol = mapping[targetField] || targetField;
  return String(row[sourceCol] ?? '').trim();
}

export function validateEmployeeImportRows(
  rows: Record<string, string>[],
  mapping: Record<string, string>,
  existingEmails: Set<string>,
  existingEmployeeIds: Set<string>,
  existingUsernames: Set<string>,
  availableRoleNames: Set<string>,
): ValidatedImportResult<ParsedEmployeeRow> {
  const seenEmails = new Set<string>();
  const seenIds = new Set<string>();
  const seenUsernames = new Set<string>();
  const validRows: { rowNumber: number; data: ParsedEmployeeRow }[] = [];
  const invalidRows: { rowNumber: number; raw: Record<string, string>; errors: RowError[] }[] = [];
  const allErrors: RowError[] = [];
  let duplicateRows = 0;

  rows.forEach((raw, idx) => {
    const rowNumber = idx + 2; // Excel row index (header = row 1)
    const rowErrors: RowError[] = [];
    let isDuplicate = false;

    const employeeId = getMappedValue(raw, mapping, 'Employee ID');
    const fullName = getMappedValue(raw, mapping, 'Full Name');
    const email = getMappedValue(raw, mapping, 'Official Work Email').toLowerCase();
    const username = getMappedValue(raw, mapping, 'Username').toLowerCase();
    const department = getMappedValue(raw, mapping, 'Department') || 'General';
    const designation = getMappedValue(raw, mapping, 'Designation') || 'Staff Member';
    const managerId = getMappedValue(raw, mapping, 'Reporting Manager');
    const roleName = getMappedValue(raw, mapping, 'Role') || 'Employee';
    const contactNumber = getMappedValue(raw, mapping, 'Contact Number');
    const joiningDate = getMappedValue(raw, mapping, 'Joining Date') || new Date().toISOString().slice(0, 10);
    const rawStatus = (getMappedValue(raw, mapping, 'Account Status') || 'invited').toLowerCase();

    if (!employeeId) {
      rowErrors.push({ row: rowNumber, field: 'Employee ID', message: 'Employee ID is required.' });
    } else if (existingEmployeeIds.has(employeeId.toLowerCase()) || seenIds.has(employeeId.toLowerCase())) {
      isDuplicate = true;
      rowErrors.push({ row: rowNumber, field: 'Employee ID', message: `Duplicate Employee ID "${employeeId}".` });
    }

    if (!fullName) {
      rowErrors.push({ row: rowNumber, field: 'Full Name', message: 'Full Name is required.' });
    }

    if (!email || !EMAIL_RE.test(email)) {
      rowErrors.push({ row: rowNumber, field: 'Official Work Email', message: 'A valid official work email is required.' });
    } else if (existingEmails.has(email) || seenEmails.has(email)) {
      isDuplicate = true;
      rowErrors.push({ row: rowNumber, field: 'Official Work Email', message: `Duplicate email "${email}".` });
    }

    if (!username) {
      rowErrors.push({ row: rowNumber, field: 'Username', message: 'Username is required.' });
    } else if (!/^[a-z0-9._-]+$/.test(username)) {
      rowErrors.push({
        row: rowNumber,
        field: 'Username',
        message: 'Username may only contain letters, numbers, dots, hyphens, and underscores.',
      });
    } else if (existingUsernames.has(username) || seenUsernames.has(username)) {
      isDuplicate = true;
      rowErrors.push({ row: rowNumber, field: 'Username', message: `Duplicate username "${username}".` });
    }

    if (availableRoleNames.size > 0 && !availableRoleNames.has(roleName.toLowerCase())) {
      rowErrors.push({ row: rowNumber, field: 'Role', message: `Unknown role "${roleName}".` });
    }

    // Security rule: imported employee accounts default to 'invited' and cannot skip verification
    const status: AccountStatus = VALID_EMP_STATUS.has(rawStatus as AccountStatus)
      ? rawStatus === 'active'
        ? 'invited'
        : (rawStatus as AccountStatus)
      : 'invited';

    if (isDuplicate) duplicateRows += 1;

    if (rowErrors.length > 0) {
      invalidRows.push({ rowNumber, raw, errors: rowErrors });
      allErrors.push(...rowErrors);
    } else {
      seenIds.add(employeeId.toLowerCase());
      seenEmails.add(email);
      seenUsernames.add(username);
      validRows.push({
        rowNumber,
        data: {
          employeeId,
          fullName,
          email,
          username,
          department,
          designation,
          managerId,
          roleName,
          contactNumber,
          joiningDate,
          status,
        },
      });
    }
  });

  return {
    validRows,
    invalidRows,
    duplicateRows,
    totalRows: rows.length,
    errors: allErrors,
  };
}

export function validateInventoryImportRows(
  rows: Record<string, string>[],
  mapping: Record<string, string>,
  existingAssetIds: Set<string>,
  existingEmployeeIds: Set<string>,
): ValidatedImportResult<ParsedAssetRow> {
  const seenAssetIds = new Set<string>();
  const validRows: { rowNumber: number; data: ParsedAssetRow }[] = [];
  const invalidRows: { rowNumber: number; raw: Record<string, string>; errors: RowError[] }[] = [];
  const allErrors: RowError[] = [];
  let duplicateRows = 0;

  rows.forEach((raw, idx) => {
    const rowNumber = idx + 2;
    const rowErrors: RowError[] = [];
    let isDuplicate = false;

    const assetId = getMappedValue(raw, mapping, 'Asset ID');
    const name = getMappedValue(raw, mapping, 'Asset Name');
    const category = getMappedValue(raw, mapping, 'Asset Category');
    const description = getMappedValue(raw, mapping, 'Description');
    const ownerEmployeeId = getMappedValue(raw, mapping, 'Owner Employee ID');
    const department = getMappedValue(raw, mapping, 'Department') || 'IT';
    const ipAddress = getMappedValue(raw, mapping, 'IP Address');
    const operatingSystem = getMappedValue(raw, mapping, 'Operating System');
    const techVersion = getMappedValue(raw, mapping, 'Technology/Version');
    const environment = getMappedValue(raw, mapping, 'Environment') || 'Production';
    const location = getMappedValue(raw, mapping, 'Location') || 'Primary DC';
    const criticality = getMappedValue(raw, mapping, 'Asset Criticality') || 'Medium';
    const registrationDate =
      getMappedValue(raw, mapping, 'Registration Date') || new Date().toISOString().slice(0, 10);
    const status = getMappedValue(raw, mapping, 'Status') || 'Active';

    if (!assetId) {
      rowErrors.push({ row: rowNumber, field: 'Asset ID', message: 'Asset ID is required.' });
    } else if (existingAssetIds.has(assetId.toLowerCase()) || seenAssetIds.has(assetId.toLowerCase())) {
      isDuplicate = true;
      rowErrors.push({ row: rowNumber, field: 'Asset ID', message: `Duplicate Asset ID "${assetId}".` });
    }

    if (!name) {
      rowErrors.push({ row: rowNumber, field: 'Asset Name', message: 'Asset Name is required.' });
    }

    if (!VALID_CATEGORIES.has(category as AssetCategory)) {
      rowErrors.push({
        row: rowNumber,
        field: 'Asset Category',
        message: `Invalid category "${category}". Allowed: ${Array.from(VALID_CATEGORIES).join(', ')}.`,
      });
    }

    if (ownerEmployeeId && existingEmployeeIds.size > 0 && !existingEmployeeIds.has(ownerEmployeeId.toLowerCase())) {
      rowErrors.push({
        row: rowNumber,
        field: 'Owner Employee ID',
        message: `Referenced Owner Employee ID "${ownerEmployeeId}" does not exist.`,
      });
    }

    if (!VALID_CRITICALITY.has(criticality as Criticality)) {
      rowErrors.push({
        row: rowNumber,
        field: 'Asset Criticality',
        message: `Invalid criticality "${criticality}". Allowed: Low, Medium, High, Critical.`,
      });
    }

    if (!VALID_ENVS.has(environment)) {
      rowErrors.push({
        row: rowNumber,
        field: 'Environment',
        message: `Invalid environment "${environment}". Allowed: Production, Staging, Development, Internal.`,
      });
    }

    if (!VALID_ASSET_STATUS.has(status)) {
      rowErrors.push({
        row: rowNumber,
        field: 'Status',
        message: `Invalid status "${status}". Allowed: Active, Maintenance, Retired, Archived.`,
      });
    }

    if (isDuplicate) duplicateRows += 1;

    if (rowErrors.length > 0) {
      invalidRows.push({ rowNumber, raw, errors: rowErrors });
      allErrors.push(...rowErrors);
    } else {
      seenAssetIds.add(assetId.toLowerCase());
      validRows.push({
        rowNumber,
        data: {
          assetId,
          name,
          category: category as AssetCategory,
          description,
          ownerEmployeeId,
          department,
          ipAddress,
          operatingSystem,
          techVersion,
          environment: environment as ParsedAssetRow['environment'],
          location,
          criticality: criticality as Criticality,
          registrationDate,
          status: status as ParsedAssetRow['status'],
        },
      });
    }
  });

  return {
    validRows,
    invalidRows,
    duplicateRows,
    totalRows: rows.length,
    errors: allErrors,
  };
}
