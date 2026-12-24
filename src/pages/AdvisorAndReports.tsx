import React, { useState } from 'react';
import { Send, FileDown, CheckCircle2, AlertCircle } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import { downloadPlatformReportPdf } from '../lib/pdfGenerator';
import { checkPlanQuota } from '../lib/authPolicy';
import { PLAN_CATALOG, type AdvisorMessage, type ReportRecord } from '../types';
import { AccessDenied, EmptyState, PageHeader, SeverityText } from '../components/WorkspaceUi';

export function AdvisorPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!hasPermission('advisor', 'view')) {
    return <AccessDenied reason={explainPermission('advisor', 'view').reason} />;
  }
  if (!workspace) return null;

  const buildAuthorizedContext = () =>
    JSON.stringify(
      {
        organisation: workspace.org.displayName,
        assetCount: workspace.assets.length,
        vulnerabilities: workspace.vulnerabilities.slice(0, 20).map((v) => ({
          id: v.vulnId,
          cve: v.cveId,
          title: v.title,
          severity: v.severity,
          cvss: v.cvssScore,
          status: v.status,
        })),
        risks: workspace.risks.slice(0, 20).map((r) => ({
          id: r.riskId,
          title: r.title,
          score: r.score,
          level: r.level,
          status: r.status,
        })),
        incidents: workspace.incidents.slice(0, 15).map((i) => ({
          id: i.incidentId,
          title: i.title,
          severity: i.severity,
          status: i.status,
        })),
        overdueTasks: workspace.tasks.filter(
          (t) => t.status !== 'Completed' && t.status !== 'Verified' && new Date(t.dueDate).getTime() < Date.now(),
        ),
        complianceSummary: {
          total: workspace.controls.length,
          implemented: workspace.controls.filter((c) => c.status === 'Implemented').length,
          inProgress: workspace.controls.filter((c) => c.status === 'In Progress').length,
        },
      },
      null,
      2,
    );

  const askAdvisor = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    setError(null);
    setLoading(true);
    try {
      const resp = await fetch('/api/ai/advisor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: question.trim(), workspaceContext: buildAuthorizedContext() }),
      });
      const data = (await resp.json()) as {
        error?: string;
        answer?: string;
        finding?: string;
        explanation?: string;
        potentialImpact?: string;
        recommendedAction?: string;
        priority?: 'Critical' | 'High' | 'Medium' | 'Low';
        responsibleTeam?: string;
        suggestedTimeframe?: string;
        reference?: string;
        confidence?: 'High' | 'Medium' | 'Low';
      };

      if (!resp.ok) {
        setError(data.error || 'Advisor request failed.');
        setLoading(false);
        return;
      }

      const userMsg: AdvisorMessage = {
        id: `msg-u-${Date.now()}`,
        role: 'user',
        content: question.trim(),
        timestamp: new Date().toISOString(),
      };
      const aiMsg: AdvisorMessage = {
        id: `msg-a-${Date.now() + 1}`,
        role: 'assistant',
        content: data.answer || '',
        structured: data.finding
          ? {
              finding: data.finding,
              explanation: data.explanation || '',
              potentialImpact: data.potentialImpact || '',
              recommendedAction: data.recommendedAction || '',
              priority: data.priority || 'Medium',
              responsibleTeam: data.responsibleTeam || 'Security Operations',
              suggestedTimeframe: data.suggestedTimeframe || '14 days',
              reference: data.reference || 'Workspace records',
              confidence: data.confidence || 'Medium',
            }
          : undefined,
        timestamp: new Date().toISOString(),
      };
      updateWorkspace(
        (prev) => ({ ...prev, advisorMessages: [...prev.advisorMessages, userMsg, aiMsg] }),
        { action: 'AI_ADVISOR_QUERY', resource: question.trim().slice(0, 80) },
      );
      setQuestion('');
    } catch {
      setError('Unable to reach backend AI Security Advisor endpoint.');
    } finally {
      setLoading(false);
    }
  };

  const approveRecommendation = (msg: AdvisorMessage) => {
    if (!msg.structured) return;
    const taskId = `REM-${401 + workspace.tasks.length}`;
    updateWorkspace(
      (prev) => ({
        ...prev,
        tasks: [
          {
            id: `${prev.org.id}-tsk-${Date.now()}`,
            orgId: prev.org.id,
            taskId,
            title: msg.structured!.finding,
            description: msg.structured!.recommendedAction,
            sourceType: 'AI Recommendation',
            sourceRef: msg.structured!.reference,
            priority: msg.structured!.priority,
            assignedTo: msg.structured!.responsibleTeam,
            department: msg.structured!.responsibleTeam,
            dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
            status: 'To Do',
            completionNotes: '',
            history: [
              { date: new Date().toISOString().slice(0, 10), note: 'Human-approved from AI Security Advisor.', actor: currentEmployee?.fullName || 'Reviewer' },
            ],
          },
          ...prev.tasks,
        ],
      }),
      { action: 'AI_RECOMMENDATION_APPROVED', resource: taskId },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="AI Security Advisor"
        subtitle="Answers grounded strictly in your organisation's authorised records. Recommendations require human approval before creating remediation tasks."
      />

      {error && (
        <div className="p-3.5 rounded-md border border-red-800 bg-red-950/40 text-xs text-red-200 flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
          <span>{error}</span>
        </div>
      )}

      <div className="rounded-lg border border-[#1E2E48] bg-[#0B1426] p-5 space-y-4 min-h-[380px] flex flex-col">
        <div className="flex-1 space-y-4 overflow-y-auto max-h-[520px]">
          {workspace.advisorMessages.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400 space-y-3">
              <p>Ask about open vulnerabilities, overdue remediation patterns, ISO 27001 gaps, or executive posture summaries.</p>
              <div className="flex flex-wrap justify-center gap-2 text-xs">
                {[
                  'Summarise our highest-priority open risks and overdue tasks.',
                  'Draft an executive security posture briefing from current records.',
                  'Which compliance areas need immediate attention?',
                ].map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => setQuestion(prompt)}
                    className="px-3 py-1.5 rounded border border-[#2B3F5E] text-slate-300 hover:text-white hover:bg-[#152238]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            workspace.advisorMessages.map((msg) => (
              <div
                key={msg.id}
                className={`p-4 rounded-md border text-xs space-y-3 ${
                  msg.role === 'user'
                    ? 'border-blue-500/40 bg-blue-950/20 ml-auto max-w-2xl'
                    : 'border-[#1E2E48] bg-[#060D1A] max-w-3xl'
                }`}
              >
                <div className="text-[11px] font-mono text-slate-500">
                  {msg.role === 'user' ? 'You' : 'AI Security Advisor'} · {new Date(msg.timestamp).toLocaleTimeString()}
                </div>
                <p className="text-slate-200 leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                {msg.structured && (
                  <div className="p-3.5 rounded border border-[#1E2E48] bg-[#0B1426] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-white">{msg.structured.finding}</span>
                      <SeverityText value={msg.structured.priority} />
                    </div>
                    <p className="text-slate-400"><strong className="text-slate-200">Impact:</strong> {msg.structured.potentialImpact}</p>
                    <p className="text-slate-300"><strong className="text-slate-200">Action:</strong> {msg.structured.recommendedAction}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#1E2E48] text-[11px] text-slate-400">
                      <span>Team: {msg.structured.responsibleTeam} · Timeframe: {msg.structured.suggestedTimeframe} · Confidence: {msg.structured.confidence}</span>
                      <button
                        type="button"
                        onClick={() => approveRecommendation(msg)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-emerald-700/70 text-emerald-300 hover:bg-emerald-950/40 font-semibold"
                      >
                        <CheckCircle2 className="w-3 h-3" /> Approve as Task
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))
          )}
        </div>

        <form onSubmit={askAdvisor} className="pt-4 border-t border-[#1E2E48] flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder="Ask CyberShield Advisor using authorised records…"
            className="flex-1 px-3.5 py-2.5 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-xs font-semibold text-white"
          >
            <Send className="w-3.5 h-3.5" /> {loading ? 'Thinking…' : 'Ask'}
          </button>
        </form>
      </div>
    </div>
  );
}

export function ReportsPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [reportType, setReportType] = useState<ReportRecord['reportType']>('Organisation Security Posture');
  const [format, setFormat] = useState<ReportRecord['format']>('Executive');
  const [period, setPeriod] = useState('Q4 2026');
  const [error, setError] = useState<string | null>(null);

  if (!hasPermission('reports', 'view')) {
    return <AccessDenied reason={explainPermission('reports', 'view').reason} />;
  }
  if (!workspace) return null;

  const canCreate = hasPermission('reports', 'create');
  const canDownload = hasPermission('reports', 'download');

  const generateReport = () => {
    setError(null);
    const quota = checkPlanQuota(
      PLAN_CATALOG[workspace.org.plan],
      'reports',
      workspace.org.reportsGeneratedThisMonth,
      1,
    );
    if (!quota.allowed) {
      setError(quota.reason || 'Report limit reached.');
      return;
    }

    const report: ReportRecord = {
      id: `${workspace.org.id}-rep-${Date.now()}`,
      orgId: workspace.org.id,
      reportId: `RPT-${new Date().getFullYear()}-${String(workspace.reports.length + 1).padStart(3, '0')}`,
      title: `${format} ${reportType} (${period})`,
      reportType,
      format,
      generatedBy: currentEmployee?.fullName || 'User',
      generatedAt: new Date().toISOString(),
      period,
      confidentiality: format === 'Technical' ? 'Restricted' : 'Confidential',
    };

    updateWorkspace(
      (prev) => ({
        ...prev,
        org: { ...prev.org, reportsGeneratedThisMonth: prev.org.reportsGeneratedThisMonth + 1 },
        reports: [report, ...prev.reports],
      }),
      { action: 'REPORT_GENERATED', resource: `${report.reportId} (${report.reportType})` },
    );
    if (canDownload) {
      downloadPlatformReportPdf(workspace, report);
    }
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Security Assessment Reports"
        subtitle="Generate downloadable Executive and Technical PDF reports drawn directly from live workspace records."
      />

      {canCreate && (
        <div className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-4 text-xs">
          {error && <div className="p-3 rounded border border-red-800 bg-red-950/40 text-red-200">{error}</div>}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2">
              <label className="block text-slate-300 mb-1">Report Type</label>
              <select value={reportType} onChange={(e) => setReportType(e.target.value as ReportRecord['reportType'])} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Organisation Security Posture</option>
                <option>Document Security Assessment</option>
                <option>Vulnerability Assessment</option>
                <option>Risk Assessment</option>
                <option>Incident Assessment</option>
                <option>ISO 27001 Compliance</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Format</label>
              <select value={format} onChange={(e) => setFormat(e.target.value as ReportRecord['format'])} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                <option>Executive</option>
                <option>Technical</option>
              </select>
            </div>
            <div>
              <label className="block text-slate-300 mb-1">Assessment Period</label>
              <input value={period} onChange={(e) => setPeriod(e.target.value)} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
            </div>
          </div>
          <div className="flex justify-end">
            <button type="button" onClick={generateReport} className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 font-semibold text-white">
              <FileDown className="w-4 h-4" /> Generate & Download PDF
            </button>
          </div>
        </div>
      )}

      {workspace.reports.length === 0 ? (
        <EmptyState title="No reports generated" description="Use the generator above to build Executive or Technical PDF reports from your database records." />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">Report ID</th>
                <th className="py-3 px-4 font-semibold">Title</th>
                <th className="py-3 px-4 font-semibold">Format</th>
                <th className="py-3 px-4 font-semibold">Period</th>
                <th className="py-3 px-4 font-semibold">Generated By</th>
                <th className="py-3 px-4 font-semibold text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E48]">
              {workspace.reports.map((r) => (
                <tr key={r.id} className="hover:bg-[#152238]/60">
                  <td className="py-3 px-4 font-mono text-cyan-400">{r.reportId}</td>
                  <td className="py-3 px-4 text-white font-medium">{r.title}</td>
                  <td className="py-3 px-4 text-slate-300">{r.format}</td>
                  <td className="py-3 px-4 text-slate-400">{r.period}</td>
                  <td className="py-3 px-4 text-slate-400">{r.generatedBy}</td>
                  <td className="py-3 px-4 text-right">
                    {canDownload && (
                      <button type="button" onClick={() => downloadPlatformReportPdf(workspace, r)} className="text-blue-400 hover:underline font-medium">
                        Download
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export function NotificationsPage() {
  const { workspace, updateWorkspace } = useWorkspace();
  if (!workspace) return null;

  const markAllRead = () =>
    updateWorkspace((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="Notification Centre"
        subtitle="In-app alerts for invitations, permission changes, document assessments, deadlines, and incidents. Email delivery requires configured SMTP credentials."
        actions={
          <button type="button" onClick={markAllRead} className="px-4 py-2 rounded-md border border-[#2B3F5E] text-xs font-semibold text-slate-200 hover:bg-[#152238]">
            Mark All Read
          </button>
        }
      />

      {workspace.notifications.length === 0 ? (
        <EmptyState title="No notifications" description="You are all caught up." />
      ) : (
        <div className="rounded-lg border border-[#1E2E48] bg-[#0B1426] divide-y divide-[#1E2E48]">
          {workspace.notifications.map((n) => (
            <div key={n.id} className={`p-4 flex items-start justify-between gap-4 text-xs ${n.read ? 'opacity-70' : ''}`}>
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-white">{n.title}</span>
                  <span className="text-slate-500">· {n.category}</span>
                  {!n.read && <span className="text-cyan-400 font-semibold">· New</span>}
                </div>
                <p className="text-slate-300 mt-1">{n.message}</p>
                <div className="text-[11px] font-mono text-slate-500 mt-1">{new Date(n.createdAt).toLocaleString()}</div>
              </div>
              {!n.read && (
                <button
                  type="button"
                  onClick={() =>
                    updateWorkspace((prev) => ({
                      ...prev,
                      notifications: prev.notifications.map((item) =>
                        item.id === n.id ? { ...item, read: true } : item,
                      ),
                    }))
                  }
                  className="text-cyan-400 hover:underline whitespace-nowrap"
                >
                  Mark Read
                </button>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
