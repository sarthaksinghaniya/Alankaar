import { useEffect, useState } from 'react';
import { History, KeyRound, Mail } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminLogsInboxTab() {
  const [logs, setLogs] = useState([]);
  const [messages, setMessages] = useState([]);
  const [pwForm, setPwForm] = useState({ current_password: '', new_password: '' });
  const [pwMsg, setPwMsg] = useState('');

  const loadAll = () => {
    apiRequest('/api/admin/logs?limit=60').then(setLogs).catch(() => {});
    apiRequest('/api/admin/messages').then(setMessages).catch(() => {});
  };

  useEffect(() => {
    loadAll();
  }, []);

  const updateMsgStatus = async (id, status) => {
    await apiRequest(`/api/admin/messages/${id}?status=${status}`, { method: 'PUT' });
    loadAll();
  };

  const changePassword = async (e) => {
    e.preventDefault();
    setPwMsg('');
    try {
      const res = await apiRequest('/api/auth/change-password', {
        method: 'POST',
        body: JSON.stringify(pwForm),
      });
      setPwMsg(res.message);
      setPwForm({ current_password: '', new_password: '' });
    } catch (err) {
      setPwMsg(err.message);
    }
  };

  return (
    <div className="space-y-8">
      {/* Contact Inbox */}
      <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Mail className="h-5 w-5 text-tealPrimary" />
          <h2 className="font-serif text-2xl font-bold text-tealDeep">Contact Inquiries Inbox</h2>
        </div>

        {messages.length === 0 ? (
          <p className="mt-4 text-xs text-charcoal/65">No contact form submissions yet.</p>
        ) : (
          <div className="mt-4 space-y-3">
            {messages.map((m) => (
              <div key={m.id} className="rounded-xl border border-charcoal/10 bg-ivory/60 p-4 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-bold text-tealDeep">{m.subject}</p>
                    <p className="text-charcoal/70">
                      From: <strong>{m.name}</strong> ({m.email}) · {new Date(m.created_at).toLocaleString()}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="rounded-full bg-tealLight px-2.5 py-0.5 text-[10px] font-bold uppercase text-tealDeep">
                      {m.status}
                    </span>
                    {m.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => updateMsgStatus(m.id, 'resolved')}
                        className="rounded-full bg-tealDeep px-3 py-1 text-[11px] font-semibold text-white"
                      >
                        Mark Resolved
                      </button>
                    )}
                  </div>
                </div>
                <p className="mt-2 whitespace-pre-line text-charcoal/85">{m.message}</p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Activity Logs */}
      <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <History className="h-5 w-5 text-tealPrimary" />
          <h2 className="font-serif text-2xl font-bold text-tealDeep">Administrative Activity Logs</h2>
        </div>
        <div className="mt-4 max-h-96 overflow-y-auto divide-y divide-charcoal/5 text-xs">
          {logs.map((l) => (
            <div key={l.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="mr-2 rounded bg-tealLight px-2 py-0.5 text-[10px] font-bold text-tealDeep">
                  {l.action}
                </span>
                <span className="text-charcoal">{l.summary}</span>
              </div>
              <span className="text-[11px] text-charcoal/55">
                {l.admin_email} · {new Date(l.created_at).toLocaleString()}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Password Update */}
      <form onSubmit={changePassword} className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card max-w-lg space-y-3 text-xs">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-tealPrimary" />
          <h2 className="font-serif text-2xl font-bold text-tealDeep">Change Administrator Password</h2>
        </div>
        {pwMsg && <p className="rounded-lg bg-tealLight/50 p-2.5 font-medium text-tealDeep">{pwMsg}</p>}
        <input
          type="password"
          required
          placeholder="Current Password"
          value={pwForm.current_password}
          onChange={(e) => setPwForm({ ...pwForm, current_password: e.target.value })}
          className="w-full rounded-xl border border-charcoal/15 px-3 py-2"
        />
        <input
          type="password"
          required
          minLength={8}
          placeholder="New Password (min 8 characters)"
          value={pwForm.new_password}
          onChange={(e) => setPwForm({ ...pwForm, new_password: e.target.value })}
          className="w-full rounded-xl border border-charcoal/15 px-3 py-2"
        />
        <button type="submit" className="rounded-full bg-tealDeep px-5 py-2 font-semibold text-white">
          Update Password
        </button>
      </form>
    </div>
  );
}
