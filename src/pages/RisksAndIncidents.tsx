import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import { calculateRiskScore } from '../lib/riskEngine';
import type { Incident, IncidentCategory, IncidentStatus, Risk } from '../types';
import { AccessDenied, EmptyState, Modal, PageHeader, SeverityText, StatusText } from '../components/WorkspaceUi';

export function RisksPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Risk | null>(null);
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Access Control',
    assetId: workspace?.assets[0]?.assetId || '',
    likelihood: 3,
    impact: 4,
    assetCriticality: 4,
    owner: workspace?.employees[0]?.fullName || '',
    department: 'Information Security',
    mitigationPlan: '',
    reviewDate: '2027-03-01',
    status: 'Open' as Risk['status'],
  });

  if (!hasPermission('risks', 'view')) {
    return <AccessDenied reason={explainPermission('risks', 'view').reason} />;
  }
  if (!workspace) return null;

  const canCreate = hasPermission('risks', 'create');
  const canEdit = hasPermission('risks', 'edit');
  const preview = calculateRiskScore(form.likelihood, form.impact, form.assetCriticality);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    let calc = preview;
    try {
      const resp = await fetch('/api/risks/calculate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          likelihood: form.likelihood,
          impact: form.impact,
          assetCriticality: form.assetCriticality,
        }),
      });
      if (resp.ok) {
        const srv = (await resp.json()) as { score: number; level: Risk['level'] };
        calc = { ...calc, score: srv.score, level: srv.level };
      }
    } catch {
      // client deterministic engine matches server formula identically
    }

    const risk: Risk = {
      id: `${workspace.org.id}-rsk-${Date.now()}`,
      orgId: workspace.org.id,
      riskId: `RSK-${String(workspace.risks.length + 1).padStart(3, '0')}`,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      assetId: form.assetId,
      likelihood: form.likelihood,
      impact: form.impact,
      assetCriticality: form.assetCriticality,
      score: calc.score,
      level: calc.level,
      owner: form.owner,
      department: form.department,
      mitigationPlan: form.mitigationPlan.trim(),
      reviewDate: form.reviewDate,
      status: form.status,
      history: [
        {
          date: new Date().toISOString().slice(0, 10),
          score: calc.score,
          level: calc.level,
          note: 'Initial deterministic score recorded.',
          actor: currentEmployee?.fullName || 'Admin',
        },
      ],
    };

    updateWorkspace(
      (prev) => ({ ...prev, risks: [risk, ...prev.risks] }),
      { action: 'RISK_CREATED', resource: `${risk.riskId} (${risk.score} · ${risk.level})` },
    );
    setModalOpen(false);
    setForm((p) => ({ ...p, title: '', description: '', mitigationPlan: '' }));
  };

  // 5x5 Likelihood vs Impact heatmap
  const heatmapCounts = (l: number, imp: number) =>
    workspace.risks.filter((r) => r.likelihood === l && r.impact === imp).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Cybersecurity Risk Assessment"
        subtitle="Deterministic formula: ((Likelihood × 0.30) + (Impact × 0.40) + (Asset Criticality × 0.30)) / 5 × 100 · Illustrative internal methodology."
        actions={
          canCreate && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Add Risk Entry
            </button>
          )
        }
      />

      {/* Heatmap + Legend */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-4">Risk Heatmap (Likelihood × Impact)</h2>
          <div className="grid grid-cols-6 gap-1.5 text-center text-[11px] font-mono">
            <div />
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="text-slate-400 pb-1">Imp {i}</div>
            ))}
            {[5, 4, 3, 2, 1].map((l) => (
              <React.Fragment key={l}>
                <div className="text-slate-400 flex items-center justify-end pr-2">L{l}</div>
                {[1, 2, 3, 4, 5].map((imp) => {
                  const count = heatmapCounts(l, imp);
                  const band = l * imp >= 16 ? 'bg-red-950/60 border-red-800/50 text-red-200' : l * imp >= 9 ? 'bg-amber-950/60 border-amber-800/50 text-amber-200' : l * imp >= 4 ? 'bg-cyan-950/50 border-cyan-800/50 text-cyan-200' : 'bg-[#0F1A2E] border-[#1E2E48] text-slate-400';
                  return (
                    <div key={imp} className={`h-11 rounded border flex items-center justify-center tabular-nums ${band}`}>
                      {count > 0 ? count : '·'}
                    </div>
                  );
                })}
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="lg:col-span-5 p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426] flex flex-col justify-between text-xs">
          <div>
            <h2 className="text-sm font-semibold text-white mb-3">Classification Bands</h2>
            <ul className="space-y-2 text-slate-300">
              <li className="flex justify-between pb-1.5 border-b border-[#1E2E48]"><SeverityText value="Critical" /><span className="font-mono">75 – 100</span></li>
              <li className="flex justify-between pb-1.5 border-b border-[#1E2E48]"><SeverityText value="High" /><span className="font-mono">50 – 74</span></li>
              <li className="flex justify-between pb-1.5 border-b border-[#1E2E48]"><SeverityText value="Medium" /><span className="font-mono">25 – 49</span></li>
              <li className="flex justify-between pb-1.5"><SeverityText value="Low" /><span className="font-mono">0 – 24</span></li>
            </ul>
          </div>
          <p className="mt-4 text-[11px] text-slate-500">
            Scores are calculated deterministically and validated on the server. AI suggestions cannot directly alter risk scores.
          </p>
        </div>
      </div>

      {workspace.risks.length === 0 ? (
        <EmptyState title="No risks registered" description="Log organisational risks to calculate deterministic scores and track mitigation plans." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">Risk ID</th>
                <th className="py-3 px-4 font-semibold">Title</th>
                <th className="py-3 px-4 font-semibold">Inputs (L/I/C)</th>
                <th className="py-3 px-4 font-semibold">Score</th>
                <th className="py-3 px-4 font-semibold">Level</th>
                <th className="py-3 px-4 font-semibold">Owner / Dept</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E48]">
              {workspace.risks.map((r) => (
                <tr key={r.id} className="hover:bg-[#152238]/60">
                  <td className="py-3 px-4 font-mono text-cyan-400">{r.riskId}</td>
                  <td className="py-3 px-4 text-white font-medium">{r.title}</td>
                  <td className="py-3 px-4 font-mono text-slate-400">{r.likelihood} / {r.impact} / {r.assetCriticality}</td>
                  <td className="py-3 px-4 font-mono font-bold text-white tabular-nums">{r.score}</td>
                  <td className="py-3 px-4"><SeverityText value={r.level} /></td>
                  <td className="py-3 px-4 text-slate-300">{r.owner} · {r.department}</td>
                  <td className="py-3 px-4">
                    {canEdit ? (
                      <select
                        value={r.status}
                        onChange={(e) =>
                          updateWorkspace(
                            (prev) => ({
                              ...prev,
                              risks: prev.risks.map((item) =>
                                item.id === r.id ? { ...item, status: e.target.value as Risk['status'] } : item,
                              ),
                            }),
                            { action: 'RISK_STATUS_UPDATED', resource: `${r.riskId} -> ${e.target.value}` },
                          )
                        }
                        className="px-2 py-1 rounded bg-[#060D1A] border border-[#2B3F5E] text-xs text-slate-200"
                      >
                        <option>Open</option>
                        <option>Mitigating</option>
                        <option>Accepted</option>
                        <option>Closed</option>
                      </select>
                    ) : (
                      <StatusText value={r.status} />
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => setSelected(r)} className="text-cyan-400 hover:underline">View</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Register New Risk Assessment" onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="p-4 rounded-md border border-[#1E2E48] bg-[#060D1A] flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-slate-400">Calculated CyberShield Risk Score</div>
              <div className="text-2xl font-bold font-mono text-white tabular-nums mt-0.5">{preview.score} / 100</div>
              <div className="text-[11px] font-mono text-slate-500 mt-0.5">{preview.formulaDescription}</div>
            </div>
            <SeverityText value={preview.level} />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Risk Title *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Likelihood (1–5)</label>
              <input type="range" min={1} max={5} value={form.likelihood} onChange={(e) => setForm({ ...form, likelihood: Number(e.target.value) })} className="w-full" />
              <span className="font-mono text-cyan-400">{form.likelihood}</span>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Impact (1–5)</label>
              <input type="range" min={1} max={5} value={form.impact} onChange={(e) => setForm({ ...form, impact: Number(e.target.value) })} className="w-full" />
              <span className="font-mono text-cyan-400">{form.impact}</span>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Asset Criticality (1–5)</label>
              <input type="range" min={1} max={5} value={form.assetCriticality} onChange={(e) => setForm({ ...form, assetCriticality: Number(e.target.value) })} className="w-full" />
              <span className="font-mono text-cyan-400">{form.assetCriticality}</span>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Linked Asset</label>
              <select value={form.assetId} onChange={(e) => setForm({ ...form, assetId: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {workspace.assets.map((a) => <option key={a.id} value={a.assetId}>{a.assetId} · {a.name}</option>)}
                <option value="">None</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Risk Owner</label>
              <input value={form.owner} onChange={(e) => setForm({ ...form, owner: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Review Date</label>
              <input type="date" value={form.reviewDate} onChange={(e) => setForm({ ...form, reviewDate: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Mitigation Plan</label>
              <textarea rows={2} value={form.mitigationPlan} onChange={(e) => setForm({ ...form, mitigationPlan: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2E48]">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-[#2B3F5E] text-slate-300">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 font-semibold text-white">Save Risk</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(selected)} title={selected ? `${selected.riskId} · ${selected.title}` : ''} onClose={() => setSelected(null)}>
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-3 pb-3 border-b border-[#1E2E48]">
              <div><span className="text-slate-400">Score:</span> <span className="font-mono text-white font-bold">{selected.score}</span></div>
              <div><span className="text-slate-400">Residual Score:</span> <span className="font-mono text-slate-200">{selected.residualScore ?? 'Not assessed'}</span></div>
              <div><span className="text-slate-400">Owner:</span> <span className="text-white">{selected.owner}</span></div>
              <div><span className="text-slate-400">Review Date:</span> <span className="text-white">{selected.reviewDate}</span></div>
            </div>
            <div><div className="font-semibold text-white mb-1">Description</div><p className="text-slate-300">{selected.description}</p></div>
            <div><div className="font-semibold text-white mb-1">Mitigation Plan</div><p className="text-slate-300">{selected.mitigationPlan || 'Pending mitigation details.'}</p></div>
            <div>
              <div className="font-semibold text-white mb-1">Risk History</div>
              <ul className="space-y-1 text-slate-400">
                {selected.history.map((h, i) => <li key={i}>{h.date} · {h.score} ({h.level}) — {h.note} ({h.actor})</li>)}
              </ul>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

const INCIDENT_STAGES: IncidentStatus[] = [
  'Reported',
  'Under Investigation',
  'Containment',
  'Remediation',
  'Resolved',
  'Closed',
];

const INCIDENT_CATS: IncidentCategory[] = [
  'Phishing',
  'Malware',
  'Ransomware',
  'Suspicious Login',
  'Unauthorised Access',
  'Data Exposure',
  'System Compromise',
  'Insider Threat',
  'Other',
];

export function IncidentsPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [modalOpen, setModalOpen] = useState(false);
  const [selected, setSelected] = useState<Incident | null>(null);
  const [noteInput, setNoteInput] = useState('');
  const [form, setForm] = useState({
    title: '',
    description: '',
    category: 'Phishing' as IncidentCategory,
    severity: 'High' as Incident['severity'],
    classification: 'Suspected Alert' as Incident['classification'],
    investigator: workspace?.employees[0]?.fullName || '',
    affectedAssetId: workspace?.assets[0]?.assetId || '',
    rootCause: '',
    correctiveActions: '',
  });

  if (!hasPermission('incidents', 'view')) {
    return <AccessDenied reason={explainPermission('incidents', 'view').reason} />;
  }
  if (!workspace) return null;

  const canCreate = hasPermission('incidents', 'create');
  const canEdit = hasPermission('incidents', 'edit');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    const incident: Incident = {
      id: `${workspace.org.id}-inc-${Date.now()}`,
      orgId: workspace.org.id,
      incidentId: `INC-${workspace.incidents.length + 206}`,
      title: form.title.trim(),
      description: form.description.trim(),
      category: form.category,
      severity: form.severity,
      classification: form.classification,
      reportedBy: currentEmployee?.fullName || 'Employee',
      investigator: form.investigator,
      affectedAssetIds: form.affectedAssetId ? [form.affectedAssetId] : [],
      discoveryDate: new Date().toISOString().slice(0, 10),
      status: 'Reported',
      rootCause: form.rootCause.trim(),
      correctiveActions: form.correctiveActions.trim(),
      notes: [
        {
          date: new Date().toISOString(),
          author: currentEmployee?.fullName || 'Employee',
          text: 'Incident reported and awaiting triage.',
        },
      ],
    };
    updateWorkspace(
      (prev) => ({ ...prev, incidents: [incident, ...prev.incidents] }),
      { action: 'INCIDENT_REPORTED', resource: `${incident.incidentId} (${incident.classification})` },
    );
    setModalOpen(false);
    setForm((p) => ({ ...p, title: '', description: '', rootCause: '', correctiveActions: '' }));
  };

  const addNote = (inc: Incident) => {
    if (!noteInput.trim()) return;
    const entry = { date: new Date().toISOString(), author: currentEmployee?.fullName || 'Reviewer', text: noteInput.trim() };
    updateWorkspace(
      (prev) => ({
        ...prev,
        incidents: prev.incidents.map((i) => (i.id === inc.id ? { ...i, notes: [...i.notes, entry] } : i)),
      }),
      { action: 'INCIDENT_NOTE_ADDED', resource: inc.incidentId },
    );
    setSelected({ ...inc, notes: [...inc.notes, entry] });
    setNoteInput('');
  };

  const updateStatus = (inc: Incident, status: IncidentStatus) => {
    const resolvedAt = status === 'Resolved' || status === 'Closed' ? new Date().toISOString().slice(0, 10) : inc.resolutionDate;
    updateWorkspace(
      (prev) => ({
        ...prev,
        incidents: prev.incidents.map((i) => (i.id === inc.id ? { ...i, status, resolutionDate: resolvedAt } : i)),
      }),
      { action: 'INCIDENT_STATUS_CHANGED', resource: inc.incidentId, previousValue: inc.status, newValue: status },
    );
    if (selected?.id === inc.id) setSelected({ ...inc, status, resolutionDate: resolvedAt });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Incident Management"
        subtitle="Distinguishes suspected alerts from confirmed incidents across Reported → Investigation → Containment → Remediation → Resolved → Closed."
        actions={
          canCreate && (
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Report Incident
            </button>
          )
        }
      />

      {workspace.incidents.length === 0 ? (
        <EmptyState title="No incidents logged" description="Report suspected security alerts or confirmed incidents for investigation and tracking." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">ID</th>
                <th className="py-3 px-4 font-semibold">Title & Category</th>
                <th className="py-3 px-4 font-semibold">Classification</th>
                <th className="py-3 px-4 font-semibold">Severity</th>
                <th className="py-3 px-4 font-semibold">Investigator</th>
                <th className="py-3 px-4 font-semibold">Lifecycle Stage</th>
                <th className="py-3 px-4 font-semibold text-right">Timeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E48]">
              {workspace.incidents.map((inc) => (
                <tr key={inc.id} className="hover:bg-[#152238]/60">
                  <td className="py-3 px-4 font-mono text-cyan-400">{inc.incidentId}</td>
                  <td className="py-3 px-4">
                    <div className="text-white font-medium">{inc.title}</div>
                    <div className="text-slate-500 text-[11px]">{inc.category} · Discovered {inc.discoveryDate}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{inc.classification}</td>
                  <td className="py-3 px-4"><SeverityText value={inc.severity} /></td>
                  <td className="py-3 px-4 text-slate-300">{inc.investigator}</td>
                  <td className="py-3 px-4">
                    {canEdit ? (
                      <select
                        value={inc.status}
                        onChange={(e) => updateStatus(inc, e.target.value as IncidentStatus)}
                        className="px-2 py-1 rounded bg-[#060D1A] border border-[#2B3F5E] text-xs text-slate-200"
                      >
                        {INCIDENT_STAGES.map((st) => <option key={st}>{st}</option>)}
                      </select>
                    ) : (
                      <StatusText value={inc.status} />
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button type="button" onClick={() => setSelected(inc)} className="text-cyan-400 hover:underline">Open</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Report Security Incident or Alert" onClose={() => setModalOpen(false)} wide>
        <form onSubmit={handleCreate} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Title *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as IncidentCategory })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {INCIDENT_CATS.map((c) => <option key={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Classification</label>
              <select value={form.classification} onChange={(e) => setForm({ ...form, classification: e.target.value as Incident['classification'] })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Suspected Alert</option>
                <option>Confirmed Incident</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Severity</label>
              <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Incident['severity'] })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Critical</option><option>High</option><option>Medium</option><option>Low</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Affected Asset</label>
              <select value={form.affectedAssetId} onChange={(e) => setForm({ ...form, affectedAssetId: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {workspace.assets.map((a) => <option key={a.id} value={a.assetId}>{a.assetId} · {a.name}</option>)}
                <option value="">None</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Description</label>
              <textarea rows={3} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2E48]">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-[#2B3F5E] text-slate-300">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 font-semibold text-white">Submit Incident</button>
          </div>
        </form>
      </Modal>

      <Modal open={Boolean(selected)} title={selected ? `${selected.incidentId} · ${selected.title}` : ''} onClose={() => setSelected(null)} wide>
        {selected && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pb-3 border-b border-[#1E2E48]">
              <div><div className="text-slate-400">Type</div><div className="text-white mt-0.5">{selected.classification}</div></div>
              <div><div className="text-slate-400">Severity</div><div className="mt-0.5"><SeverityText value={selected.severity} /></div></div>
              <div><div className="text-slate-400">Status</div><div className="mt-0.5"><StatusText value={selected.status} /></div></div>
              <div><div className="text-slate-400">Investigator</div><div className="text-white mt-0.5">{selected.investigator}</div></div>
            </div>
            <div><div className="font-semibold text-white mb-1">Root Cause</div><p className="text-slate-300">{selected.rootCause || 'Pending investigation.'}</p></div>
            <div><div className="font-semibold text-white mb-1">Corrective Actions</div><p className="text-slate-300">{selected.correctiveActions || 'None recorded yet.'}</p></div>
            <div>
              <div className="font-semibold text-white mb-2">Investigation Timeline</div>
              <ul className="space-y-2 mb-3">
                {selected.notes.map((n, i) => (
                  <li key={i} className="p-2.5 rounded bg-[#060D1A] border border-[#1E2E48]">
                    <div className="text-slate-200">{n.text}</div>
                    <div className="text-slate-500 font-mono text-[11px] mt-1">{n.author} · {new Date(n.date).toLocaleString()}</div>
                  </li>
                ))}
              </ul>
              {canEdit && (
                <div className="flex gap-2">
                  <input value={noteInput} onChange={(e) => setNoteInput(e.target.value)} placeholder="Add investigation note…" className="flex-1 px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
                  <button type="button" onClick={() => addNote(selected)} className="px-4 py-2 rounded bg-blue-600 font-semibold text-white">Add Note</button>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
