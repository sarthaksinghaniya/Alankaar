import { useState } from 'react';
import { AlertTriangle, CheckCircle2, Globe, Lock, Save, Users } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminOverviewTab({ overview, settings, onRefresh }) {
  const [form, setForm] = useState({
    public_show_phone: Boolean(settings?.public_show_phone),
    public_show_email: Boolean(settings?.public_show_email),
    official_email: settings?.official_email || '',
    instagram_url: settings?.instagram_url || '',
    linkedin_url: settings?.linkedin_url || '',
  });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');

  const saveSettings = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMsg('');
    try {
      await apiRequest('/api/admin/settings', {
        method: 'PUT',
        body: JSON.stringify(form),
      });
      setMsg('Privacy and contact settings saved.');
      onRefresh();
    } catch (err) {
      setMsg(err.message);
    } finally {
      setSaving(false);
    }
  };

  const teams = Object.entries(overview?.team_distribution || {});
  const maxCount = Math.max(...teams.map(([, c]) => c), 1);

  return (
    <div className="space-y-6">
      {/* Top KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: 'Active Members', value: overview?.total_active ?? 0, sub: `${overview?.total_archived ?? 0} archived` },
          { label: 'Core Committee', value: overview?.core_committee_count ?? 0, sub: 'Leadership roster' },
          { label: 'Flagged Duplicates', value: overview?.data_health?.flagged_duplicates ?? 0, sub: 'Review in Duplicates tab' },
          { label: 'Unread Inquiries', value: overview?.unread_messages ?? 0, sub: `${overview?.events_count ?? 0} active events` },
        ].map((c) => (
          <div key={c.label} className="rounded-2xl border border-tealDeep/12 bg-white p-5 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-tealPrimary">{c.label}</p>
            <p className="mt-2 font-serif text-3xl font-bold text-tealDeep">{c.value}</p>
            <p className="mt-1 text-xs text-charcoal/60">{c.sub}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Team Distribution */}
        <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card lg:col-span-6">
          <div className="flex items-center gap-2">
            <Users className="h-5 w-5 text-tealPrimary" />
            <h2 className="font-serif text-2xl font-bold text-tealDeep">Team-Wise Distribution</h2>
          </div>
          <div className="mt-5 space-y-4">
            {teams.map(([teamName, count]) => (
              <div key={teamName}>
                <div className="flex justify-between text-xs font-semibold text-charcoal">
                  <span>{teamName}</span>
                  <span className="text-tealDeep">{count} members</span>
                </div>
                <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-tealLight/60">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-tealPrimary to-tealDeep"
                    style={{ width: `${Math.round((count / maxCount) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="mt-6 rounded-xl bg-ivory p-4 border border-charcoal/5">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-tealDeep">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Source Data Completeness (Active Records)
            </p>
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-xs text-charcoal/80">
              <span>Missing Email: <strong>{overview?.data_health?.missing_email ?? 0}</strong></span>
              <span>Missing Phone: <strong>{overview?.data_health?.missing_phone ?? 0}</strong></span>
              <span>Missing Course: <strong>{overview?.data_health?.missing_course ?? 0}</strong></span>
              <span>Missing Year: <strong>{overview?.data_health?.missing_year ?? 0}</strong></span>
            </div>
          </div>
        </div>

        {/* Global Privacy & Contact Settings */}
        <form
          onSubmit={saveSettings}
          className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card lg:col-span-6 space-y-4"
        >
          <div className="flex items-center gap-2">
            <Lock className="h-5 w-5 text-tealPrimary" />
            <h2 className="font-serif text-2xl font-bold text-tealDeep">
              Public Privacy & Contact Settings
            </h2>
          </div>
          <p className="text-xs text-charcoal/70">
            Control whether public visitors can view member phone numbers and email addresses in the directory.
          </p>

          {msg && (
            <div className="flex items-center gap-2 rounded-xl bg-tealLight/50 px-3.5 py-2.5 text-xs font-medium text-tealDeep">
              <CheckCircle2 className="h-4 w-4" />
              {msg}
            </div>
          )}

          <label className="flex items-center justify-between rounded-xl border border-charcoal/10 bg-ivory/70 p-3.5 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-charcoal">Show Member Email Addresses Publicly</p>
              <p className="text-xs text-charcoal/60">Respects per-member visibility toggles.</p>
            </div>
            <input
              type="checkbox"
              checked={form.public_show_email}
              onChange={(e) => setForm({ ...form, public_show_email: e.target.checked })}
              className="h-4 w-4 accent-tealDeep"
            />
          </label>

          <label className="flex items-center justify-between rounded-xl border border-charcoal/10 bg-ivory/70 p-3.5 cursor-pointer">
            <div>
              <p className="text-sm font-semibold text-charcoal">Show Member Phone Numbers Publicly</p>
              <p className="text-xs text-charcoal/60">Recommended OFF unless explicitly authorized.</p>
            </div>
            <input
              type="checkbox"
              checked={form.public_show_phone}
              onChange={(e) => setForm({ ...form, public_show_phone: e.target.checked })}
              className="h-4 w-4 accent-tealDeep"
            />
          </label>

          <div className="pt-2 border-t border-charcoal/10 space-y-3">
            <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-tealPrimary">
              <Globe className="h-3.5 w-3.5" /> Official Forum Contact & Social Links (Optional)
            </p>
            <input
              type="email"
              value={form.official_email}
              onChange={(e) => setForm({ ...form, official_email: e.target.value })}
              placeholder="Official forum email (leave blank if none)"
              className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2 text-xs focus:border-tealPrimary focus:outline-none"
            />
            <div className="grid gap-3 sm:grid-cols-2">
              <input
                type="url"
                value={form.instagram_url}
                onChange={(e) => setForm({ ...form, instagram_url: e.target.value })}
                placeholder="Instagram URL (optional)"
                className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2 text-xs focus:border-tealPrimary focus:outline-none"
              />
              <input
                type="url"
                value={form.linkedin_url}
                onChange={(e) => setForm({ ...form, linkedin_url: e.target.value })}
                placeholder="LinkedIn URL (optional)"
                className="w-full rounded-xl border border-charcoal/15 px-3.5 py-2 text-xs focus:border-tealPrimary focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-full bg-tealDeep px-5 py-2.5 text-xs font-semibold text-white hover:bg-tealPrimary disabled:opacity-60"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? 'Saving...' : 'Save Settings'}
          </button>
        </form>
      </div>
    </div>
  );
}
