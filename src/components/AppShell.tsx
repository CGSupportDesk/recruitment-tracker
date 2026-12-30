import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Bell,
  BriefcaseBusiness,
  NotebookPen,
  Building2,
  FileText,
  LayoutDashboard,
  Search,
  UserRound,
  CalendarCheck,
  FileSearch,
  Gauge,
  BadgeDollarSign,
  Send,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { fetchNotifications, sendPresenceHeartbeat, type AuthProfile, type ChatMessage, type OracleNotification } from '../lib/apiClient';
import { navigationForRole } from './navigation';
import { TeamChat } from './TeamChat';

const navIcons: Record<string, LucideIcon> = {
  Dashboard: LayoutDashboard,
  'My Day': Gauge,
  'Work Hub': NotebookPen,
  Candidates: UserRound,
  'Resume DB': FileSearch,
  Submissions: Send,
  Roles: BriefcaseBusiness,
  Clients: Building2,
  Placements: BadgeDollarSign,
  Attendance: CalendarCheck,
  Reports: FileText,
  Settings,
} as const;

export function AppShell({ profile }: { profile: AuthProfile | null }) {
  const items = navigationForRole(profile?.role ?? null);
  const location = useLocation();
  const navigate = useNavigate();
  const mainRef = useRef<HTMLElement>(null);
  const previousPathRef = useRef(location.pathname);
  const [globalQuery, setGlobalQuery] = useState('');
  const [notifications, setNotifications] = useState<OracleNotification[]>([]);
  const [notificationError, setNotificationError] = useState<string | null>(null);
  const [notificationRetry, setNotificationRetry] = useState(0);
  const [showNotifications, setShowNotifications] = useState(false);
  const [chatToasts, setChatToasts] = useState<ChatMessage[]>([]);
  const [chatOpenRequest, setChatOpenRequest] = useState(0);
  const [chatIsOpen, setChatIsOpen] = useState(false);
  const initials = profile?.full_name?.split(/\s+/).filter(Boolean).slice(0, 2).map((part) => part[0]).join('').toLowerCase() || 'th';
  const roleLabel = profile?.role === 'hr_lead' ? 'HR Lead' : profile?.role === 'hr_executive' ? 'HR Executive' : 'Admin';
  const pageTitle = ({
    '/': 'Dashboard',
    '/clients': 'Clients',
    '/roles': 'Roles',
    '/candidates': 'Candidate database',
    '/briefcase': 'HR Briefcase',
    '/resume-database': 'Smart resume database',
    '/command-centre': 'Daily HR Command Centre',
    '/attendance': 'Attendance',
    '/placements': 'Offers and placements',
    '/submissions': 'Client submissions',
    '/reports': 'Reports',
    '/settings': 'Settings',
  } as Record<string, string>)[location.pathname] || 'Recruitment workspace';

  useEffect(() => {
    if (previousPathRef.current !== location.pathname) {
      mainRef.current?.focus();
      previousPathRef.current = location.pathname;
    }
  }, [location.pathname]);

  useEffect(() => {
    if (!showNotifications) return undefined;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setShowNotifications(false);
    };
    window.addEventListener('keydown', closeOnEscape);
    return () => window.removeEventListener('keydown', closeOnEscape);
  }, [showNotifications]);

  useEffect(() => {
    if (!profile) return undefined;
    let active = true;
    let lastUserActivityAt = Date.now();
    const markUserActivity = () => { lastUserActivityAt = Date.now(); };
    const activityEvents: Array<keyof WindowEventMap> = ['pointerdown', 'keydown', 'touchstart', 'focus'];
    activityEvents.forEach((eventName) => window.addEventListener(eventName, markUserActivity, { passive: true }));
    const load = () => void fetchNotifications()
      .then((result) => { if (active) { setNotifications(result.notifications); setNotificationError(null); } })
      .catch(() => { if (active) { setNotifications([]); setNotificationError('Unable to load notifications. Try again shortly.'); } });
    load();
    const loadVisibleNotifications = () => { if (document.visibilityState === 'visible') load(); };
    const heartbeat = () => {
      const isActive = document.visibilityState === 'visible' && Date.now() - lastUserActivityAt < 90_000;
      void sendPresenceHeartbeat(isActive).catch(() => undefined);
    };
    const refreshOnVisibility = () => { if (document.visibilityState === 'visible') { load(); heartbeat(); } };
    document.addEventListener('visibilitychange', refreshOnVisibility);
    const interval = window.setInterval(loadVisibleNotifications, 60_000);
    heartbeat();
    const heartbeatInterval = window.setInterval(heartbeat, 30_000);
    return () => { active = false; activityEvents.forEach((eventName) => window.removeEventListener(eventName, markUserActivity)); document.removeEventListener('visibilitychange', refreshOnVisibility); window.clearInterval(interval); window.clearInterval(heartbeatInterval); };
  }, [profile, notificationRetry]);

  const handleIncomingChatMessage = useCallback((message: ChatMessage) => {
    setChatToasts((current) => [...current.filter((item) => item.id !== message.id), message]);
  }, []);
  const handleChatOpenChange = useCallback((open: boolean) => {
    setChatIsOpen(open);
  }, []);
  const clearChatToasts = useCallback(() => setChatToasts([]), []);

  const openChatFromToast = (messageId?: string) => {
    setChatToasts((current) => messageId ? current.filter((item) => item.id !== messageId) : []);
    setChatOpenRequest((current) => current + 1);
  };
  const visibleChatToasts = chatToasts.slice(-3);
  const hiddenChatToastCount = Math.max(0, chatToasts.length - visibleChatToasts.length);

  return (
    <div className="min-h-screen bg-canvas">
      <a href="#main-content" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-50 focus:rounded-xl focus:bg-brand-700 focus:px-4 focus:py-3 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg">Skip to main content</a>
      <div className="pointer-events-none fixed inset-x-0 top-0 h-[360px] overflow-hidden bg-gradient-to-br from-brand-900 via-brand-700 to-brand-500">
        <div className="absolute -right-24 -top-28 h-80 w-80 rounded-full bg-brand-200/20 blur-2xl" />
        <div className="absolute left-[34%] top-20 h-52 w-52 rounded-full bg-brand-100/10 blur-3xl" />
        <div className="absolute bottom-[-5rem] left-[52%] h-64 w-64 rounded-full bg-brand-200/10 blur-3xl" />
      </div>
      {chatToasts.length > 0 && <div className="fixed right-5 top-5 z-50 flex w-[min(360px,calc(100vw-2rem))] flex-col gap-3">{hiddenChatToastCount > 0 && <div className="rounded-2xl border border-brand-200 bg-white p-4 text-ink shadow-lift" role="status" aria-live="polite"><div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Bell size={17} /></div><div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">Team chat</p><p className="mt-1 text-sm font-semibold">{hiddenChatToastCount} more new {hiddenChatToastCount === 1 ? 'message' : 'messages'}</p><button type="button" className="mt-3 text-xs font-semibold text-brand-700 underline decoration-brand-200 underline-offset-2 hover:text-brand-900" aria-label="Open team chat for more messages" onClick={() => openChatFromToast()}>Open team chat</button></div></div></div>}{visibleChatToasts.map((chatToast) => <div key={chatToast.id} className="rounded-2xl border border-brand-200 bg-white p-4 text-ink shadow-lift" role="status" aria-live="polite"><div className="flex items-start gap-3"><div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-brand-100 text-brand-700"><Bell size={17} /></div><div className="min-w-0 flex-1"><p className="text-xs font-semibold uppercase tracking-wide text-brand-700">New team message</p><p className="mt-1 text-sm font-semibold">{chatToast.sender_name || 'Team member'}</p><p className="mt-1 line-clamp-2 break-words text-sm text-slate-600">{chatToast.body}</p><button type="button" className="mt-3 text-xs font-semibold text-brand-700 underline decoration-brand-200 underline-offset-2 hover:text-brand-900" aria-label={`Open team chat for message from ${chatToast.sender_name || 'team member'}`} onClick={() => openChatFromToast(chatToast.id)}>Open team chat</button></div><button type="button" className="rounded-md p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700" aria-label={`Dismiss message from ${chatToast.sender_name || 'team member'}`} onClick={() => setChatToasts((current) => current.filter((item) => item.id !== chatToast.id))}>×</button></div></div>)}</div>}
      <div className="relative mx-auto flex min-h-screen w-full flex-wrap gap-4 px-4 py-5 sm:px-5 lg:flex-nowrap lg:gap-5 lg:px-6 2xl:px-7">
        <aside className="hidden w-[148px] shrink-0 lg:block">
          <div className="sticky top-7 rounded-3xl border border-white/80 bg-white/95 px-3 py-5 shadow-soft backdrop-blur">
            <div className="mx-auto mb-5 h-11 w-11 overflow-hidden rounded-2xl shadow-lg shadow-brand-600/25">
              <img src="/brand/truhyre-mark.svg" alt="truhyre" className="h-full w-full" />
            </div>
            <nav className="space-y-2">
                {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex flex-col items-center gap-2 rounded-xl px-2 py-3.5 text-[10px] font-semibold uppercase tracking-[0.08em] transition ${
                      isActive ? 'brand-gradient text-white shadow-lift' : 'text-brand-500 hover:bg-brand-50 hover:text-brand-700'
                    }`
                  }
                >
                  {(() => { const Icon = navIcons[item.label]; return <Icon size={18} />; })()}
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        </aside>

         <div className="min-w-0 basis-full flex-1 xl:basis-0">
          <header className="mb-7 flex flex-col gap-4 text-white md:flex-row md:items-center md:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-white/70">Recruitment operations</p>
              <div className="mt-2 flex items-center gap-3">
                <p className="text-2xl font-semibold lowercase" aria-label="truhyre">truhyre</p>
                <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white/85">{roleLabel}</span>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <form className="relative hidden sm:block" onSubmit={(event) => { event.preventDefault(); const query = globalQuery.trim(); if (query) navigate(`/candidates?search=${encodeURIComponent(query)}`); }}>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-white/55" size={16} />
                <input
                  className="h-11 w-[300px] rounded-xl border border-white/15 bg-brand-900/20 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/55 focus:border-white/40 focus:ring-2 focus:ring-white/20"
                  aria-label="Search candidates"
                  placeholder="Search candidates"
                  value={globalQuery}
                  onChange={(event) => setGlobalQuery(event.target.value)}
                />
              </form>
              <div className="relative">
                <button type="button" className="relative rounded-xl p-2.5 text-white/80 transition hover:bg-white/10" aria-label={notifications.length ? `Notifications, ${notifications.length} ${notifications.length === 1 ? 'notification' : 'notifications'}` : 'Notifications'} aria-controls="notifications-panel" aria-haspopup="dialog" aria-expanded={showNotifications} onClick={() => setShowNotifications((current) => !current)}>
                <Bell size={18} />
                  {notifications.length > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-white px-1 text-[10px] font-bold text-brand-700">{notifications.length > 9 ? '9+' : notifications.length}</span>}
                </button>
                {showNotifications && <div id="notifications-panel" role="dialog" aria-label="Notifications" className="absolute right-0 z-20 mt-2 w-80 rounded-2xl border border-slate-200 bg-white p-2 text-ink shadow-lift">
                  <div className="border-b border-slate-100 px-3 py-2 text-sm font-semibold">Notifications</div>
                   {notificationError ? <div role="alert" className="flex items-center justify-between gap-3 px-3 py-4 text-sm text-brand-800"><span>{notificationError}</span><button type="button" className="btn-secondary px-2 py-1 text-xs" aria-label="Retry loading notifications" onClick={() => { setNotificationError(null); setNotificationRetry((current) => current + 1); }}>Retry</button></div> : notifications.length ? notifications.map((notification) => <button key={notification.id} className="block w-full rounded-md px-3 py-2 text-left hover:bg-slate-50" onClick={() => { setShowNotifications(false); if (notification.kind !== 'chat') navigate(notification.link); }}><div className={`text-sm font-semibold ${notification.severity === 'urgent' ? 'text-brand-700' : 'text-ink'}`}>{notification.title}</div><div className="mt-1 text-xs text-slate-500">{notification.detail}</div></button>) : <div className="px-3 py-4 text-sm text-slate-500">No reminders right now.</div>}
                </div>}
              </div>
              <div className="flex h-10 w-10 items-center justify-center rounded-full border-2 border-white/60 bg-gradient-to-br from-white to-brand-50 text-sm font-bold text-brand-700 shadow-lg" title={profile?.full_name || 'truhyre'}>
                {initials}
              </div>
            </div>
          </header>

          <nav className="mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-white/80 bg-white/95 p-1.5 shadow-soft backdrop-blur lg:hidden" aria-label="Primary navigation">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                    `flex min-w-[78px] shrink-0 flex-col items-center gap-1 rounded-xl px-2.5 py-2.5 text-[10px] font-semibold ${
                    isActive ? 'bg-brand-600 text-white' : 'text-brand-600'
                  }`
                }
              >
                {(() => { const Icon = navIcons[item.label]; return <Icon size={16} />; })()}
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className={`min-w-0 ${chatIsOpen ? 'lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,380px)] lg:items-start lg:gap-5' : ''}`} data-layout="workspace-with-chat">
            <main ref={mainRef} id="main-content" aria-label="Main content" tabIndex={-1} className="min-w-0 flex-1 outline-none"><h1 className="sr-only">{pageTitle}</h1><Outlet /></main>
            {profile && <TeamChat profile={profile} onIncomingMessage={handleIncomingChatMessage} onOpen={clearChatToasts} onOpenChange={handleChatOpenChange} openRequest={chatOpenRequest} />}
          </div>
        </div>
      </div>
    </div>
  );
}
