import { useEffect, useState } from 'react';
import {
  Archive,
  Check,
  CheckSquare,
  Edit3,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Upload,
  UserMinus,
  X,
} from 'lucide-react';
import { apiRequest } from '../../api/client';

const TEAMS = ['Core Team', 'Management Team', 'Creative Team', 'Technical Team', 'Media Team'];

const EMPTY_FORM = {
  serial_no: '',
  full_name: '',
  team: 'Creative Team',
  designation: '',
  phone: '',
  email: '',
  academic_year: '',
  course: '',
  college: 'BBDU',
  membership_status: 'active',
  is_core_committee: false,
  core_order: 100,
  show_phone: true,
  show_email: true,
  is_duplicate_flagged: false,
};

export default function AdminMembersTab({ onDataChanged }) {
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [team, setTeam] = useState('');
  const [status, setStatus] = useState('active');
  const [missingOnly, setMissingOnly] = useState(false);

  // Inline quick-edit for Course & Year
  const [inlineEditId, setInlineEditId] = useState(null);
  const [inlineCourse, setInlineCourse] = useState('');
  const [inlineYear, setInlineYear] = useState('');

  // Bulk selection & bulk update bar
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkCourse, setBulkCourse] = useState('');
  const [bulkYear, setBulkYear] = useState('');
  const [bulkTeam, setBulkTeam] = useState('');
  const [bulkBusy, setBulkBusy] = useState(false);

  // Add / Edit anything modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [photoFile, setPhotoFile] = useState(null);
  const [removeExistingPhoto, setRemoveExistingPhoto] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [toast, setToast] = useState('');

  // Remove / Archive / Permanent delete confirmation modal
  const [removeModal, setRemoveModal] = useState(null); // member or { bulk: true, count }

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2800);
  };

  const fetchMembers = () => {
    setLoading(true);
    const params = new URLSearchParams({ status });
    if (search.trim()) params.set('search', search.trim());
    if (team) params.set('team', team);
    if (missingOnly) params.set('missing_contact_only', 'true');
    apiRequest(`/api/admin/members?${params.toString()}`)
      .then((rows) => {
        setMembers(rows);
        setSelectedIds((prev) => prev.filter((id) => rows.some((r) => r.id === id)));
      })
      .catch(() => setMembers([]))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    const t = setTimeout(fetchMembers, 180);
    return () => clearTimeout(t);
  }, [search, team, status, missingOnly]);

  const toggleSelectAll = () => {
    if (selectedIds.length === members.length && members.length > 0) {
      setSelectedIds([]);
    } else {
      setSelectedIds(members.map((m) => m.id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const startInlineEdit = (m) => {
    setInlineEditId(m.id);
    setInlineCourse(m.course || '');
    setInlineYear(m.academic_year || '');
  };

  const saveInlineEdit = async (m) => {
    await apiRequest(`/api/admin/members/${m.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        course: inlineCourse.trim() || null,
        academic_year: inlineYear.trim() || null,
      }),
    });
    setInlineEditId(null);
    fetchMembers();
    onDataChanged?.();
    showToast(`Updated course/year for ${m.full_name}.`);
  };

  const applyBulkUpdate = async (extraPayload = {}) => {
    if (selectedIds.length === 0) return;
    setBulkBusy(true);
    try {
      const payload = { member_ids: selectedIds, ...extraPayload };
      if (!extraPayload.action) {
        if (bulkCourse.trim()) payload.course = bulkCourse.trim();
        if (bulkYear.trim()) payload.academic_year = bulkYear.trim();
        if (bulkTeam) payload.team = bulkTeam;
      }
      const res = await apiRequest('/api/admin/members/bulk-update', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setBulkCourse('');
      setBulkYear('');
      setBulkTeam('');
      setSelectedIds([]);
      fetchMembers();
      onDataChanged?.();
      showToast(`Updated ${res.updated_count} member record(s).`);
    } finally {
      setBulkBusy(false);
    }
  };

  const openAdd = () => {
    setEditing(null);
    setForm(EMPTY_FORM);
    setPhotoFile(null);
    setRemoveExistingPhoto(false);
    setError('');
    setModalOpen(true);
  };

  const openEdit = (m) => {
    setEditing(m);
    setForm({
      serial_no: m.serial_no || '',
      full_name: m.full_name || '',
      team: m.team || 'Creative Team',
      designation: m.designation || '',
      phone: m.phone || '',
      email: m.email || '',
      academic_year: m.academic_year || '',
      course: m.course || '',
      college: m.college || '',
      membership_status: m.membership_status || 'active',
      is_core_committee: Boolean(m.is_core_committee),
      core_order: m.core_order ?? 100,
      show_phone: Boolean(m.show_phone),
      show_email: Boolean(m.show_email),
      is_duplicate_flagged: Boolean(m.is_duplicate_flagged),
    });
    setPhotoFile(null);
    setRemoveExistingPhoto(false);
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
        serial_no: form.serial_no || null,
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
        if (removeExistingPhoto && !photoFile) {
          await apiRequest(`/api/admin/members/${editing.id}/photo`, { method: 'DELETE' });
        }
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
      showToast(editing ? `Updated ${saved.full_name}.` : `Added ${saved.full_name}.`);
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
    showToast(`Restored ${m.full_name} to active roster.`);
  };

  const executeRemoval = async (mode) => {
    if (!removeModal) return;
    if (removeModal.bulk) {
      await applyBulkUpdate({ action: mode === 'delete' ? 'delete' : 'archive' });
      setRemoveModal(null);
      return;
    }
    const m = removeModal;
    if (mode === 'archive') {
      await apiRequest(`/api/admin/members/${m.id}/archive`, { method: 'POST' });
      showToast(`Archived ${m.full_name}.`);
    } else {
      await apiRequest(`/api/admin/members/${m.id}`, { method: 'DELETE' });
      showToast(`Permanently removed ${m.full_name}.`);
    }
    setRemoveModal(null);
    fetchMembers();
    onDataChanged?.();
  };

  return (
    <div className="space-y-4">
      {toast && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-semibold text-emerald-900">
          {toast}
        </div>
      )}

      {/* Search, Filters & Add Member */}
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
          className="inline-flex items-center justify-center gap-1.5 rounded-full bg-tealDeep px-5 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-tealPrimary"
        >
          <Plus className="h-4 w-4" />
          Add Member
        </button>
      </div>

      {/* Bulk Update Toolbar (appears when 1+ rows selected) */}
      {selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2.5 rounded-2xl border border-tealPrimary/30 bg-tealLight/60 px-4 py-3 text-xs">
          <span className="font-bold text-tealDeep">{selectedIds.length} selected:</span>
          <input
            type="text"
            value={bulkCourse}
            onChange={(e) => setBulkCourse(e.target.value)}
            placeholder="Set new Course (e.g. B.Tech CSE)"
            className="rounded-lg border border-tealDeep/20 bg-white px-2.5 py-1.5 text-xs"
          />
          <input
            type="text"
            value={bulkYear}
            onChange={(e) => setBulkYear(e.target.value)}
            placeholder="Set Year (e.g. 3rd)"
            className="w-32 rounded-lg border border-tealDeep/20 bg-white px-2.5 py-1.5 text-xs"
          />
          <select
            value={bulkTeam}
            onChange={(e) => setBulkTeam(e.target.value)}
            className="rounded-lg border border-tealDeep/20 bg-white px-2.5 py-1.5 text-xs"
          >
            <option value="">Keep Team</option>
            {TEAMS.map((t) => (
              <option key={t} value={t}>Move to {t}</option>
            ))}
          </select>
          <button
            type="button"
            disabled={bulkBusy || (!bulkCourse.trim() && !bulkYear.trim() && !bulkTeam)}
            onClick={() => applyBulkUpdate()}
            className="rounded-full bg-tealDeep px-4 py-1.5 font-semibold text-white hover:bg-tealPrimary disabled:opacity-50"
          >
            Apply Bulk Update
          </button>
          <button
            type="button"
            disabled={bulkBusy}
            onClick={() => setRemoveModal({ bulk: true, count: selectedIds.length })}
            className="inline-flex items-center gap-1 rounded-full bg-red-600 px-3.5 py-1.5 font-semibold text-white hover:bg-red-700"
          >
            <UserMinus className="h-3.5 w-3.5" />
            Remove Selected
          </button>
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="ml-auto text-charcoal/70 hover:underline"
          >
            Clear selection
          </button>
        </div>
      )}

      {/* Data Table */}
      <div className="overflow-hidden rounded-2xl border border-tealDeep/12 bg-white shadow-card">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-charcoal/10 text-left text-xs">
            <thead className="bg-tealDeep text-white">
              <tr>
                <th className="w-10 px-3 py-3">
                  <button
                    type="button"
                    onClick={toggleSelectAll}
                    aria-label="Select all visible members"
                    className="text-white/90 hover:text-white"
                  >
                    {selectedIds.length === members.length && members.length > 0 ? (
                      <CheckSquare className="h-4 w-4" />
                    ) : (
                      <Square className="h-4 w-4" />
                    )}
                  </button>
                </th>
                <th className="px-4 py-3 font-semibold">Member</th>
                <th className="px-4 py-3 font-semibold">Team & Designation</th>
                <th className="px-4 py-3 font-semibold">Course & Year (Quick Edit)</th>
                <th className="px-4 py-3 font-semibold">Contact (Admin Only)</th>
                <th className="px-4 py-3 font-semibold">Status</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-charcoal/60">
                    Loading member records...
                  </td>
                </tr>
              ) : members.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-charcoal/60">
                    No members match the current filter.
                  </td>
                </tr>
              ) : (
                members.map((m) => {
                  const checked = selectedIds.includes(m.id);
                  const isInline = inlineEditId === m.id;
                  return (
                    <tr key={m.id} className={`hover:bg-ivory/70 ${checked ? 'bg-tealLight/25' : ''}`}>
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => toggleSelectOne(m.id)}
                          aria-label={`Select ${m.full_name}`}
                          className="text-tealDeep"
                        >
                          {checked ? <CheckSquare className="h-4 w-4" /> : <Square className="h-4 w-4 text-charcoal/35" />}
                        </button>
                      </td>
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
                        {isInline ? (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <input
                              type="text"
                              value={inlineCourse}
                              onChange={(e) => setInlineCourse(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveInlineEdit(m);
                                if (e.key === 'Escape') setInlineEditId(null);
                              }}
                              placeholder="Course"
                              className="w-32 rounded-lg border border-tealPrimary px-2 py-1 text-xs"
                              autoFocus
                            />
                            <input
                              type="text"
                              value={inlineYear}
                              onChange={(e) => setInlineYear(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveInlineEdit(m);
                                if (e.key === 'Escape') setInlineEditId(null);
                              }}
                              placeholder="Year"
                              className="w-16 rounded-lg border border-tealPrimary px-2 py-1 text-xs"
                            />
                            <button
                              type="button"
                              onClick={() => saveInlineEdit(m)}
                              className="rounded-lg bg-tealDeep p-1 text-white"
                              title="Save course & year"
                            >
                              <Check className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setInlineEditId(null)}
                              className="rounded-lg border border-charcoal/15 p-1"
                              title="Cancel"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="group flex items-start justify-between gap-2">
                            <div>
                              <p>{m.course || <span className="text-charcoal/40">No course</span>}</p>
                              <p className="text-[11px] text-charcoal/60">
                                {[m.academic_year, m.college].filter(Boolean).join(' · ') || '—'}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => startInlineEdit(m)}
                              className="rounded px-1.5 py-0.5 text-[10px] font-semibold text-tealPrimary hover:bg-tealLight/60"
                              title="Quick update course & year"
                            >
                              Update Course
                            </button>
                          </div>
                        )}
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
                            className="inline-flex items-center gap-1 rounded-lg border border-tealDeep/20 bg-ivory px-2.5 py-1.5 text-[11px] font-semibold text-tealDeep hover:bg-tealLight/60"
                            title="Edit any field"
                          >
                            <Edit3 className="h-3 w-3" />
                            Edit
                          </button>
                          {m.membership_status === 'active' ? (
                            <button
                              type="button"
                              onClick={() => setRemoveModal(m)}
                              className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-2.5 py-1.5 text-[11px] font-semibold text-red-700 hover:bg-red-50"
                              title="Remove or archive member"
                            >
                              <UserMinus className="h-3 w-3" />
                              Remove
                            </button>
                          ) : (
                            <>
                              <button
                                type="button"
                                onClick={() => handleRestore(m)}
                                className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-50"
                                title="Restore member"
                              >
                                <RotateCcw className="h-3 w-3" />
                                Restore
                              </button>
                              <button
                                type="button"
                                onClick={() => setRemoveModal(m)}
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
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Anything Modal */}
      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm">
          <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-charcoal/10 pb-3">
              <div>
                <h3 className="font-serif text-2xl font-bold text-tealDeep">
                  {editing ? `Update Member: ${editing.full_name}` : 'Add New ALANKAAR Member'}
                </h3>
                <p className="text-[11px] text-charcoal/60">
                  Update any member detail, course, team, designation, status, photo, or privacy settings.
                </p>
              </div>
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
                    placeholder="e.g. 1st, 2nd, 3rd, 2026"
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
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
                  <label className="font-semibold text-charcoal/75">College</label>
                  <input
                    value={form.college}
                    onChange={(e) => setForm({ ...form, college: e.target.value })}
                    placeholder="BBDU / BBDITM / BBDNIIT"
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
                  <label className="font-semibold text-charcoal/75">Serial No. (Optional)</label>
                  <input
                    value={form.serial_no}
                    onChange={(e) => setForm({ ...form, serial_no: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  />
                </div>
                <div>
                  <label className="font-semibold text-charcoal/75">Membership Status</label>
                  <select
                    value={form.membership_status}
                    onChange={(e) => setForm({ ...form, membership_status: e.target.value })}
                    className="mt-1 w-full rounded-xl border border-charcoal/15 px-3 py-2"
                  >
                    <option value="active">Active</option>
                    <option value="archived">Archived</option>
                  </select>
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-ivory p-3.5">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.is_core_committee}
                    onChange={(e) => setForm({ ...form, is_core_committee: e.target.checked })}
                    className="accent-tealDeep"
                  />
                  <span>Include in Core Committee</span>
                </label>
                <div className="flex items-center gap-2">
                  <label className="font-semibold text-charcoal/75">Core Hierarchy Rank:</label>
                  <input
                    type="number"
                    value={form.core_order}
                    onChange={(e) => setForm({ ...form, core_order: e.target.value })}
                    className="w-20 rounded-lg border border-charcoal/15 bg-white px-2 py-1"
                  />
                </div>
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
                {editing?.is_duplicate_flagged && (
                  <label className="flex items-center gap-2 cursor-pointer sm:col-span-2 text-amber-800">
                    <input
                      type="checkbox"
                      checked={form.is_duplicate_flagged}
                      onChange={(e) => setForm({ ...form, is_duplicate_flagged: e.target.checked })}
                      className="accent-amber-600"
                    />
                    <span>Flagged as Duplicate (uncheck to clear flag)</span>
                  </label>
                )}
                <div className="sm:col-span-2 flex flex-wrap items-center gap-3 pt-1">
                  <label className="flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-tealDeep/30 bg-white px-3 py-1.5 text-tealDeep">
                    <Upload className="h-3.5 w-3.5" />
                    <span className="truncate">{photoFile ? photoFile.name : 'Upload New Profile Photo...'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="hidden"
                      onChange={(e) => {
                        setPhotoFile(e.target.files?.[0] || null);
                        setRemoveExistingPhoto(false);
                      }}
                    />
                  </label>
                  {editing?.photo_url && !photoFile && (
                    <label className="flex items-center gap-1.5 text-red-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={removeExistingPhoto}
                        onChange={(e) => setRemoveExistingPhoto(e.target.checked)}
                      />
                      <span>Remove existing photograph</span>
                    </label>
                  )}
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
                  className="rounded-full bg-tealDeep px-6 py-2 font-semibold text-white hover:bg-tealPrimary disabled:opacity-60"
                >
                  {saving ? 'Saving...' : editing ? 'Save All Changes' : 'Create Member'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Remove / Archive Confirmation Modal */}
      {removeModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-charcoal/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
            <h3 className="font-serif text-2xl font-bold text-tealDeep">
              {removeModal.bulk
                ? `Remove ${removeModal.count} Selected Members?`
                : `Remove "${removeModal.full_name}"?`}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-charcoal/75">
              Choose whether to <strong>Archive</strong> (recommended: preserves historical records and allows restoration later) or <strong>Permanently Delete</strong> from the database.
            </p>
            <div className="mt-5 flex flex-wrap justify-end gap-2 text-xs">
              <button
                type="button"
                onClick={() => setRemoveModal(null)}
                className="rounded-full border border-charcoal/15 px-4 py-2 font-semibold"
              >
                Cancel
              </button>
              {(removeModal.bulk || removeModal.membership_status === 'active') && (
                <button
                  type="button"
                  onClick={() => executeRemoval('archive')}
                  className="inline-flex items-center gap-1 rounded-full bg-amber-600 px-4 py-2 font-semibold text-white hover:bg-amber-700"
                >
                  <Archive className="h-3.5 w-3.5" />
                  Archive (Soft Delete)
                </button>
              )}
              <button
                type="button"
                onClick={() => executeRemoval('delete')}
                className="inline-flex items-center gap-1 rounded-full bg-red-600 px-4 py-2 font-semibold text-white hover:bg-red-700"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Delete Permanently
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
