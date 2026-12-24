import React from 'react';
import { Lock, AlertTriangle } from 'lucide-react';

export function PageHeader({
  title,
  subtitle,
  actions,
}: {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#1E2E48]">
      <div>
        <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-slate-400 max-w-2xl">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5 shrink-0">{actions}</div>}
    </div>
  );
}

export function SeverityText({ value }: { value: string }) {
  const color =
    value === 'Critical'
      ? 'text-red-400'
      : value === 'High'
        ? 'text-amber-400'
        : value === 'Medium'
          ? 'text-cyan-400'
          : value === 'Low'
            ? 'text-emerald-400'
            : 'text-slate-400';
  return <span className={`font-semibold text-xs ${color}`}>{value}</span>;
}

export function StatusText({ value }: { value: string }) {
  const positive = ['Active', 'Implemented', 'Verified', 'Resolved', 'Closed', 'Completed', 'Confirmed', 'Clean'].includes(value);
  const warning = ['In Progress', 'In Remediation', 'Under Investigation', 'Containment', 'Remediation', 'Mitigating', 'Invited', 'invited', 'Pending', 'Analysing', 'Under Review'].includes(value);
  const danger = ['Suspended', 'suspended', 'Deactivated', 'deactivated', 'Blocked', 'Failed', 'Overdue'].includes(value);
  const color = danger ? 'text-red-400' : positive ? 'text-emerald-400' : warning ? 'text-amber-400' : 'text-slate-300';
  return <span className={`font-medium text-xs ${color}`}>{value}</span>;
}

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="py-16 px-6 text-center border border-dashed border-[#1E2E48] rounded-lg bg-[#0B1426]/60">
      <AlertTriangle className="w-6 h-6 text-slate-500 mx-auto mb-3" />
      <h3 className="text-base font-semibold text-white">{title}</h3>
      <p className="mt-1.5 text-sm text-slate-400 max-w-md mx-auto">{description}</p>
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}

export function AccessDenied({ reason }: { reason?: string }) {
  return (
    <div className="py-20 px-6 text-center border border-[#1E2E48] rounded-lg bg-[#0B1426]">
      <Lock className="w-7 h-7 text-amber-400 mx-auto mb-3" />
      <h2 className="text-lg font-semibold text-white">Access Restricted</h2>
      <p className="mt-2 text-sm text-slate-400 max-w-md mx-auto">
        {reason || 'Your current role or individual permission overrides do not allow access to this module.'}
      </p>
    </div>
  );
}

export function Modal({
  open,
  title,
  onClose,
  children,
  wide = false,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  wide?: boolean;
}) {
  if (!open) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        className={`w-full ${wide ? 'max-w-3xl' : 'max-w-xl'} max-h-[90vh] overflow-y-auto rounded-lg border border-[#1E2E48] bg-[#0B1426] p-6 shadow-2xl`}
      >
        <div className="flex items-center justify-between gap-4 pb-4 mb-5 border-b border-[#1E2E48]">
          <h2 className="text-lg font-semibold text-white">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            className="text-xs font-medium text-slate-400 hover:text-white px-2 py-1 rounded border border-[#1E2E48]"
            aria-label={`Close ${title}`}
          >
            Close
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
