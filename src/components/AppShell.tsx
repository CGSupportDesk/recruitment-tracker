import { useEffect, useState } from 'react';
import {
  BarChart3,
  Bell,
  BriefcaseBusiness,
  Building2,
  FileText,
  LayoutDashboard,
  Search,
  Settings,
  UserRound,
  CalendarCheck,
  FileSearch,
  Gauge,
  BadgeDollarSign,
  Send,
} from 'lucide-react';
import { NavLink, Outlet } from 'react-router-dom';
import { fetchNotifications, type AuthProfile, type OracleNotification } from '../lib/apiClient';

const navItems = [
  { label: 'Dashboard', to: '/', icon: LayoutDashboard, roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'My Day', to: '/command-centre', icon: Gauge, roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Candidates', to: '/candidates', icon: UserRound, roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Resume DB', to: '/resume-database', icon: FileSearch, roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Submissions', to: '/submissions', icon: Send, roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Roles', to: '/roles', icon: BriefcaseBusiness, roles: ['admin', 'hr_lead'] },
  { label: 'Clients', to: '/clients', icon: Building2, roles: ['admin', 'hr_lead'] },
  { label: 'Placements', to: '/placements', icon: BadgeDollarSign, roles: ['admin', 'hr_lead', 'hr_executive'] },
  { label: 'Attendance', to: '/attendance', icon: CalendarCheck, roles: ['admin', 'hr_lead'] },
  { label: 'Reports', to: '/reports', icon: FileText, roles: ['admin', 'hr_lead'] },
  { label: 'Settings', to: '/settings', icon: Settings, roles: ['admin'] },
];

export function AppShell({ profile }: { profile: AuthProfile | null }) {
  const items = navItems.filter((item) => profile?.role && item.roles.includes(profile.role));
  const [notifications, setNotifications] = useState<OracleNotification[]>([]);
  const [showNotifications, setShowNotifications] = useState(false);

  useEffect(() => {
    if (!profile) return undefined;
    let active = true;
    const load = () => void fetchNotifications().then((result) => { if (active) setNotifications(result.notifications); }).catch(() => { if (active) setNotifications([]); });
    load();
    const interval = window.setInterval(load, 60_000);
    return () => { active = false; window.clearInterval(interval); };
  }, [profile]);

  return (
    <div className="min-h-screen bg-canvas">
      <div className="fixed inset-x-0 top-0 h-[330px] bg-gradient-to-br from-brand-700 via-brand-600 to-brand-500" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-[1440px] gap-6 px-4 py-8 sm:px-6 lg:px-10">
        <aside className="hidden w-[132px] shrink-0 lg:block">
          <div className="sticky top-8 rounded-lg bg-white px-3 py-5 shadow-soft">
            <div className="mx-auto mb-5 flex h-9 w-9 items-center justify-center rounded-md bg-brand-600 text-white">
              <BarChart3 size={18} />
            </div>
            <nav className="space-y-2">
                {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-2 rounded-md px-2 py-4 text-[10px] font-semibold uppercase tracking-[0.08em] transition ${
                      isActive ? 'bg-brand-600 text-white shadow-lift' : 'text-slate-400 hover:bg-slate-50 hover:text-ink'
                    }`
                  }
                >
                  <item.icon size={18} />
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="mb-8 flex flex-col gap-4 text-white md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/65">Recruitment operations</p>
              <h1 className="mt-2 text-2xl font-semibold lowercase">truhyre</h1>
            </div>
            <div className="flex items-center gap-3">
              <label className="relative hidden sm:block">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/55" size={16} />
                <input
                  className="h-10 w-[280px] rounded-md border border-white/10 bg-brand-900/20 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/55 focus:border-white/30"
                  placeholder="Search clients, roles"
                />
              </label>
              <div className="relative">
                <button className="relative rounded-md p-2.5 text-white/80 hover:bg-white/10" aria-label="Notifications" aria-expanded={showNotifications} onClick={() => setShowNotifications((current) => !current)}>
                <Bell size={18} />
                  {notifications.length > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-brand-700">{notifications.length > 9 ? '9+' : notifications.length}</span>}
                </button>
                {showNotifications && <div className="absolute right-0 z-20 mt-2 w-80 rounded-lg bg-white p-2 text-ink shadow-lift">
                  <div className="border-b border-slate-100 px-3 py-2 text-sm font-semibold">Notifications</div>
                  {notifications.length ? notifications.map((notification) => <NavLink key={notification.id} to={notification.link} onClick={() => setShowNotifications(false)} className="block rounded-md px-3 py-2 hover:bg-slate-50"><div className={`text-sm font-semibold ${notification.severity === 'urgent' ? 'text-brand-700' : 'text-ink'}`}>{notification.title}</div><div className="mt-1 text-xs text-slate-500">{notification.detail}</div></NavLink>) : <div className="px-3 py-4 text-sm text-slate-500">No reminders right now.</div>}
                </div>}
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-sm font-bold text-brand-700">
                CG
              </div>
            </div>
          </header>

          <nav className="mb-5 grid grid-flow-col auto-cols-fr rounded-lg bg-white p-1 shadow-soft lg:hidden">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 rounded-md px-1 py-2 text-[10px] font-semibold ${
                    isActive ? 'bg-brand-600 text-white' : 'text-slate-500'
                  }`
                }
              >
                <item.icon size={16} />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <Outlet />
        </div>
      </div>
    </div>
  );
}
