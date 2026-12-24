import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import type { ComplianceControl, ComplianceDomain, RemediationStatus, RemediationTask } from '../types';
import { AccessDenied, EmptyState, Modal, PageHeader, SeverityText, StatusText } from '../components/WorkspaceUi';

export function CompliancePage() {
  const { workspace, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [domainFilter, setDomainFilter] = useState<'All' | ComplianceDomain>('All');

  if (!hasPermission('compliance', 'view')) {
    return <AccessDenied reason={explainPermission('compliance', 'view').reason} />;
  }
  if (!workspace) return null;

  const canEdit = hasPermission('compliance', 'edit');
  const applicable = workspace.controls.filter((c) => c.status !== 'Not Applicable');
  const implemented = applicable.filter((c) => c.status === 'Implemented').length;
  const pct = applicable.length ? Math.round((implemented / applicable.length) * 100) : 0;

  const filtered = workspace.controls.filter((c) => domainFilter === 'All' || c.domain === domainFilter);

  const updateControl = (id: string, patch: Partial<ComplianceControl>) => {
    updateWorkspace(
      (prev) => ({
        ...prev,
        controls: prev.controls.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }),
      { action: 'COMPLIANCE_CONTROL_UPDATED', resource: `${id} (${patch.status || 'evidence'})` },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="ISO/IEC 27001:2022 Compliance"
        subtitle="Track Annex A control readiness across Organisational, People, Physical, and Technological domains. Tracking controls in CyberShield does not constitute formal certification."
        actions={
          <div className="text-right font-mono tabular-nums">
            <div className="text-xs text-slate-400">Implementation Progress</div>
            <div className="text-xl font-bold text-cyan-400">{pct}% ({implemented}/{applicable.length})</div>
          </div>
        }
      />

      <div className="flex flex-wrap gap-2">
        {(['All', 'Organisational', 'People', 'Physical', 'Technological'] as const).map((dom) => (
          <button
            key={dom}
            type="button"
            onClick={() => setDomainFilter(dom)}
            className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors ${
              domainFilter === dom
                ? 'bg-blue-600 text-white border-blue-500'
                : 'bg-[#0B1426] text-slate-300 border-[#1E2E48] hover:text-white'
            }`}
          >
            {dom}
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
            <tr>
              <th className="py-3 px-4 font-semibold">Ref</th>
              <th className="py-3 px-4 font-semibold">Domain</th>
              <th className="py-3 px-4 font-semibold">Control Summary</th>
              <th className="py-3 px-4 font-semibold">Owner</th>
              <th className="py-3 px-4 font-semibold">Evidence Notes</th>
              <th className="py-3 px-4 font-semibold">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E2E48]">
            {filtered.map((ctrl) => (
              <tr key={ctrl.id} className="hover:bg-[#152238]/60 align-top">
                <td className="py-3 px-4 font-mono text-cyan-400 whitespace-nowrap">{ctrl.controlRef}</td>
                <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{ctrl.domain}</td>
                <td className="py-3 px-4 max-w-xs">
                  <div className="text-white font-medium">{ctrl.title}</div>
                  <div className="text-slate-500 text-[11px] mt-0.5">{ctrl.summary}</div>
                </td>
                <td className="py-3 px-4 text-slate-300 whitespace-nowrap">{ctrl.owner || 'Unassigned'}</td>
                <td className="py-3 px-4 min-w-[200px]">
                  {canEdit ? (
                    <input
                      aria-label={`Evidence notes for ${ctrl.controlRef}`}
                      value={ctrl.evidenceNotes}
                      onChange={(e) => updateControl(ctrl.id, { evidenceNotes: e.target.value })}
                      placeholder="Add evidence reference…"
                      className="w-full px-2 py-1 rounded bg-[#060D1A] border border-[#2B3F5E] text-xs text-slate-200"
                    />
                  ) : (
                    <span className="text-slate-400">{ctrl.evidenceNotes || '—'}</span>
                  )}
                </td>
                <td className="py-3 px-4 whitespace-nowrap">
                  {canEdit ? (
                    <select
                      aria-label={`Status for ${ctrl.controlRef}`}
                      value={ctrl.status}
                      onChange={(e) => updateControl(ctrl.id, { status: e.target.value as ComplianceControl['status'] })}
                      className="px-2 py-1 rounded bg-[#060D1A] border border-[#2B3F5E] text-xs text-slate-200"
                    >
                      <option>Not Started</option>
                      <option>In Progress</option>
                      <option>Implemented</option>
                      <option>Not Applicable</option>
                    </select>
                  ) : (
                    <StatusText value={ctrl.status} />
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

const TASK_COLS: RemediationStatus[] = ['To Do', 'In Progress', 'Blocked', 'Completed', 'Verified'];

export function RemediationPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [viewMode, setViewMode] = useState<'list' | 'kanban'>('kanban');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    sourceType: 'Manual' as RemediationTask['sourceType'],
    sourceRef: '',
    priority: 'High' as RemediationTask['priority'],
    assignedTo: workspace?.employees[0]?.fullName || '',
    department: 'Security Operations',
    dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
  });

  if (!hasPermission('remediation', 'view')) {
    return <AccessDenied reason={explainPermission('remediation', 'view').reason} />;
  }
  if (!workspace) return null;

  const canCreate = hasPermission('remediation', 'create');
  const canEdit = hasPermission('remediation', 'edit');
  const canApprove = hasPermission('remediation', 'approve');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const task: RemediationTask = {
      id: `${workspace.org.id}-tsk-${Date.now()}`,
      orgId: workspace.org.id,
      taskId: `REM-${401 + workspace.tasks.length}`,
      ...form,
      status: 'To Do',
      completionNotes: '',
      history: [{ date: new Date().toISOString().slice(0, 10), note: 'Task created.', actor: currentEmployee?.fullName || 'User' }],
    };
    updateWorkspace(
      (prev) => ({ ...prev, tasks: [task, ...prev.tasks] }),
      { action: 'REMEDIATION_TASK_CREATED', resource: `${task.taskId} (${task.title})` },
    );
    setModalOpen(false);
    setForm((p) => ({ ...p, title: '', description: '', sourceRef: '' }));
  };

  const changeStatus = (task: RemediationTask, status: RemediationStatus) => {
    if (status === 'Verified' && !canApprove) return;
    updateWorkspace(
      (prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === task.id
            ? {
                ...t,
                status,
                verifiedBy: status === 'Verified' ? currentEmployee?.fullName : t.verifiedBy,
                verifiedAt: status === 'Verified' ? new Date().toISOString() : t.verifiedAt,
                history: [
                  { date: new Date().toISOString().slice(0, 10), note: `Status changed to ${status}.`, actor: currentEmployee?.fullName || 'User' },
                  ...t.history,
                ],
              }
            : t,
        ),
      }),
      { action: 'REMEDIATION_STATUS_CHANGED', resource: `${task.taskId} -> ${status}` },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Remediation Tracker"
        subtitle="Completing a task does not automatically resolve a linked vulnerability without independent verification."
        actions={
          <>
            <div className="inline-flex rounded-md border border-[#1E2E48] bg-[#0B1426] p-0.5 text-xs">
              <button type="button" onClick={() => setViewMode('kanban')} className={`px-3 py-1.5 rounded ${viewMode === 'kanban' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>Kanban</button>
              <button type="button" onClick={() => setViewMode('list')} className={`px-3 py-1.5 rounded ${viewMode === 'list' ? 'bg-blue-600 text-white' : 'text-slate-400'}`}>List</button>
            </div>
            {canCreate && (
              <button type="button" onClick={() => setModalOpen(true)} className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white">
                <Plus className="w-3.5 h-3.5" /> New Task
              </button>
            )}
          </>
        }
      />

      {workspace.tasks.length === 0 ? (
        <EmptyState title="No remediation tasks" description="Create tasks manually or convert confirmed document assessment findings into trackable actions." />
      ) : viewMode === 'kanban' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-5 gap-4">
          {TASK_COLS.map((col) => {
            const list = workspace.tasks.filter((t) => t.status === col);
            return (
              <div key={col} className="rounded-lg border border-[#1E2E48] bg-[#0B1426] p-3 space-y-3 min-h-[260px]">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-[#1E2E48]">
                  <span className="font-semibold text-white">{col}</span>
                  <span className="font-mono text-slate-400 tabular-nums">{list.length}</span>
                </div>
                {list.map((t) => {
                  const overdue = col !== 'Completed' && col !== 'Verified' && new Date(t.dueDate).getTime() < Date.now();
                  return (
                    <div key={t.id} className="p-3 rounded-md border border-[#1E2E48] bg-[#060D1A] space-y-2 text-xs">
                      <div className="flex justify-between font-mono text-[11px]">
                        <span className="text-cyan-400">{t.taskId}</span>
                        <SeverityText value={t.priority} />
                      </div>
                      <div className="text-white font-medium leading-snug">{t.title}</div>
                      <div className="text-[11px] text-slate-400">
                        {t.assignedTo} · Due <span className={overdue ? 'text-red-400 font-semibold' : ''}>{t.dueDate}</span>
                      </div>
                      {canEdit && (
                        <select
                          aria-label={`Move ${t.taskId}`}
                          value={t.status}
                          onChange={(e) => changeStatus(t, e.target.value as RemediationStatus)}
                          className="w-full px-2 py-1 rounded bg-[#0B1426] border border-[#2B3F5E] text-[11px] text-slate-200"
                        >
                          {TASK_COLS.map((st) => (
                            <option key={st} disabled={st === 'Verified' && !canApprove}>{st}</option>
                          ))}
                        </select>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">Task ID</th>
                <th className="py-3 px-4 font-semibold">Title & Source</th>
                <th className="py-3 px-4 font-semibold">Priority</th>
                <th className="py-3 px-4 font-semibold">Assignee</th>
                <th className="py-3 px-4 font-semibold">Due Date</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E48]">
              {workspace.tasks.map((t) => (
                <tr key={t.id} className="hover:bg-[#152238]/60">
                  <td className="py-3 px-4 font-mono text-cyan-400">{t.taskId}</td>
                  <td className="py-3 px-4"><div className="text-white font-medium">{t.title}</div><div className="text-slate-500 text-[11px]">{t.sourceType} {t.sourceRef}</div></td>
                  <td className="py-3 px-4"><SeverityText value={t.priority} /></td>
                  <td className="py-3 px-4 text-slate-300">{t.assignedTo}</td>
                  <td className="py-3 px-4 font-mono text-slate-300">{t.dueDate}</td>
                  <td className="py-3 px-4"><StatusText value={t.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Create Remediation Task" onClose={() => setModalOpen(false)}>
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div><label className="block text-slate-300 mb-1">Title *</label><input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 mb-1">Source Type</label>
              <select value={form.sourceType} onChange={(e) => setForm({ ...form, sourceType: e.target.value as RemediationTask['sourceType'] })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Manual</option><option>Vulnerability</option><option>Risk</option><option>Incident</option><option>Document Assessment</option><option>Compliance Gap</option><option>AI Recommendation</option>
              </select>
            </div>
            <div><label className="block text-slate-300 mb-1">Source Reference</label><input value={form.sourceRef} onChange={(e) => setForm({ ...form, sourceRef: e.target.value })} placeholder="e.g. VULN-101" className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white font-mono" /></div>
            <div>
              <label className="block text-slate-300 mb-1">Priority</label>
              <select value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as RemediationTask['priority'] })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
              </select>
            </div>
            <div><label className="block text-slate-300 mb-1">Due Date</label><input type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
            <div><label className="block text-slate-300 mb-1">Assignee</label><input value={form.assignedTo} onChange={(e) => setForm({ ...form, assignedTo: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
            <div><label className="block text-slate-300 mb-1">Department</label><input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          </div>
          <div><label className="block text-slate-300 mb-1">Description</label><textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" /></div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2E48]">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-[#2B3F5E] text-slate-300">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 font-semibold text-white">Create Task</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
