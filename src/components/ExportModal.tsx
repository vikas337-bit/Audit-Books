import React, { useState } from 'react';
import { FileSpreadsheet, FileText, Download, X, Check, Filter } from 'lucide-react';
import { Client, WorkCode, TimesheetEntry } from '../types';
import { ExportService, ExportFilterOptions } from '../services/exportService';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  clients,
  workCodes,
  timesheets
}) => {
  const [selectedFormat, setSelectedFormat] = useState<'excel' | 'docx'>('excel');
  const [clientId, setClientId] = useState<string>('all');
  const [status, setStatus] = useState<ExportFilterOptions['status']>('all');
  const [downloadSuccess, setDownloadSuccess] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleExport = () => {
    const filters: ExportFilterOptions = {
      clientId,
      status
    };

    if (selectedFormat === 'excel') {
      ExportService.exportToExcel(clients, workCodes, timesheets, filters);
      setDownloadSuccess('Microsoft Excel (.xlsx) workbook downloaded successfully!');
    } else {
      ExportService.exportToWordDocx(clients, workCodes, timesheets, filters);
      setDownloadSuccess('Microsoft Word (.doc/.docx) audit report downloaded successfully!');
    }

    setTimeout(() => {
      setDownloadSuccess(null);
    }, 4000);
  };

  // Metrics for preview
  let previewWorkCodes = workCodes;
  if (clientId !== 'all') {
    previewWorkCodes = previewWorkCodes.filter(w => w.clientId === clientId);
  }
  if (status && status !== 'all') {
    if (status === 'billed') previewWorkCodes = previewWorkCodes.filter(w => w.status === 'billed');
    else if (status === 'unbilled') previewWorkCodes = previewWorkCodes.filter(w => w.status !== 'billed');
    else previewWorkCodes = previewWorkCodes.filter(w => w.status === status);
  }

  const billedSum = previewWorkCodes.filter(w => w.status === 'billed').reduce((acc, w) => acc + (w.billedAmount || w.agreedFee), 0);
  const unbilledSum = previewWorkCodes.filter(w => w.status !== 'billed').reduce((acc, w) => acc + w.agreedFee, 0);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div 
        id="export-modal-dialog"
        className="relative w-full max-w-xl rounded-xl bg-white p-6 shadow-2xl border border-slate-200"
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className="rounded-lg bg-emerald-100 p-2.5 text-emerald-800">
            <Download className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-slate-900">Export Practice & Client Data</h3>
            <p className="text-xs text-slate-500 font-medium">
              Export client data, billed vs un-billed engagements, and timesheet ledgers in Excel or DOCX
            </p>
          </div>
        </div>

        {downloadSuccess && (
          <div className="mb-4 rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-800 flex items-center gap-2">
            <Check className="h-4 w-4 text-emerald-600 shrink-0" />
            {downloadSuccess}
          </div>
        )}

        <div className="space-y-4 text-sm">
          {/* Format selection */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 uppercase tracking-wide mb-2">
              Select Output Format
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSelectedFormat('excel')}
                className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all ${
                  selectedFormat === 'excel'
                    ? 'border-emerald-600 bg-emerald-50/70 ring-2 ring-emerald-500/20 text-emerald-950'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <FileSpreadsheet className={`h-5 w-5 shrink-0 mt-0.5 ${selectedFormat === 'excel' ? 'text-emerald-700' : 'text-slate-400'}`} />
                <div>
                  <div className="font-bold text-xs">Microsoft Excel (.xlsx)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Structured multi-sheet workbook with Work Codes, Client Master, and Timesheet records.
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => setSelectedFormat('docx')}
                className={`flex items-start gap-3 p-3.5 rounded-lg border text-left transition-all ${
                  selectedFormat === 'docx'
                    ? 'border-blue-600 bg-blue-50/70 ring-2 ring-blue-500/20 text-blue-950'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                }`}
              >
                <FileText className={`h-5 w-5 shrink-0 mt-0.5 ${selectedFormat === 'docx' ? 'text-blue-700' : 'text-slate-400'}`} />
                <div>
                  <div className="font-bold text-xs">Word Document (.docx / .doc)</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    Formal JPNR Corporate Consultant practice audit report with letterhead, executive summary, and sign-offs.
                  </div>
                </div>
              </button>
            </div>
          </div>

          {/* Filters */}
          <div className="rounded-lg bg-slate-50 p-4 border border-slate-200 space-y-3">
            <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 uppercase tracking-wide">
              <Filter className="h-3.5 w-3.5 text-slate-500" />
              Filter Export Records
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Client Organization
                </label>
                <select
                  value={clientId}
                  onChange={(e) => setClientId(e.target.value)}
                  className="w-full text-xs rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                >
                  <option value="all">All Clients ({clients.length})</option>
                  {clients.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-600 mb-1">
                  Billing & Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as any)}
                  className="w-full text-xs rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-slate-800 focus:outline-hidden focus:ring-2 focus:ring-slate-900"
                >
                  <option value="all">All Engagements</option>
                  <option value="billed">Billed Only (Liquidated Fee Notes)</option>
                  <option value="unbilled">Un-Billed (All WIP)</option>
                  <option value="ongoing">Ongoing (In-Progress)</option>
                  <option value="closed">Closed (Completed, Pending Bill)</option>
                </select>
              </div>
            </div>

            {/* Real-time preview pill */}
            <div className="pt-2 border-t border-slate-200/80 flex items-center justify-between text-xs">
              <span className="text-slate-600">Matching Engagements: <strong className="text-slate-900">{previewWorkCodes.length}</strong></span>
              <div className="flex items-center gap-2">
                <span className="text-emerald-700 font-semibold">Billed: ₹{billedSum.toLocaleString('en-IN')}</span>
                <span className="text-amber-700 font-semibold">Unbilled WIP: ₹{unbilledSum.toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleExport}
            className="px-5 py-2 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs transition-colors flex items-center gap-2"
          >
            <Download className="h-4 w-4" />
            Download {selectedFormat === 'excel' ? 'Excel Spreadsheet' : 'Word Document'}
          </button>
        </div>
      </div>
    </div>
  );
};
