import React, { useMemo, useState } from 'react';
import { Plus, Download, Upload, FileSpreadsheet, AlertCircle, CheckCircle2 } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import { canModifyOwnerStatus } from '../lib/permissionEngine';
import { checkPlanQuota } from '../lib/authPolicy';
import {
  EMPLOYEE_IMPORT_FIELDS,
  INVENTORY_IMPORT_FIELDS,
  validateEmployeeImportRows,
  validateInventoryImportRows,
  type ParsedAssetRow,
  type ParsedEmployeeRow,
  type ValidatedImportResult,
} from '../lib/importValidator';
import {
  downloadEmployeeTemplate,
  downloadImportErrorReport,
  downloadInventoryTemplate,
  exportRecordsToCsv,
  parseSpreadsheetFile,
} from '../lib/excelHelpers';
import { PLAN_CATALOG, type Asset, type Employee, type ImportJobRecord } from '../types';
import { AccessDenied, Modal, PageHeader, StatusText } from '../components/WorkspaceUi';

export function EmployeesPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace, registerEmployeePassword } = useWorkspace();
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [form, setForm] = useState({
    employeeId: '',
    fullName: '',
    email: '',
    username: '',
    department: 'Security Operations',
    designation: 'Security Analyst',
    roleId: workspace?.roles.find((r) => r.name === 'Employee')?.id || workspace?.roles[0]?.id || '',
    contactNumber: '',
    joiningDate: new Date().toISOString().slice(0, 10),
    password: '',
    activateImmediately: false,
  });

  if (!hasPermission('employees', 'view')) {
    return <AccessDenied reason={explainPermission('employees', 'view').reason} />;
  }
  if (!workspace) return null;

  const ownerRoleId = workspace.roles.find((r) => r.name === 'Company Owner')?.id || `${workspace.org.id}-role-owner`;
  const canCreate = hasPermission('employees', 'create');
  const canEdit = hasPermission('employees', 'edit');
  const canExport = hasPermission('employees', 'export');

  const filtered = workspace.employees.filter((e) => {
    const q = search.toLowerCase();
    const match =
      !q ||
      e.fullName.toLowerCase().includes(q) ||
      e.email.toLowerCase().includes(q) ||
      e.username.toLowerCase().includes(q) ||
      e.employeeId.toLowerCase().includes(q);
    return match && (statusFilter === 'All' || e.status === statusFilter);
  });

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);

    const quota = checkPlanQuota(PLAN_CATALOG[workspace.org.plan], 'employees', workspace.employees.length, 1);
    if (!quota.allowed) {
      setError(quota.reason || 'Employee limit reached.');
      return;
    }

    const email = form.email.trim().toLowerCase();
    const username = form.username.trim().toLowerCase();
    if (workspace.employees.some((emp) => emp.email.toLowerCase() === email)) {
      setError(`An employee with email "${email}" already exists.`);
      return;
    }
    if (workspace.employees.some((emp) => emp.username.toLowerCase() === username)) {
      setError(`Username "${username}" is already assigned.`);
      return;
    }

    try {
      const tokenResp = await fetch('/api/auth/create-invitation-token', { method: 'POST' });
      const { tokenHash } = (await tokenResp.json()) as { tokenHash: string };
      const empRecordId = `${workspace.org.id}-emp-${Date.now()}`;

      if (form.password.length >= 8) {
        await registerEmployeePassword(email, username, workspace.org.id, form.password);
      }

      const newEmp: Employee = {
        id: empRecordId,
        orgId: workspace.org.id,
        employeeId: form.employeeId.trim() || `EMP-${String(workspace.employees.length + 1).padStart(3, '0')}`,
        fullName: form.fullName.trim(),
        email,
        username,
        department: form.department.trim(),
        designation: form.designation.trim(),
        roleId: form.roleId,
        contactNumber: form.contactNumber.trim(),
        joiningDate: form.joiningDate,
        status: form.activateImmediately ? 'active' : 'invited',
        lastLoginAt: null,
        createdAt: new Date().toISOString(),
      };

      updateWorkspace(
        (prev) => ({
          ...prev,
          employees: [...prev.employees, newEmp],
          invitations: [
            {
              id: `${prev.org.id}-inv-${Date.now()}`,
              orgId: prev.org.id,
              employeeRecordId: empRecordId,
              email,
              roleId: form.roleId,
              tokenHash,
              expiresAt: new Date(Date.now() + 7 * 86400000).toISOString(),
              status: form.activateImmediately ? 'accepted' : 'pending',
              invitedBy: currentEmployee?.email || prev.org.ownerEmail,
              createdAt: new Date().toISOString(),
            },
            ...prev.invitations,
          ],
        }),
        { action: 'EMPLOYEE_ADDED', resource: `${newEmp.fullName} (${email})`, newValue: `Status: ${newEmp.status}` },
      );
      setModalOpen(false);
      setNotice(`Registered ${newEmp.fullName}. Expiring invitation hash stored (SMTP email delivery not configured).`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register employee.');
    }
  };

  const changeEmployeeStatus = (emp: Employee, nextStatus: Employee['status']) => {
    setError(null);
    const check = canModifyOwnerStatus({
      employees: workspace.employees,
      targetEmployeeId: emp.id,
      nextStatus,
      ownerRoleId,
    });
    if (!check.allowed) {
      setError(check.reason || 'Action blocked.');
      return;
    }
    updateWorkspace(
      (prev) => ({
        ...prev,
        employees: prev.employees.map((e) => (e.id === emp.id ? { ...e, status: nextStatus } : e)),
      }),
      { action: 'EMPLOYEE_STATUS_CHANGED', resource: emp.email, previousValue: emp.status, newValue: nextStatus },
    );
  };

  const changeEmployeeRole = (emp: Employee, nextRoleId: string) => {
    setError(null);
    const check = canModifyOwnerStatus({
      employees: workspace.employees,
      targetEmployeeId: emp.id,
      nextRoleId,
      ownerRoleId,
    });
    if (!check.allowed) {
      setError(check.reason || 'Action blocked.');
      return;
    }
    const roleName = workspace.roles.find((r) => r.id === nextRoleId)?.name || nextRoleId;
    updateWorkspace(
      (prev) => ({
        ...prev,
        employees: prev.employees.map((e) => (e.id === emp.id ? { ...e, roleId: nextRoleId } : e)),
      }),
      { action: 'ROLE_ASSIGNED', resource: emp.email, newValue: roleName },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Employee Management"
        subtitle="Every employee requires an individual account registered by an exact official work email and unique username."
        actions={
          <>
            {canExport && (
              <button
                type="button"
                onClick={() =>
                  exportRecordsToCsv(
                    'cybershield_employees',
                    workspace.employees.map((e) => ({
                      EmployeeID: e.employeeId,
                      FullName: e.fullName,
                      WorkEmail: e.email,
                      Username: e.username,
                      Department: e.department,
                      Designation: e.designation,
                      Status: e.status,
                      Role: workspace.roles.find((r) => r.id === e.roleId)?.name || e.roleId,
                    })),
                  )
                }
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#2B3F5E] text-xs font-semibold text-slate-200 hover:bg-[#152238]"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            )}
            {canCreate && (
              <button
                type="button"
                onClick={() => {
                  setForm((p) => ({
                    ...p,
                    employeeId: `EMP-${String(workspace.employees.length + 1).padStart(3, '0')}`,
                    fullName: '',
                    email: '',
                    username: '',
                    password: '',
                  }));
                  setError(null);
                  setModalOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Add Employee
              </button>
            )}
          </>
        }
      />

      {error && (
        <div className="p-3 rounded border border-red-800 bg-red-950/40 text-xs text-red-200 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {notice && (
        <div className="p-3 rounded border border-cyan-800 bg-cyan-950/40 text-xs text-cyan-200 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <div className="flex flex-wrap gap-3">
        <input
          aria-label="Search employees"
          placeholder="Search name, email, username, or ID…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-[220px] px-3 py-2 rounded-md bg-[#0B1426] border border-[#2B3F5E] text-xs text-white"
        />
        <select
          aria-label="Filter by account status"
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2 rounded-md bg-[#0B1426] border border-[#2B3F5E] text-xs text-slate-200"
        >
          <option value="All">All Statuses</option>
          <option value="active">Active</option>
          <option value="invited">Invited</option>
          <option value="suspended">Suspended</option>
          <option value="deactivated">Deactivated</option>
        </select>
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
            <tr>
              <th className="py-3 px-4 font-semibold">ID</th>
              <th className="py-3 px-4 font-semibold">Employee</th>
              <th className="py-3 px-4 font-semibold">Username</th>
              <th className="py-3 px-4 font-semibold">Department</th>
              <th className="py-3 px-4 font-semibold">Assigned Role</th>
              <th className="py-3 px-4 font-semibold">Status</th>
              <th className="py-3 px-4 font-semibold text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2E48]">
            {filtered.map((emp) => (
              <tr key={emp.id} className="hover:bg-[#152238]/60">
                <td className="py-3 px-4 font-mono text-cyan-400">{emp.employeeId}</td>
                <td className="py-3 px-4">
                  <div className="text-white font-medium">{emp.fullName}</div>
                  <div className="text-slate-400 text-[11px]">{emp.email}</div>
                </td>
                <td className="py-3 px-4 font-mono text-slate-300">{emp.username}</td>
                <td className="py-3 px-4 text-slate-300">{emp.department} · {emp.designation}</td>
                <td className="py-3 px-4">
                  {canEdit ? (
                    <select
                      aria-label={`Role for ${emp.fullName}`}
                      value={emp.roleId}
                      onChange={(e) => changeEmployeeRole(emp, e.target.value)}
                      className="px-2 py-1 rounded bg-[#060D1A] border border-[#2B3F5E] text-xs text-slate-200"
                    >
                      {workspace.roles.filter((r) => r.isActive).map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  ) : (
                    workspace.roles.find((r) => r.id === emp.roleId)?.name
                  )}
                </td>
                <td className="py-3 px-4"><StatusText value={emp.status} /></td>
                <td className="py-3 px-4 text-right space-x-2 whitespace-nowrap">
                  {canEdit && emp.status === 'active' && (
                    <button type="button" onClick={() => changeEmployeeStatus(emp, 'suspended')} className="text-amber-400 hover:underline">Suspend</button>
                  )}
                  {canEdit && (emp.status === 'suspended' || emp.status === 'invited') && (
                    <button type="button" onClick={() => changeEmployeeStatus(emp, 'active')} className="text-emerald-400 hover:underline">Activate</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <Modal open={modalOpen} title="Add / Invite Employee" onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleAdd} className="space-y-4 text-xs">
          {error && <div className="p-3 rounded border border-red-800 bg-red-950/40 text-red-200">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div><label className="block text-slate-300 mb-1">Employee ID *</label><input required value={form.employeeId} onChange={(e) => setForm({ ...form, employeeId: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white font-mono" /></div>
            <div><label className="block text-slate-300 mb-1">Full Name *</label><input required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
            <div><label className="block text-slate-300 mb-1">Official Work Email *</label><input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
            <div><label className="block text-slate-300 mb-1">Assigned Username *</label><input required value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} placeholder="first.last" className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white font-mono" /></div>
            <div><label className="block text-slate-300 mb-1">Department</label><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
            <div><label className="block text-slate-300 mb-1">Designation</label><input value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
            <div>
              <label className="block text-slate-300 mb-1">Assigned Role</label>
              <select value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {workspace.roles.filter((r) => r.isActive).map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
              </select>
            </div>
            <div><label className="block text-slate-300 mb-1">Initial Password (optional, min 8 chars)</label><input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          </div>
          <label className="flex items-center gap-2 text-slate-300">
            <input type="checkbox" checked={form.activateImmediately} onChange={(e) => setForm({ ...form, activateImmediately: e.target.checked })} />
            Mark account active immediately (otherwise defaults to pending invitation verification).
          </label>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2E48]">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-[#2B3F5E] text-slate-300">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 font-semibold text-white">Save Employee</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function ExcelImportPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [importType, setImportType] = useState<'employees' | 'inventory'>('employees');
  const [fileName, setFileName] = useState('');
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [parseError, setParseError] = useState<string | null>(null);
  const [summary, setSummary] = useState<ImportJobRecord | null>(null);

  if (!hasPermission('employees', 'view') && !hasPermission('assets', 'import')) {
    return <AccessDenied reason={explainPermission('employees', 'import').reason} />;
  }
  if (!workspace) return null;

  const targetFields = importType === 'employees' ? EMPLOYEE_IMPORT_FIELDS : INVENTORY_IMPORT_FIELDS;

  const handleFile = async (file: File) => {
    setParseError(null);
    setSummary(null);
    try {
      const parsed = await parseSpreadsheetFile(file);
      setFileName(file.name);
      setHeaders(parsed.headers);
      setRawRows(parsed.rows);
      const autoMap: Record<string, string> = {};
      for (const target of targetFields) {
        const match = parsed.headers.find((h) => h.trim().toLowerCase() === target.toLowerCase());
        if (match) autoMap[target] = match;
      }
      setMapping(autoMap);
    } catch (err) {
      setParseError(err instanceof Error ? err.message : 'Unable to parse spreadsheet file.');
    }
  };

  const validation = useMemo(() => {
    if (rawRows.length === 0) return null;
    if (importType === 'employees') {
      return validateEmployeeImportRows(
        rawRows,
        mapping,
        new Set(workspace.employees.map((e) => e.email.toLowerCase())),
        new Set(workspace.employees.map((e) => e.employeeId.toLowerCase())),
        new Set(workspace.employees.map((e) => e.username.toLowerCase())),
        new Set(workspace.roles.map((r) => r.name.toLowerCase())),
      );
    }
    return validateInventoryImportRows(
      rawRows,
      mapping,
      new Set(workspace.assets.map((a) => a.assetId.toLowerCase())),
      new Set(workspace.employees.map((e) => e.employeeId.toLowerCase())),
    );
  }, [rawRows, mapping, importType, workspace]);

  const confirmImport = () => {
    if (!validation || validation.validRows.length === 0) return;
    const now = new Date().toISOString();

    const job: ImportJobRecord = {
      id: `${workspace.org.id}-imp-${Date.now()}`,
      orgId: workspace.org.id,
      type: importType,
      fileName,
      importedBy: currentEmployee?.fullName || 'Admin',
      importedAt: now,
      totalRows: validation.totalRows,
      importedRows: validation.validRows.length,
      skippedRows: 0,
      duplicateRows: validation.duplicateRows,
      failedRows: validation.invalidRows.length,
      errors: validation.errors,
    };

    if (importType === 'employees') {
      const empRows = (validation as ValidatedImportResult<ParsedEmployeeRow>).validRows;
      const newEmployees: Employee[] = empRows.map((item, idx) => {
        const role =
          workspace.roles.find((r) => r.name.toLowerCase() === item.data.roleName.toLowerCase()) ||
          workspace.roles.find((r) => r.name === 'Employee') ||
          workspace.roles[0];
        return {
          id: `${workspace.org.id}-imp-emp-${Date.now()}-${idx}`,
          orgId: workspace.org.id,
          employeeId: item.data.employeeId,
          fullName: item.data.fullName,
          email: item.data.email,
          username: item.data.username,
          department: item.data.department,
          designation: item.data.designation,
          managerId: item.data.managerId,
          roleId: role.id,
          contactNumber: item.data.contactNumber,
          joiningDate: item.data.joiningDate,
          status: 'invited',
          lastLoginAt: null,
          createdAt: now,
        };
      });
      updateWorkspace(
        (prev) => ({
          ...prev,
          employees: [...prev.employees, ...newEmployees],
          importJobs: [job, ...prev.importJobs],
        }),
        { action: 'EXCEL_IMPORT_EMPLOYEES', resource: fileName, newValue: `${newEmployees.length} imported, ${job.failedRows} failed` },
      );
    } else {
      const assetRows = (validation as ValidatedImportResult<ParsedAssetRow>).validRows;
      const newAssets: Asset[] = assetRows.map((item, idx) => ({
        id: `${workspace.org.id}-imp-ast-${Date.now()}-${idx}`,
        orgId: workspace.org.id,
        ...item.data,
        history: [{ date: now.slice(0, 10), note: `Imported from ${fileName}.`, actor: currentEmployee?.fullName || 'Admin' }],
      }));
      updateWorkspace(
        (prev) => ({
          ...prev,
          assets: [...newAssets, ...prev.assets],
          importJobs: [job, ...prev.importJobs],
        }),
        { action: 'EXCEL_IMPORT_INVENTORY', resource: fileName, newValue: `${newAssets.length} imported, ${job.failedRows} failed` },
      );
    }

    setSummary(job);
    setRawRows([]);
    setHeaders([]);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Excel Employee & Inventory Import"
        subtitle="Supports .xlsx and .csv with column mapping, row-level validation, duplicate detection, error exports, and safe invitation defaults."
      />

      <div className="flex flex-wrap items-center gap-3">
        <div className="inline-flex rounded-md border border-[#1E2E48] bg-[#0B1426] p-1 text-xs">
          <button
            type="button"
            onClick={() => { setImportType('employees'); setRawRows([]); setSummary(null); }}
            className={`px-4 py-1.5 rounded font-semibold ${importType === 'employees' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
          >
            Employee Import
          </button>
          <button
            type="button"
            onClick={() => { setImportType('inventory'); setRawRows([]); setSummary(null); }}
            className={`px-4 py-1.5 rounded font-semibold ${importType === 'inventory' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}
          >
            Inventory Import
          </button>
        </div>

        <button
          type="button"
          onClick={importType === 'employees' ? downloadEmployeeTemplate : downloadInventoryTemplate}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md border border-[#2B3F5E] text-xs font-semibold text-slate-200 hover:bg-[#152238]"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
          Download {importType === 'employees' ? 'Employee' : 'Inventory'} Template (.xlsx)
        </button>
      </div>

      {parseError && (
        <div className="p-3 rounded border border-red-800 bg-red-950/40 text-xs text-red-200">{parseError}</div>
      )}

      <label className="block border border-dashed border-[#2B3F5E] hover:border-blue-500 rounded-lg p-8 text-center cursor-pointer bg-[#0B1426]">
        <Upload className="w-6 h-6 text-cyan-400 mx-auto mb-2" />
        <div className="text-sm font-semibold text-white">
          Upload {importType === 'employees' ? 'Employee' : 'IT Inventory'} Spreadsheet (.xlsx or .csv)
        </div>
        <div className="text-xs text-slate-400 mt-1">
          Files are parsed and validated row-by-row with zero silent discards before confirmation.
        </div>
        <input
          type="file"
          accept=".xlsx,.csv"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) void handleFile(f);
            e.target.value = '';
          }}
        />
      </label>

      {headers.length > 0 && (
        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-5 text-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-white">Column Mapping · {fileName}</h2>
            <span className="text-slate-400">{rawRows.length} rows detected</span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {targetFields.map((field) => (
              <div key={field}>
                <label className="block text-slate-400 mb-1">{field}</label>
                <select
                  value={mapping[field] || ''}
                  onChange={(e) => setMapping((p) => ({ ...p, [field]: e.target.value }))}
                  className="w-full px-2.5 py-1.5 rounded bg-[#060D1A] border border-[#2B3F5E] text-white"
                >
                  <option value="">-- Unmapped --</option>
                  {headers.map((h) => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
            ))}
          </div>
        </div>
      )}

      {validation && (
        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-5 text-xs">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
            <div className="p-3 rounded bg-[#060D1A] border border-[#1E2E48]"><div className="text-slate-400">Total Rows</div><div className="text-lg font-bold text-white">{validation.totalRows}</div></div>
            <div className="p-3 rounded bg-[#060D1A] border border-[#1E2E48]"><div className="text-emerald-400">Valid Rows</div><div className="text-lg font-bold text-emerald-300">{validation.validRows.length}</div></div>
            <div className="p-3 rounded bg-[#060D1A] border border-[#1E2E48]"><div className="text-amber-400">Duplicates</div><div className="text-lg font-bold text-amber-300">{validation.duplicateRows}</div></div>
            <div className="p-3 rounded bg-[#060D1A] border border-[#1E2E48]"><div className="text-red-400">Invalid Rows</div><div className="text-lg font-bold text-red-300">{validation.invalidRows.length}</div></div>
          </div>

          {validation.invalidRows.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-red-300">Invalid Rows & Reasons</h3>
                <button
                  type="button"
                  onClick={() => downloadImportErrorReport(fileName, validation.errors)}
                  className="text-cyan-400 hover:underline font-medium"
                >
                  Download Error Report (.xlsx)
                </button>
              </div>
              <div className="max-h-48 overflow-y-auto rounded border border-red-900/60 bg-red-950/20 divide-y divide-red-900/40">
                {validation.errors.map((err, i) => (
                  <div key={i} className="px-3 py-2 text-red-200">
                    <span className="font-mono font-semibold">Row {err.row}</span> · {err.field}: {err.message}
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3 pt-3 border-t border-[#1E2E48]">
            <button type="button" onClick={() => { setRawRows([]); setHeaders([]); }} className="px-4 py-2 rounded border border-[#2B3F5E] text-slate-300">
              Cancel
            </button>
            <button
              type="button"
              disabled={validation.validRows.length === 0}
              onClick={confirmImport}
              className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 disabled:opacity-50 font-semibold text-white"
            >
              Confirm Import ({validation.validRows.length} valid rows)
            </button>
          </div>
        </div>
      )}

      {summary && (
        <div className="p-5 rounded-lg border border-emerald-800 bg-emerald-950/30 text-xs text-emerald-200 space-y-2">
          <div className="font-semibold text-sm text-white">Import Summary · {summary.fileName}</div>
          <p className="font-mono">
            Total: {summary.totalRows} · Imported: {summary.importedRows} · Duplicates: {summary.duplicateRows} · Failed: {summary.failedRows}
          </p>
          {summary.type === 'employees' && (
            <p className="text-emerald-300">Imported employees are held in "invited" status until identity verification completes.</p>
          )}
        </div>
      )}

      {/* Import History */}
      <div className="space-y-2">
        <h2 className="text-sm font-semibold text-white">Import History</h2>
        <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">Date</th>
                <th className="py-3 px-4 font-semibold">Type</th>
                <th className="py-3 px-4 font-semibold">File</th>
                <th className="py-3 px-4 font-semibold">By</th>
                <th className="py-3 px-4 font-semibold">Result (Imported / Failed / Dup)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E48]">
              {workspace.importJobs.map((job) => (
                <tr key={job.id}>
                  <td className="py-3 px-4 font-mono text-slate-400">{new Date(job.importedAt).toLocaleString()}</td>
                  <td className="py-3 px-4 capitalize text-slate-300">{job.type}</td>
                  <td className="py-3 px-4 text-white">{job.fileName}</td>
                  <td className="py-3 px-4 text-slate-300">{job.importedBy}</td>
                  <td className="py-3 px-4 font-mono text-slate-300">
                    {job.importedRows} / {job.failedRows} / {job.duplicateRows}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
