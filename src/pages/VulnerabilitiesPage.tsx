import React, { useState } from 'react';
import { Plus, Search, Upload } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import type { Severity, Vulnerability } from '../types';
import { AccessDenied, EmptyState, Modal, PageHeader, SeverityText, StatusText } from '../components/WorkspaceUi';

export function VulnerabilitiesPage() {
  const { workspace, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [modalOpen, setModalOpen] = useState(false);
  const [cveInput, setCveInput] = useState('');
  const [nvdLoading, setNvdLoading] = useState(false);
  const [nvdMessage, setNvdMessage] = useState<string | null>(null);
  const [zapMessage, setZapMessage] = useState<string | null>(null);

  const [form, setForm] = useState({
    cveId: '',
    title: '',
    description: '',
    affectedProduct: '',
    affectedVersion: '',
    assetId: workspace?.assets[0]?.assetId || '',
    cvssScore: '',
    cvssVersion: '3.1',
    zapRiskRating: '' as '' | 'High' | 'Medium' | 'Low' | 'Informational',
    internalRiskScore: '',
    severity: 'High' as Severity,
    detectionSource: 'Manual' as Vulnerability['detectionSource'],
    assignedOwner: workspace?.employees[0]?.fullName || '',
    remediationRecommendation: '',
    status: 'Open' as Vulnerability['status'],
  });

  if (!hasPermission('vulnerabilities', 'view')) {
    return <AccessDenied reason={explainPermission('vulnerabilities', 'view').reason} />;
  }
  if (!workspace) return null;

  const canCreate = hasPermission('vulnerabilities', 'create');
  const canEdit = hasPermission('vulnerabilities', 'edit');

  const handleNvdLookup = async () => {
    setNvdMessage(null);
    if (!cveInput.trim()) return;
    setNvdLoading(true);
    try {
      const resp = await fetch(`/api/nvd/cve?cveId=${encodeURIComponent(cveInput.trim())}`);
      const data = (await resp.json()) as {
        error?: string;
        cveId?: string;
        description?: string;
        cvssScore?: number | null;
        cvssVersion?: string | null;
        severity?: Severity;
        source?: string;
      };
      if (!resp.ok) {
        setNvdMessage(data.error || 'NVD lookup failed.');
      } else {
        setForm((prev) => ({
          ...prev,
          cveId: data.cveId || cveInput.trim().toUpperCase(),
          title: `${data.cveId} Vulnerability Advisory`,
          description: data.description || '',
          cvssScore: data.cvssScore != null ? String(data.cvssScore) : '',
          cvssVersion: data.cvssVersion || '3.1',
          severity: data.severity || 'Medium',
          detectionSource: 'NVD Lookup',
        }));
        setNvdMessage(`Loaded verified record from ${data.source}.`);
      }
    } catch {
      setNvdMessage('Network error contacting NIST NVD proxy.');
    } finally {
      setNvdLoading(false);
    }
  };

  const handleZapUpload = async (file: File) => {
    setZapMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as {
        site?: { alerts?: { alert?: string; name?: string; riskcode?: string; desc?: string; solution?: string }[] }[];
      };
      const alerts = parsed.site?.flatMap((s) => s.alerts || []) ?? [];
      if (alerts.length === 0) {
        setZapMessage('No OWASP ZAP alerts found inside the uploaded JSON report.');
        return;
      }
      const riskMap: Record<string, { zap: 'High' | 'Medium' | 'Low' | 'Informational'; sev: Severity }> = {
        '3': { zap: 'High', sev: 'High' },
        '2': { zap: 'Medium', sev: 'Medium' },
        '1': { zap: 'Low', sev: 'Low' },
        '0': { zap: 'Informational', sev: 'Informational' },
      };
      const imported: Vulnerability[] = alerts.slice(0, 50).map((al, i) => {
        const mapped = riskMap[String(al.riskcode ?? '1')] ?? { zap: 'Informational', sev: 'Informational' };
        return {
          id: `${workspace.org.id}-zap-${Date.now()}-${i}`,
          orgId: workspace.org.id,
          vulnId: `VULN-${workspace.vulnerabilities.length + i + 101}`,
          cveId: '',
          title: (al.name || al.alert || 'OWASP ZAP Alert').slice(0, 160),
          description: (al.desc || '').replace(/<[^>]+>/g, '').slice(0, 500),
          affectedProduct: 'Web Application',
          affectedVersion: 'Imported ZAP Scan',
          assetId: workspace.assets[0]?.assetId || 'UNASSIGNED',
          cvssScore: null,
          cvssVersion: null,
          zapRiskRating: mapped.zap,
          internalRiskScore: null,
          severity: mapped.sev,
          detectionSource: 'OWASP ZAP',
          discoveryDate: new Date().toISOString().slice(0, 10),
          assignedOwner: workspace.employees[0]?.fullName || 'Unassigned',
          remediationRecommendation: (al.solution || '').replace(/<[^>]+>/g, '').slice(0, 500),
          status: 'Open',
        };
      });
      updateWorkspace(
        (prev) => ({ ...prev, vulnerabilities: [...imported, ...prev.vulnerabilities] }),
        { action: 'ZAP_REPORT_IMPORTED', resource: `${file.name} (${imported.length} alerts)` },
      );
      setZapMessage(`Imported ${imported.length} OWASP ZAP alerts with distinct ZAP risk ratings.`);
    } catch {
      setZapMessage('Could not parse file. Upload a standard OWASP ZAP JSON report export.');
    }
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const vuln: Vulnerability = {
      id: `${workspace.org.id}-vuln-${Date.now()}`,
      orgId: workspace.org.id,
      vulnId: `VULN-${workspace.vulnerabilities.length + 101}`,
      cveId: form.cveId.trim().toUpperCase(),
      title: form.title.trim(),
      description: form.description.trim(),
      affectedProduct: form.affectedProduct.trim(),
      affectedVersion: form.affectedVersion.trim(),
      assetId: form.assetId || 'UNASSIGNED',
      cvssScore: form.cvssScore ? Number(form.cvssScore) : null,
      cvssVersion: form.cvssScore ? form.cvssVersion : null,
      zapRiskRating: form.zapRiskRating || null,
      internalRiskScore: form.internalRiskScore ? Number(form.internalRiskScore) : null,
      severity: form.severity,
      detectionSource: form.detectionSource,
      discoveryDate: new Date().toISOString().slice(0, 10),
      assignedOwner: form.assignedOwner,
      remediationRecommendation: form.remediationRecommendation.trim(),
      status: form.status,
    };
    updateWorkspace(
      (prev) => ({ ...prev, vulnerabilities: [vuln, ...prev.vulnerabilities] }),
      { action: 'VULNERABILITY_LOGGED', resource: `${vuln.vulnId} (${vuln.title})` },
    );
    setModalOpen(false);
    setNvdMessage(null);
  };

  const updateStatus = (id: string, status: Vulnerability['status']) => {
    updateWorkspace(
      (prev) => ({
        ...prev,
        vulnerabilities: prev.vulnerabilities.map((v) => (v.id === id ? { ...v, status } : v)),
      }),
      { action: 'VULNERABILITY_STATUS_UPDATED', resource: `${id} -> ${status}` },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Vulnerability Management"
        subtitle="CVSS scores, OWASP ZAP ratings, and CyberShield internal risk scores are stored and displayed separately."
        actions={
          canCreate && (
            <>
              <label className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md border border-[#2B3F5E] text-xs font-semibold text-slate-200 hover:bg-[#152238] cursor-pointer">
                <Upload className="w-3.5 h-3.5" /> Import ZAP JSON
                <input
                  type="file"
                  accept=".json"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void handleZapUpload(f);
                    e.target.value = '';
                  }}
                />
              </label>
              <button
                type="button"
                onClick={() => setModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Log / Lookup CVE
              </button>
            </>
          )
        }
      />

      {zapMessage && (
        <div className="p-3 rounded-md border border-cyan-800 bg-cyan-950/30 text-xs text-cyan-200">{zapMessage}</div>
      )}

      {workspace.vulnerabilities.length === 0 ? (
        <EmptyState
          title="No vulnerabilities logged"
          description="Record manual findings, perform a real NIST NVD CVE 2.0 lookup, or import an OWASP ZAP JSON export."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">ID / CVE</th>
                <th className="py-3 px-4 font-semibold">Title</th>
                <th className="py-3 px-4 font-semibold">Asset</th>
                <th className="py-3 px-4 font-semibold">Source</th>
                <th className="py-3 px-4 font-semibold">CVSS</th>
                <th className="py-3 px-4 font-semibold">ZAP Rating</th>
                <th className="py-3 px-4 font-semibold">Internal</th>
                <th className="py-3 px-4 font-semibold">Severity</th>
                <th className="py-3 px-4 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E48]">
              {workspace.vulnerabilities.map((v) => (
                <tr key={v.id} className="hover:bg-[#152238]/60">
                  <td className="py-3 px-4 font-mono">
                    <div className="text-cyan-400">{v.vulnId}</div>
                    {v.cveId && <div className="text-slate-400 text-[11px]">{v.cveId}</div>}
                  </td>
                  <td className="py-3 px-4 text-white font-medium max-w-xs">
                    <div>{v.title}</div>
                    <div className="text-slate-500 text-[11px] truncate">{v.affectedProduct} {v.affectedVersion}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-300">{v.assetId}</td>
                  <td className="py-3 px-4 text-slate-400">{v.detectionSource}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-200">
                    {v.cvssScore != null ? `${v.cvssScore} (${v.cvssVersion || 'v3'})` : '—'}
                  </td>
                  <td className="py-3 px-4 text-slate-300">{v.zapRiskRating || '—'}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-200">
                    {v.internalRiskScore != null ? v.internalRiskScore : '—'}
                  </td>
                  <td className="py-3 px-4"><SeverityText value={v.severity} /></td>
                  <td className="py-3 px-4">
                    {canEdit ? (
                      <select
                        aria-label={`Status for ${v.vulnId}`}
                        value={v.status}
                        onChange={(e) => updateStatus(v.id, e.target.value as Vulnerability['status'])}
                        className="px-2 py-1 rounded bg-[#060D1A] border border-[#2B3F5E] text-xs text-slate-200"
                      >
                        <option>Open</option>
                        <option>In Remediation</option>
                        <option>Verified</option>
                        <option>Accepted Risk</option>
                        <option>False Positive</option>
                      </select>
                    ) : (
                      <StatusText value={v.status} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={modalOpen} title="Log Vulnerability or Query NIST NVD" onClose={() => setModalOpen(false)} wide>
        <div className="mb-5 p-4 rounded-md border border-[#1E2E48] bg-[#060D1A] space-y-2">
          <div className="text-xs font-semibold text-white">Live NIST NVD CVE 2.0 Lookup</div>
          <div className="flex gap-2">
            <input
              placeholder="CVE-2024-21762"
              value={cveInput}
              onChange={(e) => setCveInput(e.target.value)}
              className="flex-1 px-3 py-2 rounded bg-[#0B1426] border border-[#2B3F5E] text-xs text-white font-mono"
            />
            <button
              type="button"
              disabled={nvdLoading}
              onClick={handleNvdLookup}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-cyan-700 hover:bg-cyan-600 text-xs font-semibold text-white"
            >
              <Search className="w-3.5 h-3.5" /> {nvdLoading ? 'Looking up…' : 'Lookup NVD'}
            </button>
          </div>
          {nvdMessage && <p className="text-xs text-cyan-300">{nvdMessage}</p>}
        </div>

        <form onSubmit={handleSave} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-slate-300 mb-1">CVE Identifier</label>
              <input value={form.cveId} onChange={(e) => setForm({ ...form, cveId: e.target.value })} placeholder="Optional" className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white font-mono" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Linked Asset</label>
              <select value={form.assetId} onChange={(e) => setForm({ ...form, assetId: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                {workspace.assets.map((a) => <option key={a.id} value={a.assetId}>{a.assetId} · {a.name}</option>)}
                <option value="UNASSIGNED">Unassigned</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Title *</label>
              <input required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Affected Product</label>
              <input value={form.affectedProduct} onChange={(e) => setForm({ ...form, affectedProduct: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Affected Version</label>
              <input value={form.affectedVersion} onChange={(e) => setForm({ ...form, affectedVersion: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">CVSS Score (0–10)</label>
              <input type="number" step="0.1" min="0" max="10" value={form.cvssScore} onChange={(e) => setForm({ ...form, cvssScore: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white font-mono" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">OWASP ZAP Risk Rating</label>
              <select value={form.zapRiskRating} onChange={(e) => setForm({ ...form, zapRiskRating: e.target.value as typeof form.zapRiskRating })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option value="">None</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
                <option>Informational</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Internal Risk Score (0–100)</label>
              <input type="number" min="0" max="100" value={form.internalRiskScore} onChange={(e) => setForm({ ...form, internalRiskScore: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white font-mono" />
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Severity</label>
              <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value as Severity })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Critical</option>
                <option>High</option>
                <option>Medium</option>
                <option>Low</option>
                <option>Informational</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Description</label>
              <textarea rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Remediation Recommendation</label>
              <textarea rows={2} value={form.remediationRecommendation} onChange={(e) => setForm({ ...form, remediationRecommendation: e.target.value })} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-[#1E2E48]">
            <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded border border-[#2B3F5E] text-slate-300">Cancel</button>
            <button type="submit" className="px-5 py-2 rounded bg-blue-600 hover:bg-blue-500 font-semibold text-white">Save Vulnerability</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
