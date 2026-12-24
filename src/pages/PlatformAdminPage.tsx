import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogOut } from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import type { Organisation } from '../types';
import { StatusText } from '../components/WorkspaceUi';

export function PlatformAdminPage() {
  const navigate = useNavigate();
  const { platformOrgs, togglePlatformOrgStatus, updatePlatformOrgPlan, logout, sessionMode } = useWorkspace();
  const [health, setHealth] = useState<{ status: string; timestamp: string } | null>(null);

  useEffect(() => {
    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { status: string; timestamp: string }) => setHealth(d))
      .catch(() => setHealth({ status: 'unreachable', timestamp: new Date().toISOString() }));
  }, []);

  if (sessionMode !== 'platform_admin') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#060D1A] p-6">
        <div className="max-w-md w-full p-6 rounded-lg border border-[#1E2E48] bg-[#0B1426] text-center space-y-4">
          <h1 className="text-lg font-semibold text-white">Platform Super Administrator Console</h1>
          <p className="text-xs text-slate-400">
            This console is separated from company tenant administrator accounts. Sign in via the Platform Admin action on the login page.
          </p>
          <Link to="/login" className="inline-block px-4 py-2 rounded bg-blue-600 text-xs font-semibold text-white">
            Return to Sign In
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#060D1A] text-slate-100">
      <header className="h-16 border-b border-[#1E2E48] bg-[#0B1426] px-6 flex items-center justify-between">
        <div className="flex items-center gap-2.5 text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
          <img
            src="/assets/aistudio/CyberSheild_753a9d82.png"
            alt="CyberShield logo"
            className="w-8 h-8 object-contain shrink-0"
          />
          <span>CyberShield Platform Admin</span>
        </div>
        <button
          type="button"
          onClick={async () => {
            await logout();
            navigate('/login');
          }}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded border border-[#2B3F5E] text-xs text-slate-300 hover:text-white"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </header>

      <main className="max-w-7xl mx-auto p-6 space-y-8">
        <div>
          <h1 className="text-2xl font-bold text-white">Registered Organisations & Platform Governance</h1>
          <p className="mt-1 text-sm text-slate-400">
            Separate internal console for managing tenants, subscription plans, and service health without merging privileges with customer admins.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 text-xs">
          <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
            <div className="text-slate-400">Total Organisations</div>
            <div className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">{platformOrgs.length}</div>
          </div>
          <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
            <div className="text-slate-400">Total Managed Seats</div>
            <div className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">
              {platformOrgs.reduce((s, o) => s + o.employeeCount, 0)}
            </div>
          </div>
          <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
            <div className="text-slate-400">Total Tracked Assets</div>
            <div className="text-2xl font-bold font-mono text-white mt-1 tabular-nums">
              {platformOrgs.reduce((s, o) => s + o.assetCount, 0)}
            </div>
          </div>
          <div className="p-5 rounded-lg border border-[#1E2E48] bg-[#0B1426]">
            <div className="text-slate-400">API Service Health</div>
            <div className="text-lg font-bold font-mono text-emerald-400 mt-1 uppercase">{health?.status || 'Checking…'}</div>
          </div>
        </div>

        <div className="overflow-x-auto rounded-lg border border-[#1E2E48] bg-[#0B1426]">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#1E2E48] bg-[#0F1A2E] text-slate-400">
              <tr>
                <th className="py-3 px-4 font-semibold">Organisation</th>
                <th className="py-3 px-4 font-semibold">Owner Email</th>
                <th className="py-3 px-4 font-semibold">Seats / Assets</th>
                <th className="py-3 px-4 font-semibold">Plan</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Governance</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E48]">
              {platformOrgs.map((org) => (
                <tr key={org.id} className="hover:bg-[#152238]/60">
                  <td className="py-3 px-4">
                    <div className="text-white font-medium">{org.displayName}</div>
                    <div className="font-mono text-[11px] text-slate-500">{org.id}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-300">{org.ownerEmail}</td>
                  <td className="py-3 px-4 font-mono text-slate-300">{org.employeeCount} / {org.assetCount}</td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`Plan for ${org.displayName}`}
                      value={org.plan}
                      onChange={(e) => updatePlatformOrgPlan(org.id, e.target.value as Organisation['plan'])}
                      className="px-2 py-1 rounded bg-[#060D1A] border border-[#2B3F5E] text-xs text-slate-200 capitalize"
                    >
                      <option value="trial">Trial</option>
                      <option value="professional">Professional</option>
                      <option value="enterprise">Enterprise</option>
                    </select>
                  </td>
                  <td className="py-3 px-4"><StatusText value={org.status} /></td>
                  <td className="py-3 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => togglePlatformOrgStatus(org.id)}
                      className={org.status === 'active' ? 'text-amber-400 hover:underline' : 'text-emerald-400 hover:underline'}
                    >
                      {org.status === 'active' ? 'Suspend' : 'Reactivate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </main>
    </div>
  );
}
