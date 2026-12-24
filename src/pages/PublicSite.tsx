import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, FileSearch, KeyRound, ShieldCheck, FileSpreadsheet, Activity, ClipboardCheck } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { PLAN_CATALOG } from '../types';

const HERO_IMG = '/src/assets/images/hero_security_center_1798119580219.jpg';
const ARCH_IMG = '/src/assets/images/features_architecture_1798119580698.jpg';
const TEAM_IMG = '/src/assets/images/about_team_room_1798119581460.jpg';

export function HomePage() {
  return (
    <PublicLayout>
      {/* Hero */}
      <section className="max-w-7xl mx-auto px-6 py-16 lg:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center">
          <p className="text-xs font-semibold text-cyan-400 tracking-wide">
            Identify · Assess · Prioritise · Protect
          </p>
          <h1 className="mt-4 text-4xl lg:text-5xl font-bold text-white leading-[1.1] tracking-tight">
            Centralised enterprise cybersecurity governance without guesswork.
          </h1>
          <p className="mt-5 text-base text-slate-300 leading-relaxed max-w-xl">
            Manage IT assets, vulnerabilities, deterministic risks, security incidents, ISO/IEC 27001:2022 controls,
            bulk Excel imports, and evidence-backed AI document assessments in strictly isolated company workspaces.
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link
              to="/register"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white transition-colors"
            >
              Register Company
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/login"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md border border-[#2B3F5E] hover:border-slate-400 text-sm font-semibold text-slate-200 transition-colors"
            >
              Sign In or Explore Demo
            </Link>
          </div>
          <p className="mt-6 text-xs text-slate-400">
            Exact work-email verification · Individual permission overrides · Immutable audit logs
          </p>
        </div>

        <div className="lg:col-span-6 rounded-lg overflow-hidden border border-[#1E2E48] bg-[#0B1426] min-h-[320px]">
          <img
            src={HERO_IMG}
            alt="CyberShield modern enterprise security operations center interior"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </section>

      {/* Key Operational Pillars */}
      <section className="border-t border-[#1E2E48] bg-[#0B1426]">
        <div className="max-w-7xl mx-auto px-6 py-20">
          <div className="max-w-2xl">
            <h2 className="text-3xl font-bold text-white tracking-tight">
              Built for real security operations, audits, and compliance teams.
            </h2>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              Every module connects directly to persistent records, permission checks, and downloadable reports.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-12">
            {[
              {
                icon: FileSearch,
                title: '01. Document Security Assessment',
                desc: 'Upload policies, scan exports, configs, or PDFs. Server-side AI extracts potential gaps with direct source quotes, severity, and uncertainty indicators.',
              },
              {
                icon: KeyRound,
                title: '02. Exact-Match Access & RBAC',
                desc: 'Zero domain-only auto-joins. Administrators invite exact work emails, assign usernames, manage 10 roles, and set individual grants or denies with expiry dates.',
              },
              {
                icon: FileSpreadsheet,
                title: '03. Excel Employee & Asset Imports',
                desc: 'Download formatted templates, upload CSV or XLSX files, map columns, inspect valid versus invalid rows, confirm atomic imports, and export row-level error sheets.',
              },
              {
                icon: Activity,
                title: '04. Deterministic Risk Engine',
                desc: 'Scores every risk transparently using likelihood, impact, and asset criticality weights with live heatmaps, mitigation ownership, and residual risk tracking.',
              },
              {
                icon: ShieldCheck,
                title: '05. Vulnerability & Incident Lifecycles',
                desc: 'Separates CVSS scores, OWASP ZAP ratings, and internal scores. Supports real NIST NVD CVE lookups and full containment-to-closure incident records.',
              },
              {
                icon: ClipboardCheck,
                title: '06. ISO 27001 Tracking & PDF Reports',
                desc: 'Organises Annex A controls across Organisational, People, Physical, and Technological domains with gap analysis and executive or technical PDF reports.',
              },
            ].map((item) => (
              <div key={item.title} className="pt-5 border-t border-[#1E2E48]">
                <item.icon className="w-5 h-5 text-cyan-400 mb-3" />
                <h3 className="text-base font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm text-slate-400 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Architecture Highlight */}
      <section className="max-w-7xl mx-auto px-6 py-20 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6 rounded-lg overflow-hidden border border-[#1E2E48] bg-[#0B1426]">
          <img
            src={ARCH_IMG}
            alt="Precision layered security architecture plates"
            referrerPolicy="no-referrer"
            className="w-full h-80 object-cover"
          />
        </div>
        <div className="lg:col-span-6">
          <h2 className="text-3xl font-bold text-white tracking-tight">
            Strict tenant isolation from sign-in to report export.
          </h2>
          <p className="mt-4 text-sm text-slate-300 leading-relaxed">
            Each registered company receives an independent workspace identifier, role hierarchy, audit log stream, and
            data boundary. Security rules enforce membership and email verification outside the browser interface.
          </p>
          <div className="mt-6 grid grid-cols-2 gap-6 pt-6 border-t border-[#1E2E48] text-sm">
            <div>
              <div className="font-mono font-semibold text-white tabular-nums">10 Default Roles</div>
              <div className="text-xs text-slate-400 mt-1">Plus custom roles and individual overrides</div>
            </div>
            <div>
              <div className="font-mono font-semibold text-white tabular-nums">16 Modules</div>
              <div className="text-xs text-slate-400 mt-1">Controlled across 10 granular actions</div>
            </div>
            <div>
              <div className="font-mono font-semibold text-white tabular-nums">PDF + XLSX</div>
              <div className="text-xs text-slate-400 mt-1">Real report generation and bulk parsing</div>
            </div>
            <div>
              <div className="font-mono font-semibold text-white tabular-nums">Append-Only Logs</div>
              <div className="text-xs text-slate-400 mt-1">Protected from edit or deletion</div>
            </div>
          </div>
          <div className="mt-8">
            <Link to="/security" className="text-sm font-semibold text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1.5">
              Review our security architecture
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </PublicLayout>
  );
}

export function FeaturesPage() {
  const modules = [
    ['Asset & Inventory Management', 'Track laptops, servers, databases, firewalls, cloud infrastructure, and mobile devices with linked risks, vulnerabilities, incidents, and Excel bulk imports.'],
    ['Vulnerability Management', 'Log manual findings, query the live NIST NVD CVE 2.0 API, import OWASP ZAP summaries, and keep CVSS, ZAP, and internal scores clearly separated.'],
    ['Risk Assessment Engine', 'Calculate reproducible risk scores using Likelihood (30%), Impact (40%), and Asset Criticality (30%) with 5x5 heatmaps and residual risk tracking.'],
    ['Security Incident Management', 'Manage phishing, malware, ransomware, suspicious login, and data exposure incidents from Reported through Containment, Remediation, and Closure.'],
    ['Document Security Assessment', 'Upload PDF, DOCX, XLSX, CSV, TXT, or images. Confirm upload authorisation, extract content safely on the server, and generate downloadable PDF findings reports.'],
    ['ISO/IEC 27001:2022 Compliance', 'Track Organisational, People, Physical, and Technological controls with owners, evidence notes, review schedules, and gap percentages.'],
    ['AI Security Advisor', 'Ask grounded questions over authorised workspace records to summarise risks, explain vulnerabilities, and draft remediation priorities with human approval.'],
    ['Remediation Tracker', 'Switch between list and Kanban views across To Do, In Progress, Blocked, Completed, and Verified states. Completion never closes a vulnerability without verification.'],
    ['Professional Reports', 'Preview, generate, and download Executive, Technical, and Document Security Assessment PDF reports drawn straight from live database records.'],
    ['Employee & RBAC Administration', 'Invite employees by exact email, assign usernames, manage 10 roles, and layer explicit individual grants, denials, and expiry dates.'],
  ];

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-white tracking-tight">Platform Capabilities</h1>
        <p className="mt-3 text-base text-slate-400 max-w-2xl">
          Every module shares a single tenant-isolated data model, consistent permission matrix, and append-only audit log.
        </p>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {modules.map(([title, desc]) => (
            <div key={title} className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
              <h2 className="text-lg font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{desc}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

export function SolutionsPage() {
  const solutions = [
    {
      role: 'Security & SOC Teams',
      focus: 'Vulnerability triage, incident containment, NVD CVE enrichment, and verified remediation workflows.',
      metrics: 'Track CVSS vs. internal priority, response lifecycle, and overdue task escalation.',
    },
    {
      role: 'IT Infrastructure Teams',
      focus: 'Centralised asset ownership, bulk Excel inventory reconciliation, and patching ownership.',
      metrics: 'Map every server, database, and firewall to a named owner and criticality tier.',
    },
    {
      role: 'GRC & Compliance Leaders',
      focus: 'ISO/IEC 27001:2022 Annex A control tracking, policy document reviews, and audit evidence packages.',
      metrics: 'Generate Executive and Technical PDF reports straight from verified records.',
    },
    {
      role: 'Growing SMEs & Executives',
      focus: 'Rapid multi-user workspace setup with guided onboarding, clear risk heatmaps, and zero spreadsheet sprawl.',
      metrics: 'Single pane for security posture, employee adoption, and board-ready summaries.',
    },
  ];
  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-white tracking-tight">Solutions by Team</h1>
        <p className="mt-3 text-base text-slate-400 max-w-2xl">
          Tailored role permissions ensure every stakeholder views the metrics and workflows relevant to their mandate.
        </p>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-8">
          {solutions.map((s) => (
            <div key={s.role} className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
              <h2 className="text-xl font-semibold text-white">{s.role}</h2>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">{s.focus}</p>
              <p className="mt-3 text-xs text-cyan-400">{s.metrics}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

export function PricingPage() {
  const plans = [PLAN_CATALOG.trial, PLAN_CATALOG.professional, PLAN_CATALOG.enterprise];
  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-white tracking-tight">Transparent SaaS Plans</h1>
        <p className="mt-3 text-base text-slate-400 max-w-2xl">
          Plan limits for seats, assets, storage, AI assessments, and reports are enforced consistently inside the platform.
        </p>
        <div className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6">
          {plans.map((plan) => (
            <div
              key={plan.id}
              className={`p-7 rounded-lg border flex flex-col ${
                plan.id === 'professional'
                  ? 'border-blue-500 bg-[#0F1A2E]'
                  : 'border-[#1E2E48] bg-[#0B1426]'
              }`}
            >
              <h2 className="text-xl font-bold text-white">{plan.name}</h2>
              <p className="mt-1 text-xs text-slate-400">{plan.targetAudience}</p>
              <div className="mt-6 flex items-baseline gap-1 font-mono tabular-nums">
                <span className="text-3xl font-bold text-white">${plan.priceMonthly}</span>
                <span className="text-xs text-slate-400">/ month</span>
              </div>
              <ul className="mt-6 space-y-2.5 flex-1 text-sm text-slate-300">
                {plan.features.map((feat) => (
                  <li key={feat} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
              <Link
                to="/register"
                className={`mt-8 w-full text-center py-2.5 px-4 rounded-md text-sm font-semibold transition-colors ${
                  plan.id === 'professional'
                    ? 'bg-blue-600 hover:bg-blue-500 text-white'
                    : 'border border-[#2B3F5E] hover:border-slate-400 text-slate-200'
                }`}
              >
                Start with {plan.name}
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-6 text-xs text-slate-500">
          Note: Live payment processing (Stripe or Razorpay) activates only when gateway credentials are configured in your server environment.
        </p>
      </div>
    </PublicLayout>
  );
}

export function AboutPage() {
  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
        <div className="lg:col-span-6">
          <h1 className="text-4xl font-bold text-white tracking-tight">Built for accountable security operations.</h1>
          <p className="mt-5 text-sm text-slate-300 leading-relaxed">
            CyberShield brings IT inventory, vulnerability triage, deterministic risk scoring, document-based assessments,
            and ISO/IEC 27001:2022 readiness together into a single disciplined workspace—replacing disconnected spreadsheets
            and unverifiable email approvals.
          </p>
          <p className="mt-4 text-sm text-slate-400 leading-relaxed">
            Our platform follows strict honesty principles: AI findings distinguish facts from interpretation, external
            integrations never report false success when credentials are absent, and human reviewers stay in control of
            consequential remediation actions.
          </p>
        </div>
        <div className="lg:col-span-6 rounded-lg overflow-hidden border border-[#1E2E48] bg-[#0B1426]">
          <img
            src={TEAM_IMG}
            alt="CyberShield security leadership team reviewing architecture diagrams"
            referrerPolicy="no-referrer"
            className="w-full h-96 object-cover"
          />
        </div>
      </div>
    </PublicLayout>
  );
}

export function SecurityPage() {
  const safeguards = [
    ['Exact Work-Email Authentication', 'No domain-only auto-join. Every employee must be explicitly registered or invited by their company administrator using the exact email verified during sign-in.'],
    ['Tenant Isolation & Security Rules', 'Every organisation uses an independent orgId boundary enforced in queries and Firestore security rules, with append-only audit logs preventing alteration.'],
    ['Server-Side Secret Boundaries', 'Gemini API keys, password hashing (scrypt with random salts + timing-safe compare), and NVD lookups execute strictly on the Node.js backend.'],
    ['Prompt-Injection Containment', 'Uploaded document text is wrapped strictly as untrusted data. AI outputs must cite supporting text, express uncertainty, and undergo human approval before actions.'],
    ['Safe File Handling', 'Uploads are validated against extension and 12 MB size caps in memory without executing scripts, macros, or shell commands.'],
    ['Least-Privilege RBAC Engine', 'Six-level precedence: platform restriction, active-account status, org restriction, explicit individual deny, explicit individual grant, role permission, and deny-by-default.'],
  ];

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-white tracking-tight">Security Architecture</h1>
        <p className="mt-3 text-base text-slate-400 max-w-2xl">
          Designed around OWASP ASVS and OWASP Top 10 principles to protect multi-tenant security data.
        </p>
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6">
          {safeguards.map(([title, body]) => (
            <div key={title} className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
              <h2 className="text-base font-semibold text-white">{title}</h2>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{body}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

export function ContactPage() {
  const [sent, setSent] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-white tracking-tight">Contact CyberShield</h1>
        <p className="mt-3 text-sm text-slate-400">
          Questions about deployment, enterprise onboarding, or external integrations? Send our team a note.
        </p>
        {sent ? (
          <div className="mt-8 p-6 rounded-lg border border-emerald-800 bg-emerald-950/30 text-sm text-emerald-200">
            Thank you, {name}. Your inquiry has been recorded locally for demonstration. Configure SMTP settings on the server to deliver live email notifications.
          </div>
        ) : (
          <form
            className="mt-8 space-y-5 p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426]"
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
          >
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="contact-name">Full Name</label>
              <input
                id="contact-name"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="contact-email">Work Email</label>
              <input
                id="contact-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="contact-msg">Message</label>
              <textarea
                id="contact-msg"
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <button type="submit" className="px-5 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white">
              Send Inquiry
            </button>
          </form>
        )}
      </div>
    </PublicLayout>
  );
}

export function FaqPage() {
  const items = [
    ['Can employees join automatically using their company email domain?', 'No. CyberShield enforces exact email registration or invitation matching. Domain-only auto-membership is explicitly blocked.'],
    ['Are Excel-imported employees granted immediate login access?', 'No. Imported employees enter with an "invited" status and cannot access workspace resources until invitation verification and activation complete.'],
    ['How does CyberShield calculate internal risk scores?', 'Risks use the transparent CyberShield illustrative formula: ((Likelihood × 0.30) + (Impact × 0.40) + (Asset Criticality × 0.30)) / 5 × 100. Low is 0–24, Medium 25–49, High 50–74, Critical 75–100.'],
    ['Are CVSS scores interchangeable with CyberShield risk scores?', 'No. CVSS scores, OWASP ZAP ratings, and CyberShield internal risk scores are stored and displayed separately.'],
    ['What happens if an external integration key is not set?', 'CyberShield clearly shows "Not Configured" or "API Key Required" and never simulates fake scans, fake emails, or fake AI findings.'],
    ['Does tracking ISO 27001 controls certify our organisation?', 'No. Tracking Annex A controls helps organise implementation and evidence for readiness, not formal certification.'],
  ];
  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-6 py-16">
        <h1 className="text-4xl font-bold text-white tracking-tight">Frequently Asked Questions</h1>
        <div className="mt-10 divide-y divide-[#1E2E48] border-t border-b border-[#1E2E48]">
          {items.map(([q, a]) => (
            <div key={q} className="py-6">
              <h2 className="text-base font-semibold text-white">{q}</h2>
              <p className="mt-2 text-sm text-slate-400 leading-relaxed">{a}</p>
            </div>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}
