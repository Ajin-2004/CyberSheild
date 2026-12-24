import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Server,
  Bug,
  Scale,
  AlertOctagon,
  FileSearch,
  ClipboardCheck,
  Bot,
  ListChecks,
  FileText,
  Bell,
  Users,
  FileSpreadsheet,
  KeyRound,
  Building2,
  Plug,
  CreditCard,
  History,
  Settings,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { useWorkspace } from '../lib/workspaceContext';
import type { PermissionModule } from '../types';

interface NavItem {
  to: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  module: PermissionModule;
}

const MAIN_NAV: NavItem[] = [
  { to: '/app/dashboard', label: 'Dashboard', icon: LayoutDashboard, module: 'dashboard' },
  { to: '/app/assets', label: 'Asset Management', icon: Server, module: 'assets' },
  { to: '/app/vulnerabilities', label: 'Vulnerabilities', icon: Bug, module: 'vulnerabilities' },
  { to: '/app/risks', label: 'Risk Assessment', icon: Scale, module: 'risks' },
  { to: '/app/incidents', label: 'Incident Management', icon: AlertOctagon, module: 'incidents' },
  { to: '/app/documents', label: 'Document Assessment', icon: FileSearch, module: 'documents' },
  { to: '/app/compliance', label: 'Compliance (ISO 27001)', icon: ClipboardCheck, module: 'compliance' },
  { to: '/app/advisor', label: 'AI Security Advisor', icon: Bot, module: 'advisor' },
  { to: '/app/remediation', label: 'Remediation Tracker', icon: ListChecks, module: 'remediation' },
  { to: '/app/reports', label: 'Reports', icon: FileText, module: 'reports' },
  { to: '/app/notifications', label: 'Notifications', icon: Bell, module: 'notifications' },
];

const ADMIN_NAV: NavItem[] = [
  { to: '/app/admin/employees', label: 'Employee Management', icon: Users, module: 'employees' },
  { to: '/app/admin/import', label: 'Excel Import', icon: FileSpreadsheet, module: 'employees' },
  { to: '/app/admin/roles', label: 'Roles & Permissions', icon: KeyRound, module: 'roles' },
  { to: '/app/admin/company', label: 'Company Profile', icon: Building2, module: 'settings' },
  { to: '/app/admin/integrations', label: 'Integrations', icon: Plug, module: 'integrations' },
  { to: '/app/admin/billing', label: 'Subscription & Billing', icon: CreditCard, module: 'settings' },
  { to: '/app/admin/audit', label: 'Audit Logs', icon: History, module: 'auditLogs' },
  { to: '/app/admin/settings', label: 'Settings', icon: Settings, module: 'settings' },
];

export function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const { workspace, currentEmployee, sessionMode, hasPermission, logout } = useWorkspace();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (!workspace || !currentEmployee) return null;

  const visibleMain = MAIN_NAV.filter((item) => hasPermission(item.module, 'view'));
  const visibleAdmin = ADMIN_NAV.filter((item) => hasPermission(item.module, 'view'));
  const unreadNotifs = workspace.notifications.filter((n) => !n.read).length;

  const currentRole = workspace.roles.find((r) => r.id === currentEmployee.roleId)?.name ?? 'User';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const renderSidebarContent = () => (
    <div className="flex flex-col h-full bg-[#0B1426] border-r border-[#1E2E48]">
      <div className="h-16 px-5 flex items-center justify-between border-b border-[#1E2E48] shrink-0">
        <Link
          to="/app/dashboard"
          className="flex items-center gap-2.5 text-base font-bold text-white tracking-tight whitespace-nowrap"
          style={{ fontFamily: 'var(--font-display)' }}
        >
          <img
            src="/assets/aistudio/CyberSheild_753a9d82.png"
            alt="CyberShield logo"
            className="w-8 h-8 object-contain shrink-0"
          />
          <span>CyberShield</span>
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden text-slate-400 hover:text-white"
          aria-label="Close navigation"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-3 py-3 space-y-4">
        <nav aria-label="Main workspace navigation" className="space-y-0.5">
          <div className="px-2.5 pb-1 text-[11px] font-semibold text-slate-500">Main</div>
          {visibleMain.map((item) => {
            const active = location.pathname === item.to;
            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between gap-2.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                    : 'text-slate-300 hover:text-white hover:bg-[#152238] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5 truncate">
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </span>
                {item.module === 'notifications' && unreadNotifs > 0 && (
                  <span className="font-mono text-[11px] text-cyan-400 tabular-nums">{unreadNotifs}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {visibleAdmin.length > 0 && (
          <nav aria-label="Administration navigation" className="space-y-0.5">
            <div className="px-2.5 pb-1 text-[11px] font-semibold text-slate-500">Administration</div>
            {visibleAdmin.map((item) => {
              const active = location.pathname === item.to;
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-blue-600/15 text-blue-300 border border-blue-500/30'
                      : 'text-slate-300 hover:text-white hover:bg-[#152238] border border-transparent'
                  }`}
                >
                  <item.icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{item.label}</span>
                </Link>
              );
            })}
          </nav>
        )}
      </div>

      <div className="p-4 border-t border-[#1E2E48] shrink-0 space-y-3">
        <div className="text-xs">
          <div className="font-semibold text-white truncate">{currentEmployee.fullName}</div>
          <div className="text-slate-400 truncate mt-0.5">
            {currentRole} · {currentEmployee.employeeId}
          </div>
        </div>
        <button
          type="button"
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-md border border-[#2B3F5E] text-xs font-medium text-slate-300 hover:text-white hover:bg-[#152238] transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[#060D1A] text-slate-100">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{renderSidebarContent()}</aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="w-64 h-full relative z-10">{renderSidebarContent()}</div>
          <button
            type="button"
            className="flex-1 bg-black/70"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation overlay"
          />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 sticky top-0 z-30 border-b border-[#1E2E48] bg-[#060D1A]/95 backdrop-blur px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded border border-[#1E2E48] text-slate-300"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-xs text-slate-400 truncate">
              <span className="font-semibold text-white truncate">{workspace.org.displayName}</span>
              <span aria-hidden="true">/</span>
              <span className="capitalize truncate">{location.pathname.split('/').pop()}</span>
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs shrink-0">
            {sessionMode === 'demo' && (
              <span className="text-amber-300 font-medium hidden sm:inline">Isolated Demo Workspace</span>
            )}
            <span className="text-slate-400 hidden md:inline capitalize">Plan: {workspace.org.plan}</span>
            <Link
              to="/app/documents"
              className="px-3 py-1.5 rounded-md bg-blue-600 hover:bg-blue-500 text-xs font-semibold text-white whitespace-nowrap shrink-0"
            >
              Assess Document
            </Link>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
