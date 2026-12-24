import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PublicLayout } from '../components/PublicLayout';
import { useWorkspace } from '../lib/workspaceContext';

export function LoginPage() {
  const navigate = useNavigate();
  const {
    signInWithCredentials,
    signInWithGoogleExactEmail,
    enterDemoWorkspace,
    enterPlatformAdmin,
    authError,
    clearAuthError,
  } = useWorkspace();

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await signInWithCredentials(identifier, password);
    setSubmitting(false);
    if (ok) {
      navigate('/app/dashboard');
    }
  };

  const handleGoogleLogin = async () => {
    setSubmitting(true);
    const ok = await signInWithGoogleExactEmail();
    setSubmitting(false);
    if (ok) {
      navigate('/app/dashboard');
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-6 py-16">
        <div className="text-center mb-8">
          <img
            src="/assets/aistudio/CyberSheild_753a9d82.png"
            alt="CyberShield logo"
            className="w-16 h-16 object-contain mx-auto mb-3"
          />
          <h1 className="text-3xl font-bold text-white tracking-tight">Sign in to CyberShield</h1>
          <p className="mt-2 text-sm text-slate-400">
            Use your exact registered work email or administrator-assigned username.
          </p>
        </div>

        <div className="p-7 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          {authError && (
            <div className="mb-5 p-3.5 rounded-md border border-red-800/80 bg-red-950/40 text-xs text-red-200 flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-400" />
              <span>{authError}</span>
            </div>
          )}

          {resetMessage && (
            <div className="mb-5 p-3.5 rounded-md border border-cyan-800/80 bg-cyan-950/40 text-xs text-cyan-200">
              {resetMessage}
            </div>
          )}

          {!forgotOpen ? (
            <form className="space-y-4" onSubmit={handleLogin}>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="login-identifier">
                  Work Email or Username
                </label>
                <input
                  id="login-identifier"
                  type="text"
                  required
                  value={identifier}
                  onChange={(e) => {
                    clearAuthError();
                    setIdentifier(e.target.value);
                  }}
                  placeholder="name@company.com or username"
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1.5" htmlFor="login-password">
                  Password
                </label>
                <input
                  id="login-password"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => {
                    clearAuthError();
                    setPassword(e.target.value);
                  }}
                  placeholder="Enter your password"
                  className="w-full px-3.5 py-2.5 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white placeholder-slate-500 focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex items-center justify-between text-xs">
                <label className="flex items-center gap-2 text-slate-400">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="rounded border-[#2B3F5E]"
                  />
                  Remember me
                </label>
                <button
                  type="button"
                  onClick={() => setForgotOpen(true)}
                  className="text-cyan-400 hover:text-cyan-300"
                >
                  Forgot password?
                </button>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-md bg-blue-600 hover:bg-blue-500 disabled:opacity-60 text-sm font-semibold text-white transition-colors"
              >
                {submitting ? 'Verifying…' : 'Sign In'}
              </button>
            </form>
          ) : (
            <div className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                Password reset emails require an active SMTP provider or Firebase Email/Password authentication enabled in the Firebase Console. Contact your organisation administrator to issue a fresh invitation link.
              </p>
              <button
                type="button"
                onClick={() => {
                  setResetMessage('Contact your Company Owner to resend an expiring activation link to your registered work email.');
                  setForgotOpen(false);
                }}
                className="w-full py-2 rounded-md border border-[#2B3F5E] text-xs font-semibold text-slate-200 hover:bg-[#152238]"
              >
                Back to Sign In
              </button>
            </div>
          )}

          <div className="my-5 border-t border-[#1E2E48] pt-5 space-y-3">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={submitting}
              className="w-full py-2.5 px-4 rounded-md border border-[#2B3F5E] hover:border-slate-400 bg-[#0F1A2E] text-sm font-medium text-white transition-colors"
            >
              Sign in with Verified Google Account
            </button>

            <button
              type="button"
              onClick={() => {
                enterDemoWorkspace();
                navigate('/app/dashboard');
              }}
              className="w-full py-2.5 px-4 rounded-md border border-cyan-700/60 hover:bg-cyan-950/40 text-sm font-medium text-cyan-300 transition-colors"
            >
              Explore Isolated Demo Workspace
            </button>
          </div>

          <div className="pt-4 border-t border-[#1E2E48] flex items-center justify-between text-xs text-slate-400">
            <Link to="/register" className="text-blue-400 hover:text-blue-300 font-medium">
              Register a new company
            </Link>
            <button
              type="button"
              onClick={() => {
                enterPlatformAdmin();
                navigate('/platform-admin');
              }}
              className="text-slate-400 hover:text-white"
            >
              Platform Admin Console
            </button>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-slate-500">
          Public employee self-registration is disabled. Access requires an exact email registered by your company administrator.
        </p>
      </div>
    </PublicLayout>
  );
}

export function RegisterCompanyPage() {
  const navigate = useNavigate();
  const { registerCompany, authError } = useWorkspace();
  const [submitting, setSubmitting] = useState(false);

  const [form, setForm] = useState({
    legalName: '',
    displayName: '',
    email: '',
    website: '',
    industry: 'Technology',
    companySize: '51-200',
    country: '',
    state: '',
    city: '',
    address: '',
    contactNumber: '',
    description: '',
    ownerName: '',
    ownerEmail: '',
    ownerDesignation: 'Company Owner / CISO',
    ownerDepartment: 'Information Security',
    ownerPhone: '',
    ownerPassword: '',
  });

  const update = (key: keyof typeof form, val: string) => setForm((p) => ({ ...p, [key]: val }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    const ok = await registerCompany(form);
    setSubmitting(false);
    if (ok) {
      navigate('/app/onboarding');
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-4xl mx-auto px-6 py-14">
        <h1 className="text-3xl font-bold text-white tracking-tight">Register Your Company Workspace</h1>
        <p className="mt-2 text-sm text-slate-400">
          Creates an isolated tenant workspace and assigns the initial administrator as Company Owner / Super Administrator.
        </p>

        <form onSubmit={handleSubmit} className="mt-8 p-7 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-8">
          {authError && (
            <div className="p-3.5 rounded-md border border-red-800 bg-red-950/40 text-xs text-red-200">
              {authError}
            </div>
          )}

          <div>
            <h2 className="text-base font-semibold text-white mb-4 pb-2 border-b border-[#1E2E48]">
              01. Organisation Details
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-legal">Legal Company Name *</label>
                <input id="reg-legal" required value={form.legalName} onChange={(e) => update('legalName', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-display">Display Name *</label>
                <input id="reg-display" required value={form.displayName} onChange={(e) => update('displayName', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-email">Company Email *</label>
                <input id="reg-email" type="email" required value={form.email} onChange={(e) => update('email', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-web">Website</label>
                <input id="reg-web" value={form.website} onChange={(e) => update('website', e.target.value)} placeholder="https://" className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-ind">Industry</label>
                <select id="reg-ind" value={form.industry} onChange={(e) => update('industry', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white">
                  <option>Technology</option>
                  <option>Financial Services</option>
                  <option>Healthcare</option>
                  <option>Manufacturing</option>
                  <option>Retail & E-Commerce</option>
                  <option>Government / Public Sector</option>
                  <option>Consulting / GRC</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-size">Company Size</label>
                <select id="reg-size" value={form.companySize} onChange={(e) => update('companySize', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white">
                  <option>1-50</option>
                  <option>51-200</option>
                  <option>201-500</option>
                  <option>501-1000</option>
                  <option>1000+</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-country">Country *</label>
                <input id="reg-country" required value={form.country} onChange={(e) => update('country', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-state">State / Province</label>
                <input id="reg-state" value={form.state} onChange={(e) => update('state', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-city">City</label>
                <input id="reg-city" value={form.city} onChange={(e) => update('city', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-phone">Contact Number</label>
                <input id="reg-phone" value={form.contactNumber} onChange={(e) => update('contactNumber', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-addr">Address</label>
                <input id="reg-addr" value={form.address} onChange={(e) => update('address', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="reg-desc">Description</label>
                <textarea id="reg-desc" rows={2} value={form.description} onChange={(e) => update('description', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
            </div>
          </div>

          <div>
            <h2 className="text-base font-semibold text-white mb-4 pb-2 border-b border-[#1E2E48]">
              02. Initial Administrator (Company Owner)
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="own-name">Full Name *</label>
                <input id="own-name" required value={form.ownerName} onChange={(e) => update('ownerName', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="own-email">Official Work Email *</label>
                <input id="own-email" type="email" required value={form.ownerEmail} onChange={(e) => update('ownerEmail', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="own-desig">Designation</label>
                <input id="own-desig" value={form.ownerDesignation} onChange={(e) => update('ownerDesignation', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="own-dept">Department</label>
                <input id="own-dept" value={form.ownerDepartment} onChange={(e) => update('ownerDepartment', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="own-phone">Contact Number</label>
                <input id="own-phone" value={form.ownerPhone} onChange={(e) => update('ownerPhone', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-300 mb-1" htmlFor="own-pw">Workspace Password (min 8 chars) *</label>
                <input id="own-pw" type="password" minLength={8} required value={form.ownerPassword} onChange={(e) => update('ownerPassword', e.target.value)} className="w-full px-3 py-2 rounded-md bg-[#060D1A] border border-[#2B3F5E] text-sm text-white" />
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-[#1E2E48]">
            <Link to="/login" className="text-xs text-slate-400 hover:text-white">Already have a workspace? Sign in</Link>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-md bg-blue-600 hover:bg-blue-500 text-sm font-semibold text-white"
            >
              {submitting ? 'Provisioning Workspace…' : 'Create Isolated Workspace'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </PublicLayout>
  );
}

export function OnboardingWizardPage() {
  const navigate = useNavigate();
  const { workspace, updateWorkspace } = useWorkspace();
  const [step, setStep] = useState(1);
  const [selectedObjectives, setSelectedObjectives] = useState<string[]>(
    workspace?.org.securityObjectives.length
      ? workspace.org.securityObjectives
      : ['ISO/IEC 27001:2022 readiness', 'Asset & vulnerability visibility'],
  );

  if (!workspace) return null;

  const objectives = [
    'ISO/IEC 27001:2022 readiness',
    'Asset & vulnerability visibility',
    'Document-based policy security assessment',
    'Formal incident containment workflow',
    'Least-privilege RBAC governance',
  ];

  const finishOnboarding = () => {
    updateWorkspace(
      (prev) => ({
        ...prev,
        org: {
          ...prev.org,
          securityObjectives: selectedObjectives,
          onboardingCompleted: true,
        },
      }),
      { action: 'ONBOARDING_COMPLETED', resource: workspace.org.displayName },
    );
    navigate('/app/dashboard');
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-white">Guided Workspace Onboarding</h1>
        <p className="mt-1 text-sm text-slate-400">
          Step {step} of 4 · {workspace.org.displayName}
        </p>
      </div>

      <div className="flex items-center gap-2 text-xs">
        {[1, 2, 3, 4].map((s) => (
          <div
            key={s}
            className={`flex-1 h-1.5 rounded ${s <= step ? 'bg-blue-500' : 'bg-[#1E2E48]'}`}
          />
        ))}
      </div>

      <div className="p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] space-y-5">
        {step === 1 && (
          <>
            <h2 className="text-lg font-semibold text-white">01. Verify Company Profile</h2>
            <dl className="grid grid-cols-2 gap-4 text-sm">
              <div><dt className="text-xs text-slate-400">Legal Name</dt><dd className="text-white mt-0.5">{workspace.org.legalName}</dd></div>
              <div><dt className="text-xs text-slate-400">Workspace ID</dt><dd className="text-cyan-400 font-mono text-xs mt-1">{workspace.org.id}</dd></div>
              <div><dt className="text-xs text-slate-400">Industry</dt><dd className="text-white mt-0.5">{workspace.org.industry}</dd></div>
              <div><dt className="text-xs text-slate-400">Company Owner</dt><dd className="text-white mt-0.5">{workspace.org.ownerEmail}</dd></div>
            </dl>
          </>
        )}
        {step === 2 && (
          <>
            <h2 className="text-lg font-semibold text-white">02. Select Security Objectives</h2>
            <div className="space-y-2.5">
              {objectives.map((obj) => {
                const checked = selectedObjectives.includes(obj);
                return (
                  <label key={obj} className="flex items-center gap-3 p-3 rounded-md border border-[#1E2E48] bg-[#060D1A] cursor-pointer text-sm text-slate-200">
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedObjectives((prev) =>
                          checked ? prev.filter((i) => i !== obj) : [...prev, obj],
                        )
                      }
                    />
                    <span>{obj}</span>
                  </label>
                );
              })}
            </div>
          </>
        )}
        {step === 3 && (
          <>
            <h2 className="text-lg font-semibold text-white">03. Team Invitations & Roles</h2>
            <p className="text-sm text-slate-300">
              10 default RBAC roles have been provisioned for your organisation. Use Employee Management or Excel Import to register official work emails and usernames before granting access.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/app/admin/employees" className="px-4 py-2 rounded-md border border-[#2B3F5E] text-xs font-semibold text-white hover:bg-[#152238]">
                Open Employee Directory
              </Link>
              <Link to="/app/admin/import" className="px-4 py-2 rounded-md border border-[#2B3F5E] text-xs font-semibold text-white hover:bg-[#152238]">
                Open Excel Import
              </Link>
            </div>
          </>
        )}
        {step === 4 && (
          <>
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="w-5 h-5" />
              <h2 className="text-lg font-semibold text-white">04. Ready to Launch</h2>
            </div>
            <p className="text-sm text-slate-300">
              Your ISO/IEC 27001:2022 control baseline ({workspace.controls.length} controls) and audit trail are active. Launch the dashboard to track posture from real records.
            </p>
          </>
        )}

        <div className="pt-4 border-t border-[#1E2E48] flex items-center justify-between">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => setStep((s) => s - 1)}
            className="px-4 py-2 rounded-md border border-[#2B3F5E] text-xs font-semibold text-slate-300 disabled:opacity-40"
          >
            Back
          </button>
          {step < 4 ? (
            <button
              type="button"
              onClick={() => setStep((s) => s + 1)}
              className="px-5 py-2 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white"
            >
              Continue
            </button>
          ) : (
            <button
              type="button"
              onClick={finishOnboarding}
              className="px-5 py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white"
            >
              Complete Onboarding & Open Dashboard
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
