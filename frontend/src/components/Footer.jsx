import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Mail, MapPin, ShieldCheck } from 'lucide-react';
import { apiRequest } from '../api/client';

export default function Footer() {
  const [settings, setSettings] = useState(null);

  useEffect(() => {
    apiRequest('/api/settings/public').then(setSettings).catch(() => {});
  }, []);

  return (
    <footer className="border-t border-tealDeep/15 bg-tealDeep text-white">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-3.5">
              <img
                src="/uploads/brand/logo.jpeg"
                alt="ALANKAAR Logo"
                className="h-14 w-14 rounded-xl border border-white/20 bg-white object-cover"
              />
              <div>
                <h3 className="font-serif text-2xl font-bold tracking-wide text-white">
                  ALANKAAR
                </h3>
                <p className="text-xs uppercase tracking-[0.2em] text-tealLight">
                  Official Fine Arts Forum · BBD Educational Group
                </p>
              </div>
            </div>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-white/80">
              Where Creativity Finds Its Expression. Dedicated to nurturing fine arts, visual
              storytelling, design, event craft, and collaborative student culture across
              BBD Educational Group.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-4 text-xs text-tealLight">
              <span className="inline-flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5" />
                BBD Educational Group, Lucknow
              </span>
              {settings?.official_email && (
                <a
                  href={`mailto:${settings.official_email}`}
                  className="inline-flex items-center gap-1.5 hover:text-white underline-offset-2 hover:underline"
                >
                  <Mail className="h-3.5 w-3.5" />
                  {settings.official_email}
                </a>
              )}
            </div>
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-white">Directory & Archive</h4>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li><Link to="/about" className="hover:text-tealLight transition">About ALANKAAR</Link></li>
              <li><Link to="/core-committee" className="hover:text-tealLight transition">Core Committee</Link></li>
              <li><Link to="/members" className="hover:text-tealLight transition">Member Directory</Link></li>
              <li><Link to="/teams" className="hover:text-tealLight transition">Four Primary Teams</Link></li>
            </ul>
          </div>

          <div>
            <h4 className="font-serif text-lg font-semibold text-white">Culture & Portal</h4>
            <ul className="mt-3 space-y-2 text-sm text-white/80">
              <li><Link to="/events" className="hover:text-tealLight transition">Events Archive</Link></li>
              <li><Link to="/gallery" className="hover:text-tealLight transition">Media Gallery</Link></li>
              <li><Link to="/contact" className="hover:text-tealLight transition">Contact Forum</Link></li>
              <li>
                <Link to="/admin/login" className="inline-flex items-center gap-1.5 hover:text-tealLight transition">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Administrator Portal
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 border-t border-white/15 pt-6 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between text-xs text-white/70">
          <p>© {new Date().getFullYear()} ALANKAAR — Fine Arts Forum, BBD Educational Group. All institutional records verified.</p>
          <p>An institution of creativity deserves a digital identity that reflects its excellence.</p>
        </div>
      </div>
    </footer>
  );
}
