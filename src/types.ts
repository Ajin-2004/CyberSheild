export type PlanId = 'trial' | 'professional' | 'enterprise';

export interface PlanLimits {
  id: PlanId;
  name: string;
  targetAudience: string;
  priceMonthly: number;
  priceCurrency: string;
  maxEmployees: number;
  maxAssets: number;
  maxStorageMb: number;
  maxAiAssessmentsPerMonth: number;
  maxReportsPerMonth: number;
  features: string[];
}

export const PLAN_CATALOG: Record<PlanId, PlanLimits> = {
  trial: {
    id: 'trial',
    name: 'Free Trial',
    targetAudience: 'For small teams evaluating CyberShield',
    priceMonthly: 0,
    priceCurrency: 'USD',
    maxEmployees: 25,
    maxAssets: 100,
    maxStorageMb: 250,
    maxAiAssessmentsPerMonth: 10,
    maxReportsPerMonth: 10,
    features: [
      'Up to 25 employee seats',
      'Up to 100 tracked IT assets',
      '250 MB encrypted document storage',
      '10 AI document assessments per month',
      'ISO 27001:2022 control tracking',
      'CSV & Excel bulk imports',
    ],
  },
  professional: {
    id: 'professional',
    name: 'Professional',
    targetAudience: 'For scaling security & IT teams',
    priceMonthly: 299,
    priceCurrency: 'USD',
    maxEmployees: 250,
    maxAssets: 2000,
    maxStorageMb: 5120,
    maxAiAssessmentsPerMonth: 150,
    maxReportsPerMonth: 200,
    features: [
      'Up to 250 employee seats',
      'Up to 2,000 tracked IT assets',
      '5 GB document storage',
      '150 AI document assessments per month',
      'Custom roles & individual permission overrides',
      'Executive & Technical PDF reports',
      'NVD CVE & OWASP ZAP imports',
    ],
  },
  enterprise: {
    id: 'enterprise',
    name: 'Enterprise',
    targetAudience: 'For regulated multi-department organisations',
    priceMonthly: 899,
    priceCurrency: 'USD',
    maxEmployees: 2500,
    maxAssets: 25000,
    maxStorageMb: 51200,
    maxAiAssessmentsPerMonth: 1500,
    maxReportsPerMonth: 2000,
    features: [
      'Up to 2,500 employee seats',
      'Up to 25,000 tracked IT assets',
      '50 GB document storage',
      '1,500 AI document assessments per month',
      'Full ISO 27001 audit evidence vault',
      'Dedicated integration hooks & SLA guidance',
      'Append-only compliance audit trail',
    ],
  },
};

export type PermissionModule =
  | 'dashboard'
  | 'employees'
  | 'roles'
  | 'assets'
  | 'vulnerabilities'
  | 'risks'
  | 'incidents'
  | 'documents'
  | 'compliance'
  | 'advisor'
  | 'remediation'
  | 'reports'
  | 'notifications'
  | 'settings'
  | 'integrations'
  | 'auditLogs';

export type PermissionAction =
  | 'view'
  | 'create'
  | 'edit'
  | 'delete'
  | 'import'
  | 'export'
  | 'assign'
  | 'approve'
  | 'download'
  | 'manage';

export type PermissionKey = `${PermissionModule}:${PermissionAction}`;

export const ALL_MODULES: { id: PermissionModule; label: string }[] = [
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'employees', label: 'Employees' },
  { id: 'roles', label: 'Roles & Permissions' },
  { id: 'assets', label: 'Assets & Inventory' },
  { id: 'vulnerabilities', label: 'Vulnerabilities' },
  { id: 'risks', label: 'Risk Assessments' },
  { id: 'incidents', label: 'Incidents' },
  { id: 'documents', label: 'Document Assessments' },
  { id: 'compliance', label: 'Compliance' },
  { id: 'advisor', label: 'AI Security Advisor' },
  { id: 'remediation', label: 'Remediation' },
  { id: 'reports', label: 'Reports' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'settings', label: 'Company Settings' },
  { id: 'integrations', label: 'Integrations' },
  { id: 'auditLogs', label: 'Audit Logs' },
];

export const ALL_ACTIONS: { id: PermissionAction; label: string }[] = [
  { id: 'view', label: 'View' },
  { id: 'create', label: 'Create' },
  { id: 'edit', label: 'Edit' },
  { id: 'delete', label: 'Delete' },
  { id: 'import', label: 'Import' },
  { id: 'export', label: 'Export' },
  { id: 'assign', label: 'Assign' },
  { id: 'approve', label: 'Approve' },
  { id: 'download', label: 'Download' },
  { id: 'manage', label: 'Manage' },
];

export interface RoleRecord {
  id: string;
  orgId: string;
  name: string;
  description: string;
  isSystem: boolean;
  isActive: boolean;
  permissions: Partial<Record<PermissionModule, PermissionAction[]>>;
  createdAt: string;
}

export interface UserPermissionOverride {
  id: string;
  orgId: string;
  employeeId: string;
  module: PermissionModule;
  action: PermissionAction;
  effect: 'grant' | 'deny';
  reason: string;
  expiresAt?: string | null;
  departmentScope?: string | null;
  resourceScope?: string | null;
  createdBy: string;
  createdAt: string;
}

export type AccountStatus = 'active' | 'invited' | 'suspended' | 'deactivated';

export interface Organisation {
  id: string;
  legalName: string;
  displayName: string;
  email: string;
  website: string;
  industry: string;
  companySize: string;
  country: string;
  state: string;
  city: string;
  address: string;
  contactNumber: string;
  logoUrl?: string;
  description: string;
  ownerUid: string;
  ownerEmail: string;
  plan: PlanId;
  status: 'active' | 'suspended';
  securityObjectives: string[];
  onboardingCompleted: boolean;
  restrictedModules: PermissionModule[];
  aiAssessmentsUsedThisMonth: number;
  reportsGeneratedThisMonth: number;
  storageUsedMb: number;
  renewalDate: string;
  createdAt: string;
  updatedAt: string;
}

export interface Employee {
  id: string;
  orgId: string;
  uid?: string | null;
  employeeId: string;
  fullName: string;
  email: string;
  username: string;
  department: string;
  designation: string;
  managerId?: string;
  roleId: string;
  contactNumber: string;
  joiningDate: string;
  status: AccountStatus;
  lastLoginAt?: string | null;
  isOwner?: boolean;
  createdAt: string;
}

export interface Invitation {
  id: string;
  orgId: string;
  employeeRecordId: string;
  email: string;
  roleId: string;
  tokenHash: string;
  expiresAt: string;
  status: 'pending' | 'accepted' | 'revoked' | 'expired';
  invitedBy: string;
  createdAt: string;
}

export type AssetCategory =
  | 'Laptop'
  | 'Desktop'
  | 'Server'
  | 'Database'
  | 'Application'
  | 'Cloud Infrastructure'
  | 'Network Device'
  | 'Firewall'
  | 'Storage'
  | 'Mobile Device';

export type Criticality = 'Low' | 'Medium' | 'High' | 'Critical';

export interface Asset {
  id: string;
  orgId: string;
  assetId: string;
  name: string;
  category: AssetCategory;
  description: string;
  ownerEmployeeId: string;
  department: string;
  ipAddress: string;
  operatingSystem: string;
  techVersion: string;
  environment: 'Production' | 'Staging' | 'Development' | 'Internal';
  location: string;
  criticality: Criticality;
  registrationDate: string;
  status: 'Active' | 'Maintenance' | 'Retired' | 'Archived';
  history: { date: string; note: string; actor: string }[];
}

export type Severity = 'Critical' | 'High' | 'Medium' | 'Low' | 'Informational';

export interface Vulnerability {
  id: string;
  orgId: string;
  vulnId: string;
  cveId: string;
  title: string;
  description: string;
  affectedProduct: string;
  affectedVersion: string;
  assetId: string;
  cvssScore?: number | null;
  cvssVersion?: string | null;
  zapRiskRating?: 'High' | 'Medium' | 'Low' | 'Informational' | null;
  internalRiskScore?: number | null;
  severity: Severity;
  detectionSource: 'Manual' | 'NVD Lookup' | 'OWASP ZAP' | 'Document Assessment';
  discoveryDate: string;
  assignedOwner: string;
  remediationRecommendation: string;
  status: 'Open' | 'In Remediation' | 'Verified' | 'Accepted Risk' | 'False Positive';
  linkedRiskId?: string;
}

export type RiskLevel = 'Low' | 'Medium' | 'High' | 'Critical';

export interface Risk {
  id: string;
  orgId: string;
  riskId: string;
  title: string;
  description: string;
  category: string;
  assetId?: string;
  likelihood: number; // 1-5
  impact: number; // 1-5
  assetCriticality: number; // 1-5
  score: number; // 0-100 deterministic formula
  level: RiskLevel;
  residualScore?: number;
  owner: string;
  department: string;
  mitigationPlan: string;
  reviewDate: string;
  status: 'Open' | 'Mitigating' | 'Accepted' | 'Closed';
  sourceRef?: string;
  history: { date: string; score: number; level: RiskLevel; note: string; actor: string }[];
}

export type IncidentStatus =
  | 'Reported'
  | 'Under Investigation'
  | 'Containment'
  | 'Remediation'
  | 'Resolved'
  | 'Closed';

export type IncidentCategory =
  | 'Phishing'
  | 'Malware'
  | 'Ransomware'
  | 'Suspicious Login'
  | 'Unauthorised Access'
  | 'Data Exposure'
  | 'System Compromise'
  | 'Insider Threat'
  | 'Other';

export interface Incident {
  id: string;
  orgId: string;
  incidentId: string;
  title: string;
  description: string;
  category: IncidentCategory;
  severity: 'Critical' | 'High' | 'Medium' | 'Low';
  classification: 'Suspected Alert' | 'Confirmed Incident';
  reportedBy: string;
  investigator: string;
  affectedAssetIds: string[];
  discoveryDate: string;
  resolutionDate?: string;
  status: IncidentStatus;
  rootCause: string;
  correctiveActions: string;
  notes: { date: string; author: string; text: string }[];
}

export type DocumentCategory =
  | 'Security Policies'
  | 'System & Infrastructure'
  | 'Network Documentation'
  | 'Asset & Inventory'
  | 'Vulnerability & Scan Reports'
  | 'Audit Documents'
  | 'Access Control'
  | 'Incident Evidence'
  | 'Configuration Documentation'
  | 'Compliance Evidence'
  | 'Other';

export type FindingReviewStatus =
  | 'Open'
  | 'Confirmed'
  | 'False Positive'
  | 'Accepted Risk'
  | 'Under Review'
  | 'Resolved';

export interface AssessmentFinding {
  id: string;
  findingId: string;
  title: string;
  description: string;
  affectedDocument: string;
  locationRef: string;
  evidenceText: string;
  severity: Severity;
  businessImpact: string;
  likelihood: string;
  recommendedAction: string;
  suggestedDepartment: string;
  suggestedPriority: 'Critical' | 'High' | 'Medium' | 'Low';
  confidence: 'High' | 'Medium' | 'Low';
  uncertaintyNote: string;
  complianceRef: string;
  factVsInterpretation: string;
  reviewStatus: FindingReviewStatus;
  reviewerComments: string;
}

export interface DocumentAssessment {
  id: string;
  orgId: string;
  assessmentId: string;
  fileName: string;
  fileType: string;
  fileSizeBytes: number;
  category: DocumentCategory;
  purpose: string;
  authorisedConfirmed: boolean;
  malwareScanStatus: 'Not Configured' | 'Clean' | 'Pending';
  uploadedBy: string;
  uploadedByEmail: string;
  uploadedAt: string;
  status: 'Pending' | 'Analysing' | 'Completed' | 'Failed';
  modelUsed?: string;
  executiveSummary: string;
  limitations: string;
  findings: AssessmentFinding[];
  errorMessage?: string;
  reviewerNotes: { date: string; author: string; text: string }[];
}

export type ComplianceDomain = 'Organisational' | 'People' | 'Physical' | 'Technological';

export interface ComplianceControl {
  id: string;
  orgId: string;
  controlRef: string;
  title: string;
  domain: ComplianceDomain;
  summary: string;
  owner: string;
  status: 'Not Started' | 'In Progress' | 'Implemented' | 'Not Applicable';
  evidenceNotes: string;
  linkedRiskIds: string[];
  reviewDate: string;
  comments: string;
}

export type RemediationStatus = 'To Do' | 'In Progress' | 'Blocked' | 'Completed' | 'Verified';

export interface RemediationTask {
  id: string;
  orgId: string;
  taskId: string;
  title: string;
  description: string;
  sourceType: 'Vulnerability' | 'Risk' | 'Incident' | 'Document Assessment' | 'Compliance Gap' | 'AI Recommendation' | 'Manual';
  sourceRef: string;
  priority: 'Critical' | 'High' | 'Medium' | 'Low';
  assignedTo: string;
  department: string;
  dueDate: string;
  status: RemediationStatus;
  completionNotes: string;
  verifiedBy?: string;
  verifiedAt?: string;
  history: { date: string; note: string; actor: string }[];
}

export interface ReportRecord {
  id: string;
  orgId: string;
  reportId: string;
  title: string;
  reportType:
    | 'Document Security Assessment'
    | 'Vulnerability Assessment'
    | 'Risk Assessment'
    | 'Incident Assessment'
    | 'ISO 27001 Compliance'
    | 'Organisation Security Posture';
  format: 'Executive' | 'Technical' | 'Document Assessment PDF';
  generatedBy: string;
  generatedAt: string;
  period: string;
  sourceRef?: string;
  confidentiality: 'Confidential' | 'Internal' | 'Restricted';
}

export interface ImportJobRecord {
  id: string;
  orgId: string;
  type: 'employees' | 'inventory';
  fileName: string;
  importedBy: string;
  importedAt: string;
  totalRows: number;
  importedRows: number;
  skippedRows: number;
  duplicateRows: number;
  failedRows: number;
  errors: { row: number; field: string; message: string }[];
}

export interface NotificationItem {
  id: string;
  orgId: string;
  title: string;
  message: string;
  category:
    | 'Invitation'
    | 'Permissions'
    | 'Assessment'
    | 'Critical Finding'
    | 'Task'
    | 'Incident'
    | 'Compliance'
    | 'Alert';
  read: boolean;
  createdAt: string;
  link?: string;
}

export interface AuditLogEntry {
  id: string;
  orgId: string;
  actorEmail: string;
  actorName: string;
  action: string;
  resource: string;
  previousValue?: string;
  newValue?: string;
  timestamp: string;
}

export interface AdvisorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  structured?: {
    finding: string;
    explanation: string;
    potentialImpact: string;
    recommendedAction: string;
    priority: 'Critical' | 'High' | 'Medium' | 'Low';
    responsibleTeam: string;
    suggestedTimeframe: string;
    reference: string;
    confidence: 'High' | 'Medium' | 'Low';
  };
  timestamp: string;
}

export interface IntegrationConfig {
  id: string;
  name: string;
  category: 'AI' | 'Threat Intelligence' | 'Email' | 'Security Scanning' | 'Payments' | 'Auth';
  configured: boolean;
  statusLabel: string;
  description: string;
  envKeys: string[];
}

export interface WorkspaceState {
  org: Organisation;
  roles: RoleRecord[];
  employees: Employee[];
  overrides: UserPermissionOverride[];
  invitations: Invitation[];
  assets: Asset[];
  vulnerabilities: Vulnerability[];
  risks: Risk[];
  incidents: Incident[];
  assessments: DocumentAssessment[];
  controls: ComplianceControl[];
  tasks: RemediationTask[];
  reports: ReportRecord[];
  importJobs: ImportJobRecord[];
  notifications: NotificationItem[];
  auditLogs: AuditLogEntry[];
  advisorMessages: AdvisorMessage[];
}
