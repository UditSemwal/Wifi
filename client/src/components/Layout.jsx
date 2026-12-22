import { useEffect, useState } from 'react';
import { NavLink, Outlet } from 'react-router';
import { Gauge, House, IndianRupee, LogOut, Users, Wrench } from 'lucide-react';
import { apiEvents } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

const LINKS = [
  ['/', 'Home', House],
  ['/customers', 'Customers', Users],
  ['/payments', 'Payments', IndianRupee],
  ['/complaints', 'Complaints', Wrench],
  ['/plans', 'Plans', Gauge],
];

// Shown when the free server has been asleep and takes time to wake up.
export function SlowNotice() {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    const update = (event) => setSlow(event.detail);
    apiEvents.addEventListener('slow', update);
    return () => apiEvents.removeEventListener('slow', update);
  }, []);
  return (
    <div role="status">
      {slow && (
        <p className="bg-blue px-4 py-2 text-center text-white">
          Server is starting. This can take about a minute.
        </p>
      )}
    </div>
  );
}

export function Layout() {
  const { logout } = useAuth();
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15rem_1fr]">
      {/* Top bar on phones, top of the side menu on computers. */}
      <div className="bg-ink text-white lg:row-span-2">
        <div className="flex items-center justify-between px-4 pt-[env(safe-area-inset-top)] lg:sticky lg:top-0 lg:px-6 lg:pt-4">
          <span className="text-xl font-bold">NetBill</span>
          <button type="button" onClick={logout} className="flex min-h-12 items-center gap-2 font-medium">
            <LogOut size={20} aria-hidden="true" />
            Log out
          </button>
        </div>
      </div>

      {/* Bottom tabs on phones, side menu on computers. */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] lg:top-20 lg:right-auto lg:bottom-auto lg:w-60 lg:grid-cols-1 lg:border-0 lg:bg-transparent"
      >
        {LINKS.map(([to, label, Icon]) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex min-h-16 flex-col items-center justify-center gap-1 text-[13px] font-medium lg:min-h-12 lg:flex-row lg:justify-start lg:gap-3 lg:px-6 lg:text-[17px] lg:text-white ${
                isActive
                  ? 'text-ink shadow-[inset_0_3px_0_var(--color-ink)] lg:bg-white/15 lg:shadow-none'
                  : 'text-soft lg:hover:bg-white/10'
              }`
            }
          >
            <Icon size={22} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="min-w-0">
        <SlowNotice />
        <main className="mx-auto max-w-4xl px-4 pt-5 pb-28 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
