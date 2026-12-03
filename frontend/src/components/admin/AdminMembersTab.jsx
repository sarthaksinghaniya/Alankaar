import { useEffect, useState } from 'react';
import { Archive, Edit3, Plus, RotateCcw, Search, Trash2, Upload, X } from 'lucide-react';
import { apiRequest } from '../../api/client';

const TEAMS = ['Core Team', 'Management Team', 'Creative Team', 'Technical Team', 'Media Team'];

const EMPTY_FORM = {
  full_name: '',
  team: 'Creative Team',
  designation: '',
  phone: '',
  email: '',
  academic_year: '',
  course: '',
  college: 'BBDU',
  is_core_committee: false,
  core_order: 100,
  show_phone: true,
  show_email: true,
};

export default function AdminMembersTab({ onDataChanged }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [team, setTeam] = useState('');
  const [status, setStatus] = useState('active');
  const [missingOnly, setMissingOnly] = useState(false);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const [confirmAction, setConfirmAction] = useState(null); // { type: 'archive'|'delete', member }

  const fetchMembers = () => {
    setLoading(true);
    const params = new URLSearchParams({ status });
    if (search.trim()) params.set('search', search.trim());
    if (team) params.set('team', team);
    if (missingOnly) params.set('missing_contact_only', 'true');
    apiRequest(`/api/admin/members?${params.toString()}`)
      .then(setMembers)
      .catch(() => setMembers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(fetchMembers, 180);
    return () => clearTimeout(t);
  }, [search, team, status, missingOnly]);

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setPhotoFile(null);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      full_name: m.full_name || '',
      team: m.team || 'Creative Team',
      designation: m.designation || '',
      phone: m.phone || '',
      email: m.email || '',
      academic_year: m.academic_year || '',
      course: m.course || '',
      college: m.college || '',
      is_core_committee: Boolean(m.is_core_committee),
      core_order: m.core_order ?? 100,
      show_phone: Boolean(m.show_phone),
      show_email: Boolean(m.show_email),
    });
    setPhotoFile(null);
    setError('');
    setModalOpen(true);
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      const payload = {
        ...form,
        designation: form.designation || null,
        phone: form.phone || null,
        email: form.email || null,
        academic_year: form.academic_year || null,
        course: form.course || null,
        college: form.college || null,
        core_order: Number(form.core_order) || 100,
      };
      let saved;
      if (editing) {
        saved = await apiRequest(`/api/admin/members/${editing.id}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
      } else {
        saved = await apiRequest('/api/admin/members', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
      }
      if (photoFile && saved?.id) {
        const fd = new FormData();
        fd.append('file', photoFile);
        await apiRequest(`/api/admin/members/${saved.id}/photo`, { method: 'POST', body: fd });
      }
      setModalOpen(false);
      fetchMembers();
      onDataChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRestore = async (m) => {
    await apiRequest(`/api/admin/members/${m.id}/restore`, { method: 'POST' });
    fetchMembers();
    onDataChanged?.();
  };

  const executeConfirm = async () => {
    if (!confirmAction) return;
    const { type, member } = confirmAction;
    if (type === 'archive') {
      await apiRequest(`/api/admin/members/${member.id}/archive`, { method: 'POST' });
    } else if (type === 'delete') {
      await apiRequest(`/api/admin/members/${member.id}`, { method: 'DELETE' });
    }
    setConfirmAction(null);
    fetchMembers();
    onDataChanged?.();
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 rounded-2xl border border-tealDeep/12 bg-white p-5 shadow-card sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-charcoal/45" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, phone, course..."
              className="w-full rounded-xl border border-charcoal/15 py-2 pl-9 pr-3 text-xs focus:border-tealPrimary focus:outline-none"
            />
          </div>
          <select
            value={team}
            onChange={(e) => setTeam(e.target.value)}
            className="rounded-xl border border-charcoal/15 px-3 py-2 text-xs focus:border-tealPrimary focus:outline-none"
          >
            <option value="">All Teams</option>
            {TEAMS.map((t) => (
              <option key={t} value={t}>{t}</option>
            ))}
          </select>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-charcoal/15 px-3 py-2 text-xs focus:border-tealPrimary focus:outline-none"
          >
            <option value="active">Active Roster</option>
            <option value="archived">Archived Records</option>
            <option value="all">All Records</option>
          </select>
          <label className="inline-flex items-center gap-1.5 text-xs text-charcoal/75 cursor-pointer">
            <input
              type="checkbox"
              checked={missingOnly}
              onChange={(e) => setMissingOnly(e.target.checked)}
              className="accent-tealDeep"
            />
            Missing Email/Phone
          </label>
        </div>

        <button
          type="button"
          onClick={openAdd}
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-tealDeep px-4 py-2.5 text-xs font-semibold text-white hover:bg-tealPrimary"
        >
          <Plus className="h-4 w-4" />
          Add Member
        </button>
      </div>

      {/* Data Table */}
      <div className="overflow-hidden rounded-2xl border border-tealDeep/12 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-charcoal/10 text-left text-xs">
            <thead className="bg-tealDeep text-white">
              <tr>
                <th className="px-4 py-3 font-semibold">Member</th>
                <th className="px-4 py-3 font-semibold">Team & Designation</th>
                <th className="px-4 py-3 font-semibold">Academic Details</th>
                <th className="px-4 py-3 font-semibold">Contact (Admin Only)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-charcoal/60">
                    Loading member records...
                  </td>
                </tr>
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-10 text-center text-charcoal/60">
                    No members match the current filter.
                  </td>
                </tr>
              ) : (
                members.map((m) => (
                  <tr key={m.id} className="hover:bg-ivory/70">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        {m.photo_url ? (
                          <img src={m.photo_url} alt={m.full_name} className="h-8 w-8 rounded-lg object-cover" />
                        ) : (
                          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-tealLight text-[11px] font-bold text-tealDeep">
                            {m.full_name?.[0]?.toUpperCase()}
                          </div>
                        )}
                        <div>
                          <p className="font-semibold text-charcoal">{m.full_name}</p>
                          {m.is_duplicate_flagged && (
                            <span className="inline-block rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-semibold text-amber-800">
                              Duplicate Flag
                            </span>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-tealDeep">{m.team}</p>
                      {m.designation && <p className="text-[11px] text-charcoal/65">{m.designation}</p>}
                    </td>
                    <td className="px-4 py-3">
                      <p>{m.course || <span className="text-charcoal/40">No course</span>}</p>
                      <p className="text-[11px] text-charcoal/60">
                        {[m.academic_year, m.college].filter(Boolean).join(' · ') || '—'}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <p>{m.phone || <span className="text-amber-700">No phone</span>}</p>
                      <p className="text-[11px] text-charcoal/65">{m.email || <span className="text-amber-700">No email</span>}</p>
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold capitalize ${
                          m.membership_status === 'active'
                            ? 'bg-emerald-50 text-emerald-800'
                            : 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {m.membership_status}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEdit(m)}
                          className="rounded-lg border border-charcoal/15 p-1.5 text-charcoal hover:bg-tealLight/50"
                          title="Edit member"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        {m.membership_status === 'active' ? (
                          <button
                            type="button"
                            onClick={() => setConfirmAction({ type: 'archive', member: m })}
                            className="rounded-lg border border-amber-200 p-1.5 text-amber-700 hover:bg-amber-50"
                            title="Archive member (soft delete)"
                          >
                            <Archive className="h-3.5 w-3.5" />
                          </button>
                        ) : (
                          <>
                            <button
                              type="button"
                              onClick={() => handleRestore(m)}
                              className="rounded-lg border border-emerald-200 p-1.5 text-emerald-700 hover:bg-emerald-50"
                              title="Restore member"
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'delete', member: m })}
                              className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                              title="Permanently delete"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm">
          <div className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-charcoal/10 pb-3">
              <h3 className="font-serif text-2xl font-bold text-tealDeep">
                {editing ? `Edit Member: ${editing.full_name}` : 'Add New ALANKAAR Member'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="rounded-full p-1 hover:bg-ivory">
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSave} className="mt-4 space-y-4 text-xs">
              {error && <div className="rounded-xl bg-red-50 p-3 text-red-800">{error}</div>}

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="font-semibold text-charcoal/75">Full Name *</label>
                  <input
                    required
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal/75">Team *</label>
                  <select
                    value={form.team}
                    onChange={(e) => setForm({ ...form, team: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  >
                    {TEAMS.map((t) => (
                      <option key={t} value={t}>{t}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="font-semibold text-charcoal/75">Designation / Position</label>
                  <input
                    value={form.designation}
                    onChange={(e) => setForm({ ...form, designation: e.target.value })}
                    placeholder="e.g. General Secretary, Team Lead"
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal/75">Contact Number (10 digits)</label>
                  <input
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal/75">Email Address</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal/75">Course</label>
                  <input
                    value={form.course}
                    onChange={(e) => setForm({ ...form, course: e.target.value })}
                    placeholder="e.g. B.Tech CSE, BBA, BCA"
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal/75">Academic Year</label>
                  <input
                    value={form.academic_year}
                    onChange={(e) => setForm({ ...form, academic_year: e.target.value })}
                    placeholder="e.g. 1st, 2nd, 3rd"
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal/75">College</label>
                  <input
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    placeholder="BBDU / BBDITM / BBDNIIT"
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-ivory p-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_core_committee}
                    onChange={(e) => setForm({ ...form, is_core_committee: e.target.checked })}
                    className="accent-tealDeep"
                  />
                  <span>Include in Core Committee</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.show_email}
                    onChange={(e) => setForm({ ...form, show_email: e.target.checked })}
                    className="accent-tealDeep"
                  />
                  <span>Allow Public Email (when global enabled)</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.show_phone}
                    onChange={(e) => setForm({ ...form, show_phone: e.target.checked })}
                    className="accent-tealDeep"
                  />
                  <span>Allow Public Phone (when global enabled)</span>
                </label>
                <div>
                  <label className="font-semibold text-charcoal/75">Profile Photograph</label>
                  <label className="mt-1 flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-tealDeep/30 bg-white px-3 py-1.5 text-tealDeep">
                    <Upload className="h-3.5 w-3.5" />
                    <span className="truncate">{photoFile ? photoFile.name : 'Choose image...'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => setPhotoFile(e.target.files?.[0] || null)}
                    />
                  </label>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="rounded-full border border-charcoal/15 px-4 py-2 font-semibold text-charcoal"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-full bg-tealDeep px-5 py-2 font-semibold text-white hover:bg-tealPrimary disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Update Member' : 'Create Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal */}
      {confirmAction && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-2xl font-bold text-tealDeep">
              {confirmAction.type === 'archive' ? 'Archive Member Record?' : 'Permanently Delete Record?'}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-charcoal/75">
              {confirmAction.type === 'archive'
                ? `Archiving "${confirmAction.member.full_name}" removes them from the public directory while preserving their historical record so it can be restored later.`
                : `Permanently deleting "${confirmAction.member.full_name}" cannot be undone.`}
            </p>
            <div className="mt-5 flex justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-full border border-charcoal/15 px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={executeConfirm}
                className={`rounded-full px-5 py-2 font-semibold text-white ${
                  confirmAction.type === 'archive' ? 'bg-amber-600 hover:bg-amber-700' : 'bg-red-600 hover:bg-red-700'
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
