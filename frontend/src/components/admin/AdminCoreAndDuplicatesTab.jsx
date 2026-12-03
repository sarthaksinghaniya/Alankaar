import { useEffect, useState } from 'react';
import { AlertTriangle, Archive, Award, Check, Save } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminCoreAndDuplicatesTab({ onDataChanged }) {
  const [coreMembers, setCoreMembers] = useState([]);
  const [duplicates, setDuplicates] = useState({ groups: [], flagged_members: [] });
  const [edits, setEdits] = useState({});
  const [savedId, setSavedId] = useState(null);

  const loadData = () => {
    apiRequest('/api/admin/members?status=active')
      .then((all) => {
        const core = all.filter((m) => m.is_core_committee || m.team === 'Core Team');
        setCoreMembers(core);
        const init = {};
        core.forEach((m) => {
          init[m.id] = { designation: m.designation || '', core_order: m.core_order ?? 100 };
        });
        setEdits(init);
      })
      .catch(() => {});

    apiRequest('/api/admin/duplicates')
      .then(setDuplicates)
      .catch(() => {});
  };

  useEffect(() => {
    loadData();
  }, []);

  const saveCoreRow = async (m) => {
    const row = edits[m.id] || {};
    await apiRequest(`/api/admin/members/${m.id}`, {
      method: 'PUT',
      body: JSON.stringify({
        designation: row.designation || null,
        core_order: Number(row.core_order) || 100,
        is_core_committee: true,
      }),
    });
    setSavedId(m.id);
    setTimeout(() => setSavedId(null), 1800);
    loadData();
    onDataChanged?.();
  };

  const archiveDuplicate = async (id) => {
    await apiRequest(`/api/admin/members/${id}/archive`, { method: 'POST' });
    loadData();
    onDataChanged?.();
  };

  const clearFlag = async (id) => {
    await apiRequest(`/api/admin/duplicates/${id}/clear-flag`, { method: 'POST' });
    loadData();
    onDataChanged?.();
  };

  return (
    <div className="space-y-8">
      {/* Core Committee Management */}
      <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <Award className="h-5 w-5 text-tealPrimary" />
          <h2 className="font-serif text-2xl font-bold text-tealDeep">
            Core Committee Designations & Hierarchy
          </h2>
        </div>
        <p className="mt-1 text-xs text-charcoal/70">
          Assign verified official positions (e.g., President, Vice President, General Secretary) and display rank.
          Members without a designation remain listed cleanly under Core Committee Members.
        </p>

        <div className="mt-5 overflow-x-auto">
          <table className="min-w-full divide-y divide-charcoal/10 text-left text-xs">
            <thead className="bg-ivory text-tealDeep">
              <tr>
                <th className="px-3 py-2.5 font-semibold">Name</th>
                <th className="px-3 py-2.5 font-semibold">Course / Year</th>
                <th className="px-3 py-2.5 font-semibold">Official Designation</th>
                <th className="px-3 py-2.5 font-semibold">Order</th>
                <th className="px-3 py-2.5 font-semibold text-right">Save</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-charcoal/5">
              {coreMembers.map((m) => (
                <tr key={m.id}>
                  <td className="px-3 py-2.5 font-semibold text-charcoal">{m.full_name}</td>
                  <td className="px-3 py-2.5 text-charcoal/70">
                    {[m.course, m.academic_year, m.college].filter(Boolean).join(' · ') || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <input
                      value={edits[m.id]?.designation ?? ''}
                      onChange={(e) =>
                        setEdits({
                          ...edits,
                          [m.id]: { ...edits[m.id], designation: e.target.value },
                        })
                      }
                      placeholder="Unassigned (no invented title)"
                      className="w-full max-w-xs rounded-lg border border-charcoal/15 px-2.5 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2.5 w-24">
                    <input
                      type="number"
                      value={edits[m.id]?.core_order ?? 100}
                      onChange={(e) =>
                        setEdits({
                          ...edits,
                          [m.id]: { ...edits[m.id], core_order: e.target.value },
                        })
                      }
                      className="w-20 rounded-lg border border-charcoal/15 px-2.5 py-1.5 text-xs"
                    />
                  </td>
                  <td className="px-3 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => saveCoreRow(m)}
                      className="inline-flex items-center gap-1 rounded-full bg-tealDeep px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-tealPrimary"
                    >
                      {savedId === m.id ? <Check className="h-3.5 w-3.5" /> : <Save className="h-3.5 w-3.5" />}
                      {savedId === m.id ? 'Saved' : 'Save'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Duplicate Detection Panel */}
      <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <h2 className="font-serif text-2xl font-bold text-tealDeep">
            Duplicate Record Detection
          </h2>
        </div>
        <p className="mt-1 text-xs text-charcoal/70">
          Automatically detected matching phone numbers or emails preserved from source data.
          Archive redundant copies or clear flags if intentional.
        </p>

        {duplicates.groups.length === 0 ? (
          <p className="mt-4 rounded-xl bg-emerald-50 p-4 text-xs font-medium text-emerald-800">
            No active duplicate phone or email groups detected.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {duplicates.groups.map((grp) => (
              <div key={grp.match_key} className="rounded-xl border border-amber-200 bg-amber-50/40 p-4">
                <p className="text-xs font-bold text-amber-900">
                  Matching Identifier: <code>{grp.match_key}</code> ({grp.members.length} records)
                </p>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {grp.members.map((m) => (
                    <div key={m.id} className="flex items-center justify-between rounded-xl bg-white p-3 border border-charcoal/10 text-xs">
                      <div>
                        <p className="font-semibold text-charcoal">{m.full_name} (ID #{m.id})</p>
                        <p className="text-charcoal/65">{m.team} · Row {m.source_row || '—'}</p>
                        <p className="text-charcoal/65">{m.phone} · {m.email}</p>
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <button
                          type="button"
                          onClick={() => archiveDuplicate(m.id)}
                          className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-amber-700"
                        >
                          <Archive className="h-3 w-3" /> Archive
                        </button>
                        {m.is_duplicate_flagged && (
                          <button
                            type="button"
                            onClick={() => clearFlag(m.id)}
                            className="rounded-lg border border-charcoal/15 px-2.5 py-1 text-[11px] font-semibold text-charcoal hover:bg-ivory"
                          >
                            Keep & Clear Flag
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
