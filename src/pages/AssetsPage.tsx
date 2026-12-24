import React, { useState } from 'react';
import { Plus, Download, Search } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import { checkPlanQuota } from '../lib/authPolicy';
import { exportRecordsToCsv } from '../lib/excelHelpers';
import { PLAN_CATALOG, type Asset, type AssetCategory, type Criticality } from '../types';
import { AccessDenied, EmptyState, Modal, PageHeader, SeverityText, StatusText } from '../components/WorkspaceUi';

const CATEGORIES: AssetCategory[] = [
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
];

export function AssetsPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [critFilter, setCritFilter] = useState('All');
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Asset | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [form, setForm] = useState({
    assetId: '',
    name: '',
    category: 'Server' as AssetCategory,
    description: '',
    ownerEmployeeId: 'EMP-001',
    department: 'IT Infrastructure',
    ipAddress: '',
    operatingSystem: '',
    techVersion: '',
    environment: 'Production' as Asset['environment'],
    location: 'Primary DC',
    criticality: 'High' as Criticality,
    status: 'Active' as Asset['status'],
  });

  if (!hasPermission('assets', 'view')) {
    return <AccessDenied reason={explainPermission('assets', 'view').reason} />;
  }
  if (!workspace) return null;

  const canCreate = hasPermission('assets', 'create');
  const canEdit = hasPermission('assets', 'edit');
  const canDelete = hasPermission('assets', 'delete');
  const canExport = hasPermission('assets', 'export');

  const filtered = workspace.assets.filter((a) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !q ||
      a.assetId.toLowerCase().includes(q) ||
      a.name.toLowerCase().includes(q) ||
      a.department.toLowerCase().includes(q) ||
      a.ipAddress.toLowerCase().includes(q);
    return (
      matchesSearch &&
      (catFilter === 'All' || a.category === catFilter) &&
      (critFilter === 'All' || a.criticality === critFilter)
    );
  });

  const openNew = () => {
    setError(null);
    setEditingId(null);
    setForm({
      assetId: `AST-${String(workspace.assets.length + 1).padStart(3, '0')}`,
      name: '',
      category: 'Server',
      description: '',
      ownerEmployeeId: workspace.employees[0]?.employeeId || 'EMP-001',
      department: 'IT Infrastructure',
      ipAddress: '',
      operatingSystem: '',
      techVersion: '',
      environment: 'Production',
      location: 'Primary DC',
      criticality: 'High',
      status: 'Active',
    });
    setModalOpen(true);
  };

  const openEdit = (asset: Asset) => {
    setError(null);
    setEditingId(asset.id);
    setForm({
      assetId: asset.assetId,
      name: asset.name,
      category: asset.category,
      description: asset.description,
      ownerEmployeeId: asset.ownerEmployeeId,
      department: asset.department,
      ipAddress: asset.ipAddress,
      operatingSystem: asset.operatingSystem,
      techVersion: asset.techVersion,
      environment: asset.environment,
      location: asset.location,
      criticality: asset.criticality,
      status: asset.status,
    });
    setModalOpen(true);
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!editingId) {
      const quota = checkPlanQuota(PLAN_CATALOG[workspace.org.plan], 'assets', workspace.assets.length, 1);
      if (!quota.allowed) {
        setError(quota.reason || 'Plan limit reached.');
        return;
      }
      if (workspace.assets.some((a) => a.assetId.toLowerCase() === form.assetId.toLowerCase())) {
        setError(`Duplicate Asset ID "${form.assetId}".`);
        return;
      }
      const newAsset: Asset = {
        id: `${workspace.org.id}-ast-${Date.now()}`,
        orgId: workspace.org.id,
        ...form,
        registrationDate: new Date().toISOString().slice(0, 10),
        history: [
          {
            date: new Date().toISOString().slice(0, 10),
            note: 'Asset registered in CyberShield.',
            actor: currentEmployee?.fullName || 'Admin',
          },
        ],
      };
      updateWorkspace(
        (prev) => ({ ...prev, assets: [newAsset, ...prev.assets] }),
        { action: 'ASSET_CREATED', resource: `${newAsset.assetId} (${newAsset.name})` },
      );
    } else {
      updateWorkspace(
        (prev) => ({
          ...prev,
          assets: prev.assets.map((a) =>
            a.id === editingId
              ? {
                  ...a,
                  ...form,
                  history: [
                    {
                      date: new Date().toISOString().slice(0, 10),
                      note: `Asset updated (status: ${form.status}, criticality: ${form.criticality}).`,
                      actor: currentEmployee?.fullName || 'Admin',
                    },
                    ...a.history,
                  ],
                }
              : a,
          ),
        }),
        { action: 'ASSET_UPDATED', resource: `${form.assetId} (${form.name})` },
      );
    }
    setModalOpen(false);
  };

  const archiveAsset = (asset: Asset) => {
    updateWorkspace(
      (prev) => ({
        ...prev,
        assets: prev.assets.map((a) => (a.id === asset.id ? { ...a, status: 'Archived' } : a)),
      }),
      { action: 'ASSET_ARCHIVED', resource: asset.assetId },
    );
    setSelected(null);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Asset & Inventory Management"
        subtitle="Track servers, databases, endpoints, firewalls, cloud resources, and linked security records."
        actions={
          <>
            {canExport && (
              <button
                type="button"
                onClick={() =>
                  exportRecordsToCsv(
                    'cybershield_assets',
                    workspace.assets.map((a) => ({
                      AssetID: a.assetId,
                      Name: a.name,
                      Category: a.category,
                      Owner: a.ownerEmployeeId,
                      Department: a.department,
                      IP: a.ipAddress,
                      Environment: a.environment,
                      Criticality: a.criticality,
                      Status: a.status,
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
                onClick={openNew}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Add Asset
              </button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-2.5" />
          <input
            aria-label="Search assets"
            placeholder="Search ID, name, IP, or department"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 rounded-md bg-[#0B1426] border border-[#2B3F5E] text-xs text-white"
          />
        </div>
        <select
          aria-label="Filter by category"
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value)}
          className="px-3 py-2 rounded-md bg-[#0B1426] border border-[#2B3F5E] text-xs text-slate-200"
        >
          <option value="All">All Categories</option>
          {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
        </select>
        <select
          aria-label="Filter by criticality"
          value={critFilter}
          onChange={(e) => setCritFilter(e.target.value)}
          className="px-3 py-2 rounded-md bg-[#0B1426] border border-[#2B3F5E] text-xs text-slate-200"
        >
          <option value="All">All Criticality</option>
          <option>Critical</option>
          <option>High</option>
          <option>Medium</option>
          <option>Low</option>
        </select>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          title="No assets match your view"
          description="Add your first IT asset manually or use Excel Import to upload an inventory sheet."
          action={canCreate ? <button type="button" onClick={openNew} className="px-4 py-2 rounded-md bg-blue-600 text-xs font-semibold text-white">Add First Asset</button> : undefined}
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2E48] text-slate-400 bg-[#0F1A2E]">
              <tr>
                <th className="py-3 px-4 font-semibold">Asset ID</th>
                <th className="py-3 px-4 font-semibold">Asset Name</th>
                <th className="py-3 px-4 font-semibold">Category</th>
                <th className="py-3 px-4 font-semibold">Owner / Dept</th>
                <th className="py-3 px-4 font-semibold">Env / IP</th>
                <th className="py-3 px-4 font-semibold">Criticality</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E48]">
              {filtered.map((asset) => (
                <tr key={asset.id} className="hover:bg-[#152238]/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-cyan-400">{asset.assetId}</td>
                  <td className="py-3 px-4 text-white font-medium">{asset.name}</td>
                  <td className="py-3 px-4 text-slate-300">{asset.category}</td>
                  <td className="py-3 px-4 text-slate-300">
                    {asset.ownerEmployeeId} · {asset.department}
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-400">
                    {asset.environment} / {asset.ipAddress || '—'}
                  </td>
                  <td className="py-3 px-4"><SeverityText value={asset.criticality} /></td>
                  <td className="py-3 px-4"><StatusText value={asset.status} /></td>
                  <td className="py-3 px-4 text-right space-x-3 whitespace-nowrap">
                    <button type="button" onClick={() => setSelected(asset)} className="text-cyan-400 hover:underline">Details</button>
                    {canEdit && <button type="button" onClick={() => openEdit(asset)} className="text-blue-400 hover:underline">Edit</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Asset Form Modal */}
      <Modal open={modalOpen} title={editingId ? 'Edit Asset' : 'Register New Asset'} onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSave} className="space-y-4">
          {error && <div className="p-3 rounded bg-red-950/50 border border-red-800 text-xs text-red-200">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-slate-300 mb-1">Asset ID *</label>
              <input required disabled={Boolean(editingId)} value={form.assetId} onChange={(e) => setForm({ ...form, assetId: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white font-mono" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Asset Name *</label>
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as AssetCategory })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Owner Employee ID</label>
              <select value={form.ownerEmployeeId} onChange={(e) => setForm({ ...form, ownerEmployeeId: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {workspace.employees.map((e) => <option key={e.id} value={e.employeeId}>{e.employeeId} · {e.fullName}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Department</label>
              <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">IP Address / Host</label>
              <input value={form.ipAddress} onChange={(e) => setForm({ ...form, ipAddress: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white font-mono" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Operating System</label>
              <input value={form.operatingSystem} onChange={(e) => setForm({ ...form, operatingSystem: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Technology / Version</label>
              <input value={form.techVersion} onChange={(e) => setForm({ ...form, techVersion: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Environment</label>
              <select value={form.environment} onChange={(e) => setForm({ ...form, environment: e.target.value as Asset['environment'] })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Production</option>
                <option>Staging</option>
                <option>Development</option>
                <option>Internal</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Criticality</label>
              <select value={form.criticality} onChange={(e) => setForm({ ...form, criticality: e.target.value as Criticality })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
                <option>Critical</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Location</label>
              <input value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Status</label>
              <select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as Asset['status'] })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Active</option>
                <option>Maintenance</option>
                <option>Retired</option>
                <option>Archived</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Description</label>
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2E48]">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-[#2B3F5E] text-xs text-slate-300">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white">Save Asset</button>
          </div>
        </form>
      </Modal>

      {/* Asset Linked Details Modal */}
      <Modal open={Boolean(selected)} title={selected ? `${selected.assetId} · ${selected.name}` : ''} onClose={() => setSelected(null)} wide>
        {selected && (
          <div className="space-y-5 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-4 border-b border-[#1E2E48]">
              <div><div className="text-slate-400">Category</div><div className="text-white mt-0.5">{selected.category}</div></div>
              <div><div className="text-slate-400">Criticality</div><div className="mt-0.5"><SeverityText value={selected.criticality} /></div></div>
              <div><div className="text-slate-400">Status</div><div className="mt-0.5"><StatusText value={selected.status} /></div></div>
              <div><div className="text-slate-400">OS / Tech</div><div className="text-white mt-0.5">{selected.operatingSystem} · {selected.techVersion}</div></div>
              <div><div className="text-slate-400">Location</div><div className="text-white mt-0.5">{selected.location}</div></div>
              <div><div className="text-slate-400">Owner</div><div className="text-white mt-0.5">{selected.ownerEmployeeId}</div></div>
            </div>

            <div>
              <h3 className="font-semibold text-white mb-2">Linked Vulnerabilities</h3>
              {workspace.vulnerabilities.filter((v) => v.assetId === selected.assetId).length === 0 ? (
                <p className="text-slate-500">No linked vulnerabilities.</p>
              ) : (
                <ul className="space-y-1.5">
                  {workspace.vulnerabilities.filter((v) => v.assetId === selected.assetId).map((v) => (
                    <li key={v.id} className="flex justify-between py-1.5 border-b border-[#1E2E48]/60">
                      <span className="text-slate-200">{v.vulnId} · {v.title}</span>
                      <SeverityText value={v.severity} />
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div>
              <h3 className="font-semibold text-white mb-2">Linked Risks & Incidents</h3>
              <p className="text-slate-400">
                Risks: {workspace.risks.filter((r) => r.assetId === selected.assetId).length} · Incidents: {workspace.incidents.filter((i) => i.affectedAssetIds.includes(selected.assetId)).length}
              </p>
            </div>

            <div>
              <h3 className="font-semibold text-white mb-2">Asset History</h3>
              <ul className="space-y-1.5 text-slate-400">
                {selected.history.map((h, i) => (
                  <li key={i}>{h.date} · {h.note} ({h.actor})</li>
                ))}
              </ul>
            </div>

            {canDelete && selected.status !== 'Archived' && (
              <div className="pt-4 border-t border-[#1E2E48] flex justify-end">
                <button
                  type="button"
                  onClick={() => archiveAsset(selected)}
                  className="px-4 py-2 rounded border border-amber-700 text-amber-300 hover:bg-amber-950/40"
                >
                  Archive Asset
                </button>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
