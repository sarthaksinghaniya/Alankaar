import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { Menu, ShieldCheck, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/core-committee', label: 'Core Committee' },
  { to: '/members', label: 'Members' },
  { to: '/teams', label: 'Teams' },
  { to: '/events', label: 'Events' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/contact', label: 'Contact' },
];

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const { admin } = useAuth();

  return (
    <header className="sticky top-0 z-40 border-b border-tealDeep/10 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3 group" onClick={() => setOpen(false)}>
          <img
            src="/uploads/brand/logo.jpeg"
            alt="ALANKAAR Logo"
            className="h-11 w-11 rounded-lg border border-tealDeep/15 object-cover shadow-sm transition group-hover:scale-[1.02]"
          />
          <div className="leading-tight">
            <span className="block font-serif text-xl font-bold tracking-wide text-tealDeep sm:text-2xl">
              ALANKAAR
            </span>
            <span className="block text-[10px] font-semibold uppercase tracking-[0.18em] text-tealPrimary">
              Fine Arts Forum · BBDEG
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-tealLight text-tealDeep font-semibold'
                    : 'text-charcoal/80 hover:bg-ivory hover:text-tealDeep'
                }`
              }
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <Link
            to={admin ? '/admin' : '/admin/login'}
            className="hidden items-center gap-1.5 rounded-full border border-tealDeep/20 bg-ivory px-3.5 py-1.5 text-xs font-semibold text-tealDeep transition hover:border-tealPrimary hover:bg-tealLight/60 sm:inline-flex"
            title="Forum Administration"
          >
            <ShieldCheck className="h-3.5 w-3.5 text-tealPrimary" />
            <span>{admin ? 'Admin Panel' : 'Admin Login'}</span>
          </Link>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            className="inline-flex items-center justify-center rounded-lg border border-tealDeep/15 p-2 text-charcoal hover:bg-tealLight/50 lg:hidden"
            aria-label="Toggle navigation menu"
            aria-expanded={open}
          >
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {open && (
        <div className="border-t border-tealDeep/10 bg-white px-4 pb-5 pt-3 lg:hidden">
          <nav className="flex flex-col space-y-1" aria-label="Mobile navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `rounded-lg px-3.5 py-2.5 text-sm font-medium ${
                    isActive
                      ? 'bg-tealLight text-tealDeep font-semibold'
                      : 'text-charcoal/85 hover:bg-ivory'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            <div className="pt-2 border-t border-tealDeep/10 mt-2">
              <Link
                to={admin ? '/admin' : '/admin/login'}
                onClick={() => setOpen(false)}
                className="flex items-center gap-2 rounded-lg bg-tealDeep px-3.5 py-2.5 text-sm font-semibold text-white"
              >
                <ShieldCheck className="h-4 w-4" />
                <span>{admin ? 'Open Admin Dashboard' : 'Administrator Login'}</span>
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
