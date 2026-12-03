import { useState } from 'react';
import { CheckCircle2, Download, FileSpreadsheet, Upload } from 'lucide-react';
import { apiRequest } from '../../api/client';

export default function AdminExcelTab({ onDataChanged }) {
  const [file, setFile] = useState(null);
  const [inspection, setInspection] = useState(null);
  const [importSummary, setImportSummary] = useState(null);
  const [mode, setMode] = useState('skip_duplicates');
  const [confirmReplace, setConfirmReplace] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleInspect = async () => {
    if (!file) return;
    setLoading(true);
    setError('');
    setImportSummary(null);
    try {
      const fd = new FormData();
      fd.append('file', file);
      const res = await apiRequest('/api/admin/excel/inspect', { method: 'POST', body: fd });
      setInspection(res);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleImport = async () => {
    if (!file) return;
    if (mode === 'replace_all' && !confirmReplace) {
      setError('Please check the confirmation box before replacing existing records.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('file', file);
      fd.append('mode', mode);
      fd.append('confirm_replace', String(confirmReplace));
      const res = await apiRequest('/api/admin/excel/import', { method: 'POST', body: fd });
      setImportSummary(res);
      setInspection(null);
      onDataChanged?.();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleExport = async (includeArchived) => {
    const blob = await apiRequest(`/api/admin/excel/export?include_archived=${includeArchived}`, {
      responseType: 'blob',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = includeArchived ? 'Alankaar_Directory_Full.xlsx' : 'Alankaar_Directory_Active.xlsx';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Export Card */}
      <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="h-5 w-5 text-tealPrimary" />
            <h2 className="font-serif text-2xl font-bold text-tealDeep">Export Member Directory</h2>
          </div>
          <p className="mt-1 text-xs text-charcoal/70">
            Generate a formatted multi-sheet Excel workbook containing team sections, live summary metrics, and flat directory data.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleExport(false)}
            className="inline-flex items-center gap-1.5 rounded-full bg-tealDeep px-4 py-2.5 text-xs font-semibold text-white hover:bg-tealPrimary"
          >
            <Download className="h-4 w-4" /> Export Active (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => handleExport(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-tealDeep/25 bg-ivory px-4 py-2.5 text-xs font-semibold text-tealDeep hover:bg-tealLight/60"
          >
            <Download className="h-4 w-4" /> Export All + Archived
          </button>
        </div>
      </div>

      {/* Import Card */}
      <div className="rounded-2xl border border-tealDeep/12 bg-white p-6 shadow-card space-y-5">
        <div>
          <h2 className="font-serif text-2xl font-bold text-tealDeep">Inspect & Import Excel Workbook</h2>
          <p className="mt-1 text-xs text-charcoal/70">
            Step 1: Inspect the workbook to verify sheets, column mappings, missing fields, and duplicate detection before modifying the database.
          </p>
        </div>

        {error && <div className="rounded-xl bg-red-50 p-3 text-xs text-red-800">{error}</div>}

        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-dashed border-tealDeep/35 bg-ivory px-4 py-2.5 text-xs font-semibold text-tealDeep">
            <Upload className="h-4 w-4" />
            <span>{file ? file.name : 'Select .xlsx workbook...'}</span>
            <input
              type="file"
              accept=".xlsx,.xlsm"
              className="hidden"
              onChange={(e) => {
                setFile(e.target.files?.[0] || null);
                setInspection(null);
                setImportSummary(null);
              }}
            />
          </label>

          <button
            type="button"
            disabled={!file || loading}
            onClick={handleInspect}
            className="rounded-full bg-tealDeep px-5 py-2.5 text-xs font-semibold text-white hover:bg-tealPrimary disabled:opacity-50"
          >
            {loading ? 'Processing...' : '1. Inspect Workbook'}
          </button>
        </div>

        {inspection && (
          <div className="rounded-2xl border border-tealDeep/20 bg-ivory p-5 space-y-4 text-xs">
            <h3 className="font-serif text-xl font-bold text-tealDeep">
              Inspection Report: {inspection.filename}
            </h3>
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="rounded-xl bg-white p-3">
                <p className="text-charcoal/60">Parsed Records</p>
                <p className="font-serif text-2xl font-bold text-tealDeep">{inspection.total_records}</p>
              </div>
              <div className="rounded-xl bg-white p-3">
                <p className="text-charcoal/60">Duplicates Found</p>
                <p className="font-serif text-2xl font-bold text-amber-700">{inspection.duplicate_count}</p>
              </div>
              <div className="rounded-xl bg-white p-3">
                <p className="text-charcoal/60">Missing Fields Rows</p>
                <p className="font-serif text-2xl font-bold text-charcoal">{inspection.rows_with_missing_fields}</p>
              </div>
              <div className="rounded-xl bg-white p-3">
                <p className="text-charcoal/60">Validation Warnings</p>
                <p className="font-serif text-2xl font-bold text-charcoal">{inspection.validation_warnings_count}</p>
              </div>
            </div>

            <div className="rounded-xl bg-white p-4">
              <p className="font-semibold text-tealDeep">Team Breakdown:</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {Object.entries(inspection.team_counts || {}).map(([t, c]) => (
                  <span key={t} className="rounded-full bg-tealLight/65 px-3 py-1 font-semibold text-tealDeep">
                    {t}: {c}
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2 border-t border-charcoal/10 pt-4">
              <p className="font-semibold text-tealDeep">2. Choose Import Mode & Confirm:</p>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value)}
                className="rounded-xl border border-charcoal/15 bg-white px-3 py-2"
              >
                <option value="skip_duplicates">Append New Members Only (Skip matching phone/email)</option>
                <option value="preserve_all">Import All Rows & Flag Duplicates</option>
                <option value="replace_all">Replace Entire Directory (Requires Explicit Confirmation)</option>
              </select>

              {mode === 'replace_all' && (
                <label className="flex items-center gap-2 text-red-700 font-semibold cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmReplace}
                    onChange={(e) => setConfirmReplace(e.target.checked)}
                  />
                  I explicitly confirm replacing all existing member records with this workbook.
                </label>
              )}

              <div>
                <button
                  type="button"
                  onClick={handleImport}
                  disabled={loading}
                  className="mt-2 rounded-full bg-emerald-700 px-5 py-2.5 font-semibold text-white hover:bg-emerald-800"
                >
                  Confirm & Execute Import
                </button>
              </div>
            </div>
          </div>
        )}

        {importSummary && (
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-5 text-xs text-emerald-950">
            <div className="flex items-center gap-2 font-bold text-sm">
              <CheckCircle2 className="h-5 w-5 text-emerald-700" />
              Import Completed: {importSummary.filename}
            </div>
            <p className="mt-2">
              Imported: <strong>{importSummary.imported_count}</strong> · Skipped:{' '}
              <strong>{importSummary.skipped_count}</strong> · Flagged Duplicates:{' '}
              <strong>{importSummary.duplicate_count}</strong>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
