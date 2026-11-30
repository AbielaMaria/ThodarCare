import React, { useState } from 'react';
import {
  Activity,
  BarChart3,
  Building2,
  ClipboardCheck,
  FilePlus2,
  HeartPulse,
  Home,
  LayoutDashboard,
  Menu,
  PhoneCall,
  RefreshCw,
  Users,
  UserCheck,
  X,
} from 'lucide-react';
import { PageRoute, useApp } from '../context/AppContext';
import { UserRole } from '../types';

const ROLE_LABELS: Record<UserRole, string> = {
  phc_doctor: 'PHC Doctor',
  patient: 'Patient Voice Demo',
  asha_worker: 'ASHA / ANM Worker',
  hospital_staff: 'Hospital Specialist',
};

const ROUTE_TITLES: Record<PageRoute, string> = {
  landing: 'Overview',
  dashboard: 'Dashboard',
  patients: 'Patients',
  'patient-detail': 'Patient Record',
  'create-referral': 'Create Referral',
  'referral-tracking': 'Referral Tracking',
  'voice-centre': 'Voice Follow-up Centre',
  'worker-dashboard': 'Worker Tasks',
  'hospital-dashboard': 'Hospital Portal',
  'counter-referrals': 'Counter-Referrals',
  analytics: 'Reports & Analytics',
};

interface NavItem {
  label: string;
  route: PageRoute;
  icon: React.ReactNode;
  roles: UserRole[];
}

const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', route: 'dashboard', icon: <LayoutDashboard className="w-4 h-4 shrink-0" />, roles: ['phc_doctor', 'asha_worker', 'hospital_staff'] },
  { label: 'Patients', route: 'patients', icon: <Users className="w-4 h-4 shrink-0" />, roles: ['phc_doctor', 'asha_worker', 'hospital_staff'] },
  { label: 'Create Referral', route: 'create-referral', icon: <FilePlus2 className="w-4 h-4 shrink-0" />, roles: ['phc_doctor'] },
  { label: 'Referral Tracking', route: 'referral-tracking', icon: <Activity className="w-4 h-4 shrink-0" />, roles: ['phc_doctor', 'asha_worker', 'hospital_staff'] },
  { label: 'Voice Follow-up Centre', route: 'voice-centre', icon: <PhoneCall className="w-4 h-4 shrink-0" />, roles: ['phc_doctor', 'patient'] },
  { label: 'Worker Tasks', route: 'worker-dashboard', icon: <UserCheck className="w-4 h-4 shrink-0" />, roles: ['asha_worker', 'phc_doctor'] },
  { label: 'Hospital Portal', route: 'hospital-dashboard', icon: <Building2 className="w-4 h-4 shrink-0" />, roles: ['hospital_staff', 'phc_doctor'] },
  { label: 'Counter-Referrals', route: 'counter-referrals', icon: <ClipboardCheck className="w-4 h-4 shrink-0" />, roles: ['phc_doctor', 'hospital_staff'] },
  { label: 'Reports & Analytics', route: 'analytics', icon: <BarChart3 className="w-4 h-4 shrink-0" />, roles: ['phc_doctor', 'hospital_staff'] },
];

export const Layout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    route,
    navigate,
    activeRole,
    setActiveRole,
    persistenceMode,
    operatingMode,
    setOperatingMode,
    liveCapabilities,
    resetDemo,
    toasts,
    dismissToast,
  } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  if (route === 'landing') {
    return (
      <>
        {children}
        <ToastOverlay toasts={toasts} onDismiss={dismissToast} />
      </>
    );
  }

  const visibleNav = NAV_ITEMS.filter((item) => item.roles.includes(activeRole));

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-slate-900">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col w-64 bg-white border-r border-slate-200 shrink-0">
        <button
          type="button"
          onClick={() => navigate('landing')}
          className="h-16 px-5 border-b border-slate-200 flex items-center gap-3 text-left hover:bg-slate-50 transition-colors"
        >
          <div className="w-9 h-9 rounded-lg bg-indigo-700 flex items-center justify-center text-white shrink-0">
            <HeartPulse className="w-5 h-5" />
          </div>
          <span className="font-bold text-lg tracking-tight text-slate-900 whitespace-nowrap">ThodarCare</span>
        </button>

        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
          {visibleNav.map((item) => {
            const active = route === item.route || (route === 'patient-detail' && item.route === 'patients');
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => navigate(item.route)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-indigo-700 text-white'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3 bg-slate-50/70">
          <div>
            <div className="flex items-center justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
              <span>Operating Mode</span>
              <span className={operatingMode === 'live' ? 'text-emerald-700' : 'text-amber-800'}>
                {operatingMode === 'live' ? 'Live APIs' : 'Simulated'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-1 p-1 bg-slate-200/70 rounded-lg">
              <button
                type="button"
                onClick={() => setOperatingMode('live')}
                className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  operatingMode === 'live'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Live AI
              </button>
              <button
                type="button"
                onClick={() => setOperatingMode('demo')}
                className={`px-2 py-1.5 rounded-md text-xs font-semibold transition-colors whitespace-nowrap ${
                  operatingMode === 'demo'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Demo Mode
              </button>
            </div>
            <p className="text-[11px] text-slate-500 mt-1.5">
              {operatingMode === 'live'
                ? liveCapabilities.liveAvailable
                  ? `Active: ${[
                      liveCapabilities.sarvamConfigured ? 'Sarvam' : null,
                      liveCapabilities.geminiConfigured ? 'Gemini' : null,
                    ]
                      .filter(Boolean)
                      .join(' + ')}`
                  : 'Credentials missing on server'
                : 'No paid APIs · Browser speech & simulated AI'}
            </p>
          </div>

          <p className="text-xs text-slate-500 pt-1 border-t border-slate-200">
            {persistenceMode === 'supabase' ? 'Supabase Connected' : 'Local Demo Storage'}
          </p>
          <button
            type="button"
            onClick={resetDemo}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reset Demo Data</span>
          </button>
          <button
            type="button"
            onClick={() => navigate('landing')}
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-indigo-700 transition-colors whitespace-nowrap"
          >
            <Home className="w-3.5 h-3.5" />
            <span>Overview Page</span>
          </button>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <div className="relative w-72 bg-white h-full border-r border-slate-200 flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-slate-200">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-indigo-700 flex items-center justify-center text-white">
                  <HeartPulse className="w-4 h-4" />
                </div>
                <span className="font-bold text-slate-900">ThodarCare</span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="flex-1 py-4 space-y-1 overflow-y-auto">
              {visibleNav.map((item) => (
                <button
                  key={item.route}
                  type="button"
                  onClick={() => {
                    navigate(item.route);
                    setMobileOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium whitespace-nowrap ${
                    route === item.route ? 'bg-indigo-700 text-white' : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
            <div className="pt-3 border-t border-slate-200 space-y-3">
              <div className="grid grid-cols-2 gap-1 p-1 bg-slate-100 rounded-lg">
                <button
                  type="button"
                  onClick={() => setOperatingMode('live')}
                  className={`px-2 py-1.5 rounded-md text-xs font-semibold ${
                    operatingMode === 'live' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Live AI
                </button>
                <button
                  type="button"
                  onClick={() => setOperatingMode('demo')}
                  className={`px-2 py-1.5 rounded-md text-xs font-semibold ${
                    operatingMode === 'demo' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                  }`}
                >
                  Demo Mode
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  resetDemo();
                  setMobileOpen(false);
                }}
                className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Reset Demo Data
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4 sticky top-0 z-30">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-500 hidden sm:inline whitespace-nowrap">{ROLE_LABELS[activeRole]}</span>
              <span className="text-slate-300 hidden sm:inline" aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{ROUTE_TITLES[route]}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <label htmlFor="role-switcher" className="text-xs font-medium text-slate-600 hidden sm:inline whitespace-nowrap">
              Workspace Role
            </label>
            <select
              id="role-switcher"
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as UserRole)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-600"
            >
              <option value="phc_doctor">PHC Doctor</option>
              <option value="patient">Patient (Voice Sim)</option>
              <option value="asha_worker">ASHA / ANM Worker</option>
              <option value="hospital_staff">Hospital Specialist</option>
            </select>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">{children}</main>
      </div>

      <ToastOverlay toasts={toasts} onDismiss={dismissToast} />
    </div>
  );
};

const ToastOverlay: React.FC<{
  toasts: ReturnType<typeof useApp>['toasts'];
  onDismiss: (id: string) => void;
}> = ({ toasts, onDismiss }) => (
  <div className="fixed bottom-4 right-4 z-50 space-y-2 max-w-sm">
    {toasts.map((t) => (
      <div
        key={t.id}
        className={`px-4 py-3 rounded-lg shadow-lg border text-sm font-medium flex items-start justify-between gap-3 ${
          t.type === 'success'
            ? 'bg-emerald-900 text-white border-emerald-700'
            : t.type === 'warning'
            ? 'bg-amber-900 text-white border-amber-700'
            : t.type === 'error'
            ? 'bg-rose-900 text-white border-rose-700'
            : 'bg-slate-900 text-white border-slate-700'
        }`}
      >
        <span>{t.message}</span>
        <button
          type="button"
          onClick={() => onDismiss(t.id)}
          className="text-white/70 hover:text-white shrink-0"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    ))}
  </div>
);
