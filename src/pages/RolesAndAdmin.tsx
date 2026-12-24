import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import { resolvePermission } from '../lib/permissionEngine';
import {
  ALL_ACTIONS,
  ALL_MODULES,
  PLAN_CATALOG,
  type IntegrationConfig,
  type PermissionAction,
  type PermissionModule,
  type RoleRecord,
  type UserPermissionOverride,
} from '../types';
import { AccessDenied, Modal, PageHeader, StatusText } from '../components/WorkspaceUi';

export function RolesPermissionsPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [selectedRoleId, setSelectedRoleId] = useState(workspace?.roles[0]?.id || '');
  const [selectedEmpId, setSelectedEmpId] = useState(workspace?.employees[0]?.id || '');
  const [newRoleOpen, setNewRoleOpen] = useState(false);
  const [roleName, setRoleName] = useState('');
  const [roleDesc, setRoleDesc] = useState('');
  const [overrideForm, setOverrideForm] = useState({
    module: 'reports' as PermissionModule,
    action: 'approve' as PermissionAction,
    effect: 'grant' as 'grant' | 'deny',
    reason: '',
    expiresAt: '',
  });
  const [inspectMod, setInspectMod] = useState<PermissionModule>('assets');
  const [inspectAct, setInspectAct] = useState<PermissionAction>('delete');

  if (!hasPermission('roles', 'view')) {
    return <AccessDenied reason={explainPermission('roles', 'view').reason} />;
  }
  if (!workspace) return null;

  const canManage = hasPermission('roles', 'edit') || hasPermission('roles', 'manage');
  const activeRole = workspace.roles.find((r) => r.id === selectedRoleId) ?? workspace.roles[0];
  const inspectedEmp = workspace.employees.find((e) => e.id === selectedEmpId) ?? workspace.employees[0];
  const inspectedRole = workspace.roles.find((r) => r.id === inspectedEmp?.roleId);

  const inspection = inspectedEmp
    ? resolvePermission({
        employee: inspectedEmp,
        role: inspectedRole,
        org: workspace.org,
        overrides: workspace.overrides,
        module: inspectMod,
        action: inspectAct,
      })
    : null;

  const toggleMatrixPermission = (role: RoleRecord, mod: PermissionModule, act: PermissionAction) => {
    if (!canManage) return;
    const current = role.permissions[mod] ?? [];
    const next = current.includes(act) ? current.filter((a) => a !== act) : [...current, act];
    updateWorkspace(
      (prev) => ({
        ...prev,
        roles: prev.roles.map((r) =>
          r.id === role.id ? { ...r, permissions: { ...r.permissions, [mod]: next } } : r,
        ),
      }),
      { action: 'ROLE_PERMISSION_CHANGED', resource: `${role.name} (${mod}:${act})`, newValue: next.includes(act) ? 'Allowed' : 'Removed' },
    );
  };

  const createCustomRole = (e: React.FormEvent) => {
    e.preventDefault();
    const newRole: RoleRecord = {
      id: `${workspace.org.id}-role-${Date.now()}`,
      orgId: workspace.org.id,
      name: roleName.trim(),
      description: roleDesc.trim(),
      isSystem: false,
      isActive: true,
      permissions: { dashboard: ['view'] },
      createdAt: new Date().toISOString(),
    };
    updateWorkspace(
      (prev) => ({ ...prev, roles: [...prev.roles, newRole] }),
      { action: 'CUSTOM_ROLE_CREATED', resource: newRole.name },
    );
    setSelectedRoleId(newRole.id);
    setNewRoleOpen(false);
    setRoleName('');
    setRoleDesc('');
  };

  const addOverride = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inspectedEmp) return;
    const ov: UserPermissionOverride = {
      id: `${workspace.org.id}-ov-${Date.now()}`,
      orgId: workspace.org.id,
      employeeId: inspectedEmp.id,
      module: overrideForm.module,
      action: overrideForm.action,
      effect: overrideForm.effect,
      reason: overrideForm.reason.trim() || 'Administrator override',
      expiresAt: overrideForm.expiresAt ? new Date(overrideForm.expiresAt).toISOString() : null,
      createdBy: currentEmployee?.email || workspace.org.ownerEmail,
      createdAt: new Date().toISOString(),
    };
    updateWorkspace(
      (prev) => ({ ...prev, overrides: [ov, ...prev.overrides] }),
      {
        action: 'PERMISSION_OVERRIDE_CREATED',
        resource: `${inspectedEmp.fullName} (${ov.module}:${ov.action})`,
        newValue: `${ov.effect.toUpperCase()} (${ov.reason})`,
      },
    );
    setOverrideForm((p) => ({ ...p, reason: '', expiresAt: '' }));
  };

  return (
    <div className="space-y-8">
      <PageHeader
        title="Roles & Individual Permissions"
        subtitle="Precedence: Platform restriction → Active account → Org restriction → Explicit individual deny → Explicit grant → Role permission → Deny-by-default."
        actions={
          canManage && (
            <button
              type="button"
              onClick={() => setNewRoleOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Create Custom Role
            </button>
          )
        }
      />

      {/* Role Matrix */}
      <div className="space-y-4">
        <div className="flex flex-wrap gap-2">
          {workspace.roles.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setSelectedRoleId(r.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
                activeRole?.id === r.id
                  ? 'bg-blue-600 border-blue-500 text-white'
                  : 'bg-[#0B1426] border-[#1E2E48] text-slate-300 hover:text-white'
              }`}
            >
              {r.name}
            </button>
          ))}
        </div>

        {activeRole && (
          <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
                <tr>
                  <th className="py-3 px-4 font-semibold sticky left-0 bg-[#0F1A2E]">Module</th>
                  {ALL_ACTIONS.map((act) => (
                    <th key={act.id} className="py-3 px-2 font-semibold text-center">{act.label}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2E48]">
                {ALL_MODULES.map((mod) => (
                  <tr key={mod.id} className="hover:bg-[#152238]/50">
                    <td className="py-2.5 px-4 font-medium text-white sticky left-0 bg-[#0B1426]">{mod.label}</td>
                    {ALL_ACTIONS.map((act) => {
                      const checked = (activeRole.permissions[mod.id] ?? []).includes(act.id);
                      return (
                        <td key={act.id} className="py-2.5 px-2 text-center">
                          <input
                            type="checkbox"
                            disabled={!canManage}
                            aria-label={`${activeRole.name} ${mod.label} ${act.label}`}
                            checked={checked}
                            onChange={() => toggleMatrixPermission(activeRole, mod.id, act.id)}
                            className="rounded border-[#2B3F5E]"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Individual Overrides & Resolver Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-4 text-xs">
          <h2 className="text-sm font-semibold text-white">Individual Employee Permission Overrides</h2>
          <select
            aria-label="Select employee for overrides"
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white"
          >
            {workspace.employees.map((e) => (
              <option key={e.id} value={e.id}>
                {e.fullName} ({workspace.roles.find((r) => r.id === e.roleId)?.name}) · {e.email}
              </option>
            ))}
          </select>

          {canManage && (
            <form onSubmit={addOverride} className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#1E2E48]">
              <select value={overrideForm.module} onChange={(e) => setOverrideForm({ ...overrideForm, module: e.target.value as PermissionModule })} className="px-2.5 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {ALL_MODULES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
              </select>
              <select value={overrideForm.action} onChange={(e) => setOverrideForm({ ...overrideForm, action: e.target.value as PermissionAction })} className="px-2.5 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {ALL_ACTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
              </select>
              <select value={overrideForm.effect} onChange={(e) => setOverrideForm({ ...overrideForm, effect: e.target.value as 'grant' | 'deny' })} className="px-2.5 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option value="grant">Explicit Grant</option>
                <option value="deny">Explicit Deny</option>
              </select>
              <input type="date" aria-label="Expiry date" value={overrideForm.expiresAt} onChange={(e) => setOverrideForm({ ...overrideForm, expiresAt: e.target.value })} className="px-2.5 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
              <input required placeholder="Reason for override (audited)" value={overrideForm.reason} onChange={(e) => setOverrideForm({ ...overrideForm, reason: e.target.value })} className="sm:col-span-2 px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
              <button type="submit" className="sm:col-span-2 py-2 rounded bg-blue-600 hover:bg-blue-500 font-semibold text-white">Apply Individual Override</button>
            </form>
          )}

          <div className="space-y-2 pt-2">
            {workspace.overrides.filter((o) => o.employeeId === selectedEmpId).map((o) => (
              <div key={o.id} className="p-3 rounded bg-[#060D1A] border border-[#1E2E48] flex items-start justify-between gap-3">
                <div>
                  <span className={o.effect === 'grant' ? 'text-emerald-400 font-semibold' : 'text-red-400 font-semibold'}>
                    {o.effect.toUpperCase()}
                  </span>{' '}
                  <span className="font-mono text-white">{o.module}:{o.action}</span>
                  <div className="text-slate-400 mt-0.5">{o.reason}</div>
                  {o.expiresAt && <div className="text-[11px] font-mono text-slate-500">Expires {o.expiresAt.slice(0, 10)}</div>}
                </div>
                {canManage && (
                  <button
                    type="button"
                    onClick={() =>
                      updateWorkspace(
                        (prev) => ({ ...prev, overrides: prev.overrides.filter((item) => item.id !== o.id) }),
                        { action: 'PERMISSION_OVERRIDE_REMOVED', resource: `${o.module}:${o.action}` },
                      )
                    }
                    className="text-slate-400 hover:text-red-400"
                  >
                    Remove
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-4 text-xs">
          <h2 className="text-sm font-semibold text-white">Live Permission Resolution Check</h2>
          <div className="grid grid-cols-2 gap-3">
            <select value={inspectMod} onChange={(e) => setInspectMod(e.target.value as PermissionModule)} className="px-2.5 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
              {ALL_MODULES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
            </select>
            <select value={inspectAct} onChange={(e) => setInspectAct(e.target.value as PermissionAction)} className="px-2.5 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
              {ALL_ACTIONS.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
            </select>
          </div>
          {inspection && (
            <div className={`p-4 rounded-md border ${inspection.allowed ? 'border-emerald-800 bg-emerald-950/30' : 'border-red-800 bg-red-950/30'}`}>
              <div className={`text-sm font-bold ${inspection.allowed ? 'text-emerald-300' : 'text-red-300'}`}>
                {inspection.allowed ? 'ALLOWED' : 'DENIED'}
              </div>
              <div className="mt-1 font-mono text-[11px] text-slate-300">Source: {inspection.source}</div>
              <p className="mt-2 text-slate-200">{inspection.reason}</p>
            </div>
          )}
        </div>
      </div>

      <Modal open={newRoleOpen} title="Create Custom Role" onClose={() => setNewRoleOpen(false)}>
        <form onSubmit={createCustomRole} className="space-y-4 text-xs">
          <div><label className="block text-slate-300 mb-1">Role Name *</label><input required value={roleName} onChange={(e) => setRoleName(e.target.value)} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div><label className="block text-slate-300 mb-1">Description</label><textarea rows={2} value={roleDesc} onChange={(e) => setRoleDesc(e.target.value)} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setNewRoleOpen(false)} className="px-4 py-2 rounded border border-[#2B3F5E] text-slate-300">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded bg-blue-600 font-semibold text-white">Create Role</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

export function CompanyProfilePage() {
  const { workspace, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [saved, setSaved] = useState(false);
  const [form, setForm] = useState(() => workspace?.org);

  if (!hasPermission('settings', 'view')) {
    return <AccessDenied reason={explainPermission('settings', 'view').reason} />;
  }
  if (!workspace || !form) return null;

  const canEdit = hasPermission('settings', 'edit');

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateWorkspace(
      (prev) => ({ ...prev, org: { ...prev.org, ...form } }),
      { action: 'COMPANY_PROFILE_UPDATED', resource: form.displayName },
    );
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader title="Company Profile" subtitle={`Tenant Workspace ID: ${workspace.org.id}`} />
      <form onSubmit={handleSave} className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-4 text-xs">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div><label className="block text-slate-300 mb-1">Legal Company Name</label><input disabled={!canEdit} value={form.legalName} onChange={(e) => setForm({ ...form, legalName: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div><label className="block text-slate-300 mb-1">Display Name</label><input disabled={!canEdit} value={form.displayName} onChange={(e) => setForm({ ...form, displayName: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div><label className="block text-slate-300 mb-1">Official Contact Email</label><input disabled={!canEdit} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div><label className="block text-slate-300 mb-1">Website</label><input disabled={!canEdit} value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div><label className="block text-slate-300 mb-1">Industry</label><input disabled={!canEdit} value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div><label className="block text-slate-300 mb-1">Company Size</label><input disabled={!canEdit} value={form.companySize} onChange={(e) => setForm({ ...form, companySize: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div className="md:col-span-2"><label className="block text-slate-300 mb-1">Address</label><input disabled={!canEdit} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div className="md:col-span-2"><label className="block text-slate-300 mb-1">Description</label><textarea rows={3} disabled={!canEdit} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
        </div>
        {canEdit && (
          <div className="flex items-center justify-between pt-3 border-t border-[#1E2E48]">
            <span className="text-emerald-400">{saved ? 'Profile updated.' : ''}</span>
            <button type="submit" className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 font-semibold text-white">Save Changes</button>
          </div>
        )}
      </form>
    </div>
  );
}

export function IntegrationsPage() {
  const { hasPermission, explainPermission } = useWorkspace();
  const [items, setItems] = useState<IntegrationConfig[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/integrations/status')
      .then((r) => r.json())
      .then((d: { integrations?: IntegrationConfig[] }) => setItems(d.integrations || []))
      .catch(() => setItems([]))
      .finally(() => setLoading(false));
  }, []);

  if (!hasPermission('integrations', 'view')) {
    return <AccessDenied reason={explainPermission('integrations', 'view').reason} />;
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Integrations"
        subtitle="Live server-side configuration state. External credentials are managed solely in environment secrets and never exposed to browsers."
      />
      {loading ? (
        <p className="text-xs text-slate-400">Checking integration state…</p>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div key={item.id} className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-white">{item.name}</h2>
                <span className={item.configured ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                  {item.statusLabel}
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed">{item.description}</p>
              <div className="pt-2 border-t border-[#1E2E48] font-mono text-[11px] text-slate-500">
                Env vars: {item.envKeys.join(', ')}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function BillingPage() {
  const { workspace, hasPermission, explainPermission } = useWorkspace();
  if (!hasPermission('settings', 'view')) {
    return <AccessDenied reason={explainPermission('settings', 'view').reason} />;
  }
  if (!workspace) return null;

  const currentPlan = PLAN_CATALOG[workspace.org.plan];
  const usage = [
    ['Employees', workspace.employees.length, currentPlan.maxEmployees],
    ['IT Assets', workspace.assets.length, currentPlan.maxAssets],
    ['AI Assessments (Monthly)', workspace.org.aiAssessmentsUsedThisMonth, currentPlan.maxAiAssessmentsPerMonth],
    ['Reports (Monthly)', workspace.org.reportsGeneratedThisMonth, currentPlan.maxReportsPerMonth],
    ['Storage (MB)', workspace.org.storageUsedMb, currentPlan.maxStorageMb],
  ] as const;

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Subscription & Billing"
        subtitle={`Current plan: ${currentPlan.name} · Renewal date: ${workspace.org.renewalDate}`}
      />
      <div className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-4">
        <h2 className="text-sm font-semibold text-white">Quota Utilisation</h2>
        {usage.map(([label, used, cap]) => {
          const pct = Math.min(100, Math.round((Number(used) / cap) * 100));
          return (
            <div key={label} className="space-y-1 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-300">{label}</span>
                <span className="font-mono text-white tabular-nums">{used} / {cap}</span>
              </div>
              <div className="h-2 rounded bg-[#060D1A] overflow-hidden">
                <div className={`h-full ${pct >= 90 ? 'bg-red-500' : 'bg-blue-500'}`} style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-xs text-slate-400 p-4 rounded border border-[#1E2E48] bg-[#0B1426]">
        Payment gateways (Stripe / Razorpay) are not configured with live credentials in this environment, so plan changes require a Platform Administrator or configured gateway keys. No simulated billing charges are generated.
      </p>
    </div>
  );
}

export function AuditLogsPage() {
  const { workspace, hasPermission, explainPermission } = useWorkspace();
  const [search, setSearch] = useState('');

  if (!hasPermission('auditLogs', 'view')) {
    return <AccessDenied reason={explainPermission('auditLogs', 'view').reason} />;
  }
  if (!workspace) return null;

  const filtered = workspace.auditLogs.filter((l) => {
    const q = search.toLowerCase();
    return (
      !q ||
      l.action.toLowerCase().includes(q) ||
      l.resource.toLowerCase().includes(q) ||
      l.actorEmail.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      <PageHeader
        title="Immutable Audit Logs"
        subtitle="Append-only trail of authentication, role, permission, import, assessment, risk, incident, and settings changes."
      />
      <input
        aria-label="Search audit logs"
        placeholder="Filter by action, resource, or actor email…"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full max-w-md px-3 py-2 rounded-md bg-[#0B1426] border border-[#2B3F5E] text-xs text-white"
      />
      <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
            <tr>
              <th className="py-3 px-4 font-semibold">Timestamp</th>
              <th className="py-3 px-4 font-semibold">Actor</th>
              <th className="py-3 px-4 font-semibold">Action</th>
              <th className="py-3 px-4 font-semibold">Resource</th>
              <th className="py-3 px-4 font-semibold">Change</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2E48]">
            {filtered.map((l) => (
              <tr key={l.id} className="hover:bg-[#152238]/60">
                <td className="py-3 px-4 font-mono text-slate-400 whitespace-nowrap">{new Date(l.timestamp).toLocaleString()}</td>
                <td className="py-3 px-4"><div className="text-white">{l.actorName}</div><div className="text-slate-500 text-[11px]">{l.actorEmail}</div></td>
                <td className="py-3 px-4 font-mono text-cyan-400">{l.action}</td>
                <td className="py-3 px-4 text-slate-200">{l.resource}</td>
                <td className="py-3 px-4 text-slate-400">
                  {l.previousValue ? `${l.previousValue} → ` : ''}{l.newValue || '—'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function SettingsPage() {
  const { workspace, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  if (!hasPermission('settings', 'view')) {
    return <AccessDenied reason={explainPermission('settings', 'view').reason} />;
  }
  if (!workspace) return null;

  const canManage = hasPermission('settings', 'edit');
  const toggleModuleRestriction = (mod: PermissionModule) => {
    if (!canManage || mod === 'settings' || mod === 'dashboard') return;
    const isRestricted = workspace.org.restrictedModules.includes(mod);
    const next = isRestricted
      ? workspace.org.restrictedModules.filter((m) => m !== mod)
      : [...workspace.org.restrictedModules, mod];
    updateWorkspace(
      (prev) => ({ ...prev, org: { ...prev.org, restrictedModules: next } }),
      { action: 'ORG_MODULE_RESTRICTION_UPDATED', resource: mod, newValue: isRestricted ? 'Enabled' : 'Restricted' },
    );
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader
        title="Security & Workspace Settings"
        subtitle="Organisation-level module restrictions override role permissions and individual grants."
      />
      <div className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-3 text-xs">
        <h2 className="text-sm font-semibold text-white mb-2">Organisation Module Access Controls</h2>
        {ALL_MODULES.filter((m) => m.id !== 'settings' && m.id !== 'dashboard').map((m) => {
          const restricted = workspace.org.restrictedModules.includes(m.id);
          return (
            <div key={m.id} className="flex items-center justify-between py-2 border-b border-[#1E2E48] last:border-b-0">
              <span className="text-slate-200">{m.label}</span>
              <button
                type="button"
                disabled={!canManage}
                onClick={() => toggleModuleRestriction(m.id)}
                className={`px-3 py-1 rounded text-[11px] font-semibold border ${
                  restricted
                    ? 'border-red-800 bg-red-950/40 text-red-300'
                    : 'border-emerald-800 bg-emerald-950/30 text-emerald-300'
                }`}
              >
                {restricted ? 'Restricted' : 'Allowed'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
