import React from 'react';
import { Link, useLocation } from 'react-router-dom';

export function PublicLayout({ children }: { children: React.ReactNode }) {
  const location = useLocation();
  const links = [
    { to: '/features', label: 'Features' },
    { to: '/solutions', label: 'Solutions' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/security', label: 'Security' },
    { to: '/faq', label: 'FAQ' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#060D1A] text-slate-100">
      <header className="sticky top-0 z-40 border-b border-[#1E2E48] bg-[#060D1A]/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            <img
              src="/assets/aistudio/CyberSheild_753a9d82.png"
              alt="CyberShield logo"
              className="w-8 h-8 object-contain shrink-0"
            />
            <span>CyberShield</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-300">
            {links.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`whitespace-nowrap shrink-0 transition-colors hover:text-white ${
                    active ? 'text-white underline underline-offset-8 decoration-blue-500' : ''
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center shrink-0">
            <Link
              to="/login"
              className="px-4 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-500 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t border-[#1E2E48] bg-[#0B1426]">
        <div className="max-w-7xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-4 gap-8">
          <div className="md:col-span-1">
            <div className="flex items-center gap-2 text-base font-bold text-white" style={{ fontFamily: 'var(--font-display)' }}>
              <img
                src="/assets/aistudio/CyberSheild_753a9d82.png"
                alt="CyberShield logo"
                className="w-6 h-6 object-contain shrink-0"
              />
              CyberShield
            </div>
            <p className="mt-3 text-sm text-slate-400 leading-relaxed">
              Identify. Assess. Prioritise. Protect.
            </p>
            <p className="mt-2 text-xs text-slate-500">
              Enterprise multi-tenant cybersecurity governance, risk, and compliance platform.
            </p>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-3">Platform</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/features" className="hover:text-white">Features</Link></li>
              <li><Link to="/solutions" className="hover:text-white">Solutions</Link></li>
              <li><Link to="/pricing" className="hover:text-white">Pricing</Link></li>
              <li><Link to="/security" className="hover:text-white">Security Architecture</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-3">Company</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/about" className="hover:text-white">About</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
              <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-xs font-semibold text-slate-300 mb-3">Workspace Access</h3>
            <ul className="space-y-2 text-sm text-slate-400">
              <li><Link to="/login" className="hover:text-white">Employee Sign In</Link></li>
              <li><Link to="/register" className="hover:text-white">Register Company</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-[#1E2E48]/70 px-6 py-4 max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>&copy; 2026 CyberShield. All rights reserved.</span>
          <span>Identify · Assess · Prioritise · Protect</span>
        </div>
      </footer>
    </div>
  );
}
