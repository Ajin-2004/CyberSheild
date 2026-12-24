import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  Legend,
} from 'recharts';
import { useWorkspace } from '../lib/workspaceContext';
import { AccessDenied, PageHeader, SeverityText } from '../components/WorkspaceUi';

const CHART_COLORS = ['#EF4444', '#F59E0B', '#06B6D4', '#22C55E', '#64748B'];

export function DashboardPage() {
  const { workspace, hasPermission, explainPermission } = useWorkspace();
  const [departmentFilter, setDepartmentFilter] = useState('All');
  const [assetFilter, setAssetFilter] = useState('All');

  const departments = useMemo(() => {
    if (!workspace) return ['All'];
    const set = new Set<string>();
    workspace.employees.forEach((e) => set.add(e.department));
    workspace.assets.forEach((a) => set.add(a.department));
    return ['All', ...Array.from(set)];
  }, [workspace]);

  const filteredAssets = useMemo(
    () =>
      (workspace?.assets ?? []).filter(
        (a) =>
          (departmentFilter === 'All' || a.department === departmentFilter) &&
          (assetFilter === 'All' || a.assetId === assetFilter),
      ),
    [workspace, departmentFilter, assetFilter],
  );
  const allowedAssetIds = useMemo(() => new Set(filteredAssets.map((a) => a.assetId)), [filteredAssets]);

  const filteredVulns = useMemo(
    () =>
      (workspace?.vulnerabilities ?? []).filter((v) =>
        departmentFilter === 'All' && assetFilter === 'All' ? true : allowedAssetIds.has(v.assetId),
      ),
    [workspace, departmentFilter, assetFilter, allowedAssetIds],
  );
  const filteredRisks = useMemo(
    () =>
      (workspace?.risks ?? []).filter(
        (r) =>
          (departmentFilter === 'All' || r.department === departmentFilter) &&
          (assetFilter === 'All' || r.assetId === assetFilter),
      ),
    [workspace, departmentFilter, assetFilter],
  );
  const filteredIncidents = useMemo(
    () =>
      (workspace?.incidents ?? []).filter((i) =>
        assetFilter === 'All' ? true : i.affectedAssetIds.includes(assetFilter),
      ),
    [workspace, assetFilter],
  );

  const assetCatData = useMemo(() => {
    const map = new Map<string, number>();
    filteredAssets.forEach((a) => map.set(a.category, (map.get(a.category) ?? 0) + 1));
    return Array.from(map.entries()).map(([name, count]) => ({
      name: name.replace('Cloud Infrastructure', 'Cloud').replace('Application', 'App'),
      fullName: name,
      count,
    }));
  }, [filteredAssets]);

  const incidentTrendData = useMemo(() => {
    const byDate = new Map<string, number>();
    filteredIncidents.forEach((inc) => {
      byDate.set(inc.discoveryDate, (byDate.get(inc.discoveryDate) ?? 0) + 1);
    });
    return Array.from(byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, count]) => ({ date, count }));
  }, [filteredIncidents]);

  const criticalAssets = filteredAssets.filter((a) => a.criticality === 'Critical').length;
  const critHighVulns = filteredVulns.filter((v) => v.severity === 'Critical' || v.severity === 'High').length;
  const openRisks = filteredRisks.filter((r) => r.status === 'Open' || r.status === 'Mitigating').length;
  const criticalRisks = filteredRisks.filter((r) => r.level === 'Critical').length;
  const openIncidents = filteredIncidents.filter((i) => i.status !== 'Resolved' && i.status !== 'Closed').length;
  const resolvedIncidents = filteredIncidents.filter((i) => i.status === 'Resolved' || i.status === 'Closed').length;
  const pendingDocs = (workspace?.assessments ?? []).filter((d) => d.status === 'Pending' || d.status === 'Analysing').length;

  const totalTasks = (workspace?.tasks ?? []).length;
  const doneTasks = (workspace?.tasks ?? []).filter((t) => t.status === 'Completed' || t.status === 'Verified').length;
  const remediationPct = totalTasks > 0 ? Math.round((doneTasks / totalTasks) * 100) : 0;
  const overdueTasks = (workspace?.tasks ?? []).filter(
    (t) =>
      t.status !== 'Completed' &&
      t.status !== 'Verified' &&
      new Date(t.dueDate).getTime() < Date.now(),
  ).length;

  const applicableControls = (workspace?.controls ?? []).filter((c) => c.status !== 'Not Applicable');
  const implementedControls = applicableControls.filter((c) => c.status === 'Implemented').length;
  const compliancePct =
    applicableControls.length > 0 ? Math.round((implementedControls / applicableControls.length) * 100) : 0;

  // Deterministic posture derived strictly from live records
  const postureScore = useMemo(() => {
    const base = 100;
    const penalty =
      criticalRisks * 8 +
      filteredVulns.filter((v) => v.severity === 'Critical' && v.status !== 'Verified').length * 10 +
      openIncidents * 5 +
      overdueTasks * 4;
    const bonus = Math.round(compliancePct * 0.15);
    return Math.max(0, Math.min(100, base - penalty + bonus));
  }, [criticalRisks, filteredVulns, openIncidents, overdueTasks, compliancePct]);

  if (!hasPermission('dashboard', 'view')) {
    return <AccessDenied reason={explainPermission('dashboard', 'view').reason} />;
  }
  if (!workspace) return null;

  const vulnChartData = [
    { name: 'Critical', count: filteredVulns.filter((v) => v.severity === 'Critical').length },
    { name: 'High', count: filteredVulns.filter((v) => v.severity === 'High').length },
    { name: 'Medium', count: filteredVulns.filter((v) => v.severity === 'Medium').length },
    { name: 'Low', count: filteredVulns.filter((v) => v.severity === 'Low').length },
  ];

  const riskChartData = [
    { name: 'Critical', value: filteredRisks.filter((r) => r.level === 'Critical').length },
    { name: 'High', value: filteredRisks.filter((r) => r.level === 'High').length },
    { name: 'Medium', value: filteredRisks.filter((r) => r.level === 'Medium').length },
    { name: 'Low', value: filteredRisks.filter((r) => r.level === 'Low').length },
  ].filter((d) => d.value > 0);

  const complianceDomainData = ['Organisational', 'People', 'Physical', 'Technological'].map((dom) => {
    const list = workspace.controls.filter((c) => c.domain === dom && c.status !== 'Not Applicable');
    const done = list.filter((c) => c.status === 'Implemented').length;
    return { name: dom, percent: list.length ? Math.round((done / list.length) * 100) : 0 };
  });

  const kpis = [
    { label: 'Security Posture', value: `${postureScore}/100`, sub: 'Calculated from live risks & controls' },
    { label: 'Total Employees', value: String(workspace.employees.length), sub: `${workspace.employees.filter((e) => e.status === 'active').length} active` },
    { label: 'IT Assets', value: String(filteredAssets.length), sub: `${criticalAssets} critical` },
    { label: 'Vulnerabilities', value: String(filteredVulns.length), sub: `${critHighVulns} critical / high` },
    { label: 'Open Risks', value: String(openRisks), sub: `${criticalRisks} critical` },
    { label: 'Incidents', value: String(openIncidents), sub: `${resolvedIncidents} resolved` },
    { label: 'Pending Doc Reviews', value: String(pendingDocs), sub: `${workspace.assessments.length} total assessments` },
    { label: 'Remediation Rate', value: `${remediationPct}%`, sub: `${overdueTasks} overdue tasks` },
    { label: 'ISO 27001 Progress', value: `${compliancePct}%`, sub: `${implementedControls}/${applicableControls.length} controls` },
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title="Security Operations Dashboard"
        subtitle={`Live metrics aggregated from ${workspace.org.displayName} database records.`}
        actions={
          <>
            <select
              aria-label="Filter by department"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              className="px-3 py-2 rounded-md bg-[#0B1426] border border-[#2B3F5E] text-xs text-slate-200"
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
              ))}
            </select>
            <select
              aria-label="Filter by asset"
              value={assetFilter}
              onChange={(e) => setAssetFilter(e.target.value)}
              className="px-3 py-2 rounded-md bg-[#0B1426] border border-[#2B3F5E] text-xs text-slate-200"
            >
              <option value="All">All Assets</option>
              {workspace.assets.map((a) => (
                <option key={a.id} value={a.assetId}>{a.assetId} · {a.name}</option>
              ))}
            </select>
          </>
        }
      />

      {/* Metric Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {kpis.map((kpi) => (
          <div key={kpi.label} className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
            <div className="text-xs font-medium text-slate-400">{kpi.label}</div>
            <div className="mt-2 text-2xl font-bold text-white font-mono tabular-nums">{kpi.value}</div>
            <div className="mt-1 text-xs text-slate-500">{kpi.sub}</div>
          </div>
        ))}
      </div>

      {/* Charts Row 1 */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-4">Vulnerability Severity Distribution</h2>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={vulnChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2E48" />
                <XAxis dataKey="name" stroke="#94A3B8" fontSize={12} />
                <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={12} />
                <Tooltip contentStyle={{ backgroundColor: '#0B1426', border: '1px solid #2B3F5E', color: '#fff' }} />
                <Bar dataKey="count" fill="#2563EB" radius={[4, 4, 0, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-4">Risk Level Distribution</h2>
          <div className="h-64 flex items-center justify-center">
            {riskChartData.length === 0 ? (
              <p className="text-xs text-slate-500">No risk entries recorded for this filter.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={riskChartData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="48%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={2}
                    isAnimationActive={false}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {riskChartData.map((_, i) => (
                      <Cell key={i} fill={CHART_COLORS[i % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Legend wrapperStyle={{ fontSize: '11px', color: '#CBD5E1' }} />
                  <Tooltip contentStyle={{ backgroundColor: '#0B1426', border: '1px solid #2B3F5E', color: '#fff' }} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Charts Row 2 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-4">ISO 27001 Domain Progress (%)</h2>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={complianceDomainData} layout="vertical">
                <CartesianGrid strokeDasharray="3 3" stroke="#1E2E48" />
                <XAxis type="number" domain={[0, 100]} stroke="#94A3B8" fontSize={11} />
                <YAxis type="category" dataKey="name" width={92} stroke="#94A3B8" fontSize={11} />
                <Tooltip contentStyle={{ backgroundColor: '#0B1426', border: '1px solid #2B3F5E', color: '#fff' }} />
                <Bar dataKey="percent" fill="#06B6D4" radius={[0, 4, 4, 0]} isAnimationActive={false} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-4">Assets by Category</h2>
          <div className="h-56">
            {assetCatData.length === 0 ? (
              <p className="text-xs text-slate-500 pt-10 text-center">No assets recorded yet.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={assetCatData} margin={{ bottom: 10 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2E48" />
                  <XAxis dataKey="name" stroke="#94A3B8" fontSize={10} interval={0} />
                  <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} />
                  <Tooltip
                    formatter={(value) => [value, 'Assets']}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.fullName || ''}
                    contentStyle={{ backgroundColor: '#0B1426', border: '1px solid #2B3F5E', color: '#fff' }}
                  />
                  <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} isAnimationActive={false} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-4">Incident Discovery Timeline</h2>
          <div className="h-56">
            {incidentTrendData.length === 0 ? (
              <p className="text-xs text-slate-500 pt-10 text-center">No incidents recorded.</p>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={incidentTrendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1E2E48" />
                  <XAxis dataKey="date" stroke="#94A3B8" fontSize={10} />
                  <YAxis allowDecimals={false} stroke="#94A3B8" fontSize={11} />
                  <Tooltip contentStyle={{ backgroundColor: '#0B1426', border: '1px solid #2B3F5E', color: '#fff' }} />
                  <Line type="monotone" dataKey="count" stroke="#F59E0B" strokeWidth={2} isAnimationActive={false} />
                </LineChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Panels: Critical Alerts + Recent Activity + Quick Actions */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-3">Priority Alerts</h2>
          <div className="space-y-3 text-xs">
            {workspace.vulnerabilities.filter((v) => v.severity === 'Critical' && v.status !== 'Verified').slice(0, 3).map((v) => (
              <div key={v.id} className="pb-3 border-b border-[#1E2E48] last:border-b-0">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-slate-400">{v.vulnId}</span>
                  <SeverityText value={v.severity} />
                </div>
                <div className="text-slate-200 mt-1">{v.title}</div>
              </div>
            ))}
            {workspace.tasks.filter((t) => t.status !== 'Completed' && t.status !== 'Verified' && new Date(t.dueDate).getTime() < Date.now()).slice(0, 2).map((t) => (
              <div key={t.id} className="pb-3 border-b border-[#1E2E48] last:border-b-0">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-slate-400">{t.taskId}</span>
                  <span className="text-red-400 font-semibold">Overdue</span>
                </div>
                <div className="text-slate-200 mt-1">{t.title}</div>
              </div>
            ))}
            {workspace.vulnerabilities.length === 0 && workspace.tasks.length === 0 && (
              <p className="text-slate-500">No priority alerts active.</p>
            )}
          </div>
        </div>

        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-3">Recent Audit Activity</h2>
          <div className="space-y-3 text-xs">
            {workspace.auditLogs.slice(0, 5).map((log) => (
              <div key={log.id} className="pb-2.5 border-b border-[#1E2E48] last:border-b-0">
                <div className="text-slate-200 font-medium">{log.action.replace(/_/g, ' ')}</div>
                <div className="text-slate-400 mt-0.5 truncate">{log.resource}</div>
                <div className="text-slate-500 mt-0.5 font-mono">
                  {log.actorName} · {new Date(log.timestamp).toLocaleString()}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <h2 className="text-sm font-semibold text-white mb-3">Quick Actions</h2>
          <div className="grid grid-cols-1 gap-2.5 text-xs font-semibold">
            <Link to="/app/documents" className="px-4 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-white">
              Run Document Security Assessment
            </Link>
            <Link to="/app/assets" className="px-4 py-2.5 rounded-md border border-[#2B3F5E] hover:bg-[#152238] text-slate-200">
              Add IT Asset
            </Link>
            <Link to="/app/admin/import" className="px-4 py-2.5 rounded-md border border-[#2B3F5E] hover:bg-[#152238] text-slate-200">
              Bulk Import Employees / Inventory
            </Link>
            <Link to="/app/reports" className="px-4 py-2.5 rounded-md border border-[#2B3F5E] hover:bg-[#152238] text-slate-200">
              Generate PDF Security Report
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
