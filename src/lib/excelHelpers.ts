import * as XLSX from 'xlsx';
import { EMPLOYEE_IMPORT_FIELDS, INVENTORY_IMPORT_FIELDS, type RowError } from './importValidator';

export function downloadEmployeeTemplate() {
  const sampleRows = [
    {
      'Employee ID': 'EMP-101',
      'Full Name': 'Priya Sharma',
      'Official Work Email': 'priya.sharma@company.com',
      Username: 'priya.sharma',
      Department: 'Security Operations',
      Designation: 'Security Analyst',
      'Reporting Manager': 'EMP-001',
      Role: 'Security Analyst',
      'Contact Number': '+91-98000-00001',
      'Joining Date': '2026-12-24',
      'Account Status': 'invited',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sampleRows, { header: [...EMPLOYEE_IMPORT_FIELDS] });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Employees');
  XLSX.writeFile(wb, 'CyberShield_Employee_Import_Template.xlsx');
}

export function downloadInventoryTemplate() {
  const sampleRows = [
    {
      'Asset ID': 'AST-101',
      'Asset Name': 'Customer Web Portal',
      'Asset Category': 'Application',
      Description: 'External customer facing web portal',
      'Owner Employee ID': 'EMP-001',
      Department: 'Engineering',
      'IP Address': '10.10.1.24',
      'Operating System': 'Linux',
      'Technology/Version': 'Node.js 20',
      Environment: 'Production',
      Location: 'ap-south-1',
      'Asset Criticality': 'High',
      'Registration Date': '2026-12-24',
      Status: 'Active',
    },
  ];
  const ws = XLSX.utils.json_to_sheet(sampleRows, { header: [...INVENTORY_IMPORT_FIELDS] });
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Inventory');
  XLSX.writeFile(wb, 'CyberShield_Inventory_Import_Template.xlsx');
}

export async function parseSpreadsheetFile(file: File): Promise<{
  headers: string[];
  rows: Record<string, string>[];
}> {
  const buffer = await file.arrayBuffer();
  const workbook = XLSX.read(buffer, { type: 'array' });
  const firstSheet = workbook.SheetNames[0];
  if (!firstSheet) {
    throw new Error('Spreadsheet contains no sheets.');
  }
  const sheet = workbook.Sheets[firstSheet];
  const jsonRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' });
  const headers =
    jsonRows.length > 0
      ? Object.keys(jsonRows[0])
      : (XLSX.utils.sheet_to_json<string[]>(sheet, { header: 1 })[0] ?? []).map(String);

  const normalizedRows: Record<string, string>[] = jsonRows.map((row) => {
    const out: Record<string, string> = {};
    for (const key of Object.keys(row)) {
      out[key] = String(row[key] ?? '').trim();
    }
    return out;
  });

  return { headers, rows: normalizedRows };
}

export function downloadImportErrorReport(fileName: string, errors: RowError[]) {
  const ws = XLSX.utils.json_to_sheet(
    errors.map((err) => ({
      'Row Number': err.row,
      Field: err.field,
      'Reason for Failure': err.message,
    })),
  );
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Errors');
  XLSX.writeFile(wb, `Import_Errors_${fileName.replace(/\.[^/.]+$/, '')}.xlsx`);
}

export function exportRecordsToCsv(fileName: string, rows: Record<string, unknown>[]) {
  const ws = XLSX.utils.json_to_sheet(rows);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Export');
  XLSX.writeFile(wb, `${fileName}.csv`, { bookType: 'csv' });
}
