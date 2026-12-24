import React, { useState } from 'react';
import { Upload, FileDown, CheckCircle2, AlertCircle } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import { downloadDocumentAssessmentPdf } from '../lib/pdfGenerator';
import { checkPlanQuota } from '../lib/authPolicy';
import {
  PLAN_CATALOG,
  type AssessmentFinding,
  type DocumentAssessment,
  type DocumentCategory,
  type FindingReviewStatus,
} from '../types';
import { AccessDenied, EmptyState, PageHeader, SeverityText, StatusText } from '../components/WorkspaceUi';

const DOC_CATEGORIES: DocumentCategory[] = [
  'Security Policies',
  'System & Infrastructure',
  'Network Documentation',
  'Asset & Inventory',
  'Vulnerability & Scan Reports',
  'Audit Documents',
  'Access Control',
  'Incident Evidence',
  'Configuration Documentation',
  'Compliance Evidence',
  'Other',
];

export function DocumentAssessmentPage() {
  const { workspace, currentEmployee, hasPermission, explainPermission, updateWorkspace } = useWorkspace();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [category, setCategory] = useState<DocumentCategory>('Security Policies');
  const [purpose, setPurpose] = useState('');
  const [authorised, setAuthorised] = useState(false);
  const [analysing, setAnalysing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(workspace?.assessments[0]?.id ?? null);

  if (!hasPermission('documents', 'view')) {
    return <AccessDenied reason={explainPermission('documents', 'view').reason} />;
  }
  if (!workspace) return null;

  const canUpload = hasPermission('documents', 'create');
  const canDownload = hasPermission('documents', 'download');
  const active = workspace.assessments.find((a) => a.id === activeId) ?? workspace.assessments[0] ?? null;

  const handleAnalyze = async (e: React.FormEvent) => {
    e.preventDefault();
    setUploadError(null);
    if (!selectedFile) {
      setUploadError('Select a supported file (PDF, DOCX, XLSX, CSV, TXT, PNG, JPG, WEBP).');
      return;
    }
    if (!authorised) {
      setUploadError('Confirm you are authorised to upload and analyse this document.');
      return;
    }
    const quota = checkPlanQuota(
      PLAN_CATALOG[workspace.org.plan],
      'aiAssessments',
      workspace.org.aiAssessmentsUsedThisMonth,
      1,
    );
    if (!quota.allowed) {
      setUploadError(quota.reason || 'Monthly assessment limit reached.');
      return;
    }

    setAnalysing(true);
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('category', category);
      formData.append('purpose', purpose || 'Security policy and risk gap assessment');
      formData.append('authorised', String(authorised));

      const resp = await fetch('/api/ai/analyze-document', {
        method: 'POST',
        body: formData,
      });
      const data = (await resp.json()) as {
        error?: string;
        modelUsed?: string;
        malwareScanStatus?: DocumentAssessment['malwareScanStatus'];
        executiveSummary?: string;
        limitations?: string;
        findings?: Omit<AssessmentFinding, 'id' | 'findingId' | 'affectedDocument' | 'reviewStatus' | 'reviewerComments'>[];
      };

      if (!resp.ok) {
        setUploadError(data.error || 'Document analysis failed.');
        setAnalysing(false);
        return;
      }

      const assessmentId = `DSA-${301 + workspace.assessments.length}`;
      const recordId = `${workspace.org.id}-doc-${Date.now()}`;
      const findings: AssessmentFinding[] = (data.findings || []).map((f, idx) => ({
        id: `${recordId}-f-${idx + 1}`,
        findingId: `F-${301 + workspace.assessments.length}-${String(idx + 1).padStart(2, '0')}`,
        title: f.title,
        description: f.description,
        affectedDocument: selectedFile.name,
        locationRef: f.locationRef,
        evidenceText: f.evidenceText,
        severity: f.severity,
        businessImpact: f.businessImpact,
        likelihood: f.likelihood,
        recommendedAction: f.recommendedAction,
        suggestedDepartment: f.suggestedDepartment,
        suggestedPriority: f.suggestedPriority,
        confidence: f.confidence,
        uncertaintyNote: f.uncertaintyNote,
        complianceRef: f.complianceRef,
        factVsInterpretation: f.factVsInterpretation,
        reviewStatus: 'Open',
        reviewerComments: '',
      }));

      const newAssessment: DocumentAssessment = {
        id: recordId,
        orgId: workspace.org.id,
        assessmentId,
        fileName: selectedFile.name,
        fileType: selectedFile.type || 'application/octet-stream',
        fileSizeBytes: selectedFile.size,
        category,
        purpose: purpose || 'Security policy and risk gap assessment',
        authorisedConfirmed: true,
        malwareScanStatus: data.malwareScanStatus || 'Not Configured',
        uploadedBy: currentEmployee?.fullName || 'User',
        uploadedByEmail: currentEmployee?.email || workspace.org.ownerEmail,
        uploadedAt: new Date().toISOString(),
        status: 'Completed',
        modelUsed: data.modelUsed,
        executiveSummary: data.executiveSummary || '',
        limitations: data.limitations || '',
        findings,
        reviewerNotes: [],
      };

      updateWorkspace(
        (prev) => ({
          ...prev,
          org: {
            ...prev.org,
            aiAssessmentsUsedThisMonth: prev.org.aiAssessmentsUsedThisMonth + 1,
            storageUsedMb: Math.round((prev.org.storageUsedMb + selectedFile.size / 1048576) * 10) / 10,
          },
          assessments: [newAssessment, ...prev.assessments],
          notifications: [
            {
              id: `${prev.org.id}-notif-${Date.now()}`,
              orgId: prev.org.id,
              title: 'Document Assessment Completed',
              message: `${assessmentId} (${selectedFile.name}) completed with ${findings.length} potential findings.`,
              category: 'Assessment',
              read: false,
              createdAt: new Date().toISOString(),
              link: '/app/documents',
            },
            ...prev.notifications,
          ],
        }),
        { action: 'DOCUMENT_ASSESSMENT_COMPLETED', resource: `${assessmentId} (${selectedFile.name})`, newValue: `${findings.length} findings` },
      );

      setActiveId(recordId);
      setSelectedFile(null);
      setPurpose('');
      setAuthorised(false);
    } catch {
      setUploadError('Network error while contacting the backend AI analysis service.');
    } finally {
      setAnalysing(false);
    }
  };

  const updateFindingStatus = (assessmentId: string, findingId: string, reviewStatus: FindingReviewStatus) => {
    updateWorkspace(
      (prev) => ({
        ...prev,
        assessments: prev.assessments.map((a) =>
          a.id === assessmentId
            ? {
                ...a,
                findings: a.findings.map((f) => (f.id === findingId ? { ...f, reviewStatus } : f)),
              }
            : a,
        ),
      }),
      { action: 'FINDING_REVIEW_UPDATED', resource: `${findingId} -> ${reviewStatus}` },
    );
  };

  const convertToRemediation = (f: AssessmentFinding) => {
    const taskId = `REM-${401 + workspace.tasks.length}`;
    updateWorkspace(
      (prev) => ({
        ...prev,
        tasks: [
          {
            id: `${prev.org.id}-tsk-${Date.now()}`,
            orgId: prev.org.id,
            taskId,
            title: f.title,
            description: `${f.recommendedAction}\n\nSource Evidence (${f.locationRef}): ${f.evidenceText}`,
            sourceType: 'Document Assessment',
            sourceRef: f.findingId,
            priority: f.suggestedPriority,
            assignedTo: f.suggestedDepartment,
            department: f.suggestedDepartment,
            dueDate: new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10),
            status: 'To Do',
            completionNotes: '',
            history: [
              {
                date: new Date().toISOString().slice(0, 10),
                note: `Created from approved finding ${f.findingId}.`,
                actor: currentEmployee?.fullName || 'Reviewer',
              },
            ],
          },
          ...prev.tasks,
        ],
      }),
      { action: 'FINDING_CONVERTED_TO_TASK', resource: `${f.findingId} -> ${taskId}` },
    );
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Document Security Assessment"
        subtitle="Upload authorised work documents (PDF, DOCX, XLSX, CSV, TXT, images) for backend-only AI security review with direct evidence quotes and downloadable PDF reports."
      />

      {canUpload && (
        <form onSubmit={handleAnalyze} className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-4 text-xs">
          <h2 className="text-sm font-semibold text-white">Upload Document for Analysis</h2>
          {uploadError && (
            <div className="p-3 rounded border border-red-800 bg-red-950/40 text-red-200 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{uploadError}</span>
            </div>
          )}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <label className="md:col-span-1 border border-dashed border-[#2B3F5E] hover:border-blue-500 rounded-md p-4 flex flex-col items-center justify-center text-center cursor-pointer bg-[#060D1A]">
              <Upload className="w-5 h-5 text-cyan-400 mb-1.5" />
              <span className="text-white font-medium">{selectedFile ? selectedFile.name : 'Choose or Drop Document'}</span>
              <span className="text-[11px] text-slate-500 mt-1">PDF, DOCX, XLSX, CSV, TXT, PNG, JPG (max 12 MB)</span>
              <input
                type="file"
                accept=".pdf,.docx,.xlsx,.csv,.txt,.png,.jpg,.jpeg,.webp"
                className="hidden"
                onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
              />
            </label>

            <div className="md:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-slate-300 mb-1">Document Category</label>
                <select value={category} onChange={(e) => setCategory(e.target.value as DocumentCategory)} className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white">
                  {DOC_CATEGORIES.map((c) => <option key={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <label className="block text-slate-300 mb-1">Assessment Purpose</label>
                <input value={purpose} onChange={(e) => setPurpose(e.target.value)} placeholder="e.g. Check access-control gaps & ISO 27001 readiness" className="w-full px-3 py-2 rounded bg-[#060D1A] border border-[#2B3F5E] text-white" />
              </div>
              <label className="sm:col-span-2 flex items-start gap-2.5 text-slate-300">
                <input type="checkbox" checked={authorised} onChange={(e) => setAuthorised(e.target.checked)} className="mt-0.5" />
                <span>I confirm I am authorised to upload this document. Uploaded content is treated strictly as untrusted data and never executed.</span>
              </label>
              <div className="sm:col-span-2 flex justify-end">
                <button
                  type="submit"
                  disabled={analysing}
                  className="px-5 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-60 font-semibold text-white"
                >
                  {analysing ? 'Analysing Document via Gemini…' : 'Run Security Assessment'}
                </button>
              </div>
            </div>
          </div>
        </form>
      )}

      {/* History & Active Assessment */}
      {workspace.assessments.length === 0 ? (
        <EmptyState title="No document assessments yet" description="Upload a policy, scan report, or architecture document above to generate findings and a downloadable PDF report." />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-4 space-y-2">
            <h2 className="text-xs font-semibold text-slate-400 mb-2">Assessment History</h2>
            {workspace.assessments.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setActiveId(a.id)}
                className={`w-full text-left p-4 rounded-lg border transition-colors ${
                  active?.id === a.id
                    ? 'border-blue-500 bg-[#0F1A2E]'
                    : 'border-[#1E2E48] bg-[#0B1426] hover:bg-[#152238]/60'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-mono">
                  <span className="text-cyan-400">{a.assessmentId}</span>
                  <StatusText value={a.status} />
                </div>
                <div className="text-sm font-semibold text-white mt-1 truncate">{a.fileName}</div>
                <div className="text-[11px] text-slate-400 mt-1">
                  {a.category} · {a.findings.length} findings · {new Date(a.uploadedAt).toLocaleDateString()}
                </div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-8 space-y-5">
            {active && (
              <div className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#1E2E48]">
                  <div>
                    <div className="text-xs font-mono text-cyan-400">{active.assessmentId} · {active.category}</div>
                    <h2 className="text-xl font-bold text-white mt-1">{active.fileName}</h2>
                    <div className="text-xs text-slate-400 mt-1">
                      Uploaded by {active.uploadedBy} · Malware Scan: {active.malwareScanStatus} · Engine: {active.modelUsed || 'Backend AI'}
                    </div>
                  </div>
                  {canDownload && (
                    <button
                      type="button"
                      onClick={() =>
                        downloadDocumentAssessmentPdf(workspace, active, currentEmployee?.fullName || 'Reviewer')
                      }
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
                    >
                      <FileDown className="w-3.5 h-3.5" /> Download PDF Report
                    </button>
                  )}
                </div>

                <div className="text-sm text-slate-300 leading-relaxed">
                  <h3 className="text-xs font-semibold text-slate-400 mb-1.5">Executive Summary</h3>
                  <p>{active.executiveSummary}</p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-center text-xs">
                  {(['Critical', 'High', 'Medium', 'Low', 'Informational'] as const).map((sev) => (
                    <div key={sev} className="p-3 rounded border border-[#1E2E48] bg-[#060D1A]">
                      <div className="font-mono text-lg font-bold text-white tabular-nums">
                        {active.findings.filter((f) => f.severity === sev).length}
                      </div>
                      <SeverityText value={sev} />
                    </div>
                  ))}
                </div>

                <div className="space-y-4">
                  <h3 className="text-sm font-semibold text-white">Detailed Findings & Supporting Evidence</h3>
                  {active.findings.map((f) => (
                    <div key={f.id} className="p-4 rounded-md border border-[#1E2E48] bg-[#060D1A] space-y-3 text-xs">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span className="font-mono text-cyan-400">{f.findingId}</span>
                          <SeverityText value={f.severity} />
                          <span className="text-slate-400">· Confidence: {f.confidence}</span>
                        </div>
                        <select
                          aria-label={`Review status for ${f.findingId}`}
                          value={f.reviewStatus}
                          onChange={(e) => updateFindingStatus(active.id, f.id, e.target.value as FindingReviewStatus)}
                          className="px-2 py-1 rounded bg-[#0B1426] border border-[#2B3F5E] text-xs text-slate-200"
                        >
                          <option>Open</option>
                          <option>Confirmed</option>
                          <option>Under Review</option>
                          <option>Accepted Risk</option>
                          <option>False Positive</option>
                          <option>Resolved</option>
                        </select>
                      </div>
                      <h4 className="text-sm font-semibold text-white">{f.title}</h4>
                      <p className="text-slate-300 leading-relaxed">{f.description}</p>
                      <div className="p-3 rounded bg-[#0B1426] border border-[#1E2E48] text-slate-300">
                        <div className="text-[11px] font-mono text-slate-400 mb-1">Evidence · {f.locationRef}</div>
                        <p className="italic">{f.evidenceText}</p>
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[11px] text-slate-400">
                        <div><strong className="text-slate-200">Potential Impact:</strong> {f.businessImpact}</div>
                        <div><strong className="text-slate-200">Fact vs Interpretation:</strong> {f.factVsInterpretation}</div>
                        <div><strong className="text-slate-200">Recommended Action:</strong> {f.recommendedAction}</div>
                        <div><strong className="text-slate-200">Uncertainty:</strong> {f.uncertaintyNote}</div>
                      </div>
                      <div className="pt-2 border-t border-[#1E2E48] flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
                        <span>Ref: {f.complianceRef || 'General Security'} · Owner: {f.suggestedDepartment}</span>
                        <button
                          type="button"
                          onClick={() => convertToRemediation(f)}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded border border-blue-600/60 text-blue-300 hover:bg-blue-950/40 font-semibold"
                        >
                          <CheckCircle2 className="w-3 h-3" /> Convert to Remediation Task
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {active.limitations && (
                  <p className="text-[11px] text-slate-500 pt-3 border-t border-[#1E2E48]">
                    <strong>Limitations:</strong> {active.limitations}
                  </p>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
