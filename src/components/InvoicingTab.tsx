import React, { useState, useMemo } from 'react';
import { 
  Receipt, 
  Plus, 
  HelpCircle, 
  AlertCircle, 
  CheckCircle2, 
  Clock, 
  FileText, 
  DollarSign, 
  TrendingUp,
  Building,
  Tag,
  Download,
  Eye,
  Check,
  Printer,
  X,
  Layers,
  ArrowUpRight,
  ShieldCheck,
  Building2,
  Calendar
} from 'lucide-react';
import { UserProfile, WorkCode, Client, TimesheetEntry } from '../types';

interface InvoicingTabProps {
  currentUser: UserProfile;
  workCodes: WorkCode[];
  clients: Client[];
  timesheets: TimesheetEntry[];
}

interface InvoiceItem {
  id: string;
  invoiceNo: string;
  clientName: string;
  workCodeString: string;
  workCodeId?: string;
  amount: number;
  issueDate: string;
  dueDate: string;
  status: 'paid' | 'pending' | 'overdue';
  paidDate?: string;
  paymentRef?: string;
}

const INITIAL_INVOICES: InvoiceItem[] = [
  {
    id: 'inv_1',
    invoiceNo: 'JPNR/2025/INV-041',
    clientName: 'Reliance Industries Limited',
    workCodeString: 'JPNR/2025/AUD-082 - FY24-25 Statutory Audit',
    amount: 850000,
    issueDate: '2025-08-15',
    dueDate: '2025-09-15',
    status: 'paid',
    paidDate: '2025-09-10',
    paymentRef: 'NEFT-HDFC-9102485',
  },
  {
    id: 'inv_2',
    invoiceNo: 'JPNR/2025/INV-042',
    clientName: 'Tata Consultancy Services Ltd',
    workCodeString: 'JPNR/2025/TAX-014 - Corporate Tax Advisory',
    amount: 420000,
    issueDate: '2025-08-28',
    dueDate: '2025-09-28',
    status: 'pending',
  },
  {
    id: 'inv_3',
    invoiceNo: 'JPNR/2025/INV-043',
    clientName: 'Infosys Limited',
    workCodeString: 'JPNR/2025/GST-039 - GST Annual Audit 9C',
    amount: 325000,
    issueDate: '2025-07-10',
    dueDate: '2025-08-10',
    status: 'overdue',
  },
];

export const InvoicingTab: React.FC<InvoicingTabProps> = ({
  currentUser,
  workCodes,
  clients,
  timesheets,
}) => {
  const [invoices, setInvoices] = useState<InvoiceItem[]>(INITIAL_INVOICES);
  const [activeSubTab, setActiveSubTab] = useState<'invoices' | 'wip'>('invoices');
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [previewInvoice, setPreviewInvoice] = useState<InvoiceItem | null>(null);

  // New Invoice Form
  const [selectedClientId, setSelectedClientId] = useState('');
  const [selectedWorkCodeId, setSelectedWorkCodeId] = useState('');
  const [billAmount, setBillAmount] = useState('');
  const [billNote, setBillNote] = useState('');
  const [formError, setFormError] = useState('');

  // Unbilled WIP Projects computation (InitBooks direct WIP to invoice capability)
  const unbilledProjects = useMemo(() => {
    return workCodes.filter(w => w.status === 'ongoing').map((wc) => {
      const loggedHours = timesheets
        .filter(t => t.workCodeId === wc.id && t.isBillable)
        .reduce((sum, t) => sum + t.hours, 0);

      const unbilledWip = loggedHours > 0 
        ? Math.round(loggedHours * 2600)
        : Math.round((wc.agreedFee || 150000) * 0.6);

      return {
        ...wc,
        loggedHours,
        unbilledWip,
      };
    });
  }, [workCodes, timesheets]);

  // Work codes for billing must be valid
  const eligibleWorkCodes = workCodes.filter((wc) =>
    selectedClientId ? wc.clientId === selectedClientId : true
  );

  const totalWip = unbilledProjects.reduce((acc, p) => acc + p.unbilledWip, 0);
  const totalBilled = invoices.reduce((acc, i) => acc + i.amount, 0);

  const handleOpenWipBilling = (wc: typeof unbilledProjects[0]) => {
    setSelectedClientId(wc.clientId);
    setSelectedWorkCodeId(wc.id);
    setBillAmount(String(wc.unbilledWip));
    setBillNote(`Interim professional fee for substantive audit procedures on ${wc.title}.`);
    setIsCreateModalOpen(true);
  };

  const handleMarkAsPaid = (invoiceId: string) => {
    setInvoices(prev => prev.map(inv => {
      if (inv.id === invoiceId) {
        return {
          ...inv,
          status: 'paid',
          paidDate: new Date().toISOString().split('T')[0],
          paymentRef: `NEFT-REC-${Math.floor(100000 + Math.random() * 900000)}`
        };
      }
      return inv;
    }));
  };

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedWorkCodeId) {
      setFormError('Please select a valid Work Code for this fee note.');
      return;
    }

    const targetWc = workCodes.find((w) => w.id === selectedWorkCodeId);
    const targetClient = clients.find((c) => c.id === selectedClientId) || {
      name: targetWc?.clientName || 'Client Entity',
    };

    const newInv: InvoiceItem = {
      id: `inv_${Date.now()}`,
      invoiceNo: `JPNR/2025/INV-${String(invoices.length + 44).padStart(3, '0')}`,
      clientName: targetClient.name,
      workCodeString: targetWc ? `${targetWc.code} - ${targetWc.title}` : 'Matter',
      workCodeId: targetWc?.id,
      amount: parseFloat(billAmount) || 100000,
      issueDate: new Date().toISOString().split('T')[0],
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().split('T')[0],
      status: 'pending',
    };

    setInvoices([newInv, ...invoices]);
    setIsCreateModalOpen(false);
    setBillAmount('');
    setBillNote('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>portal.jpnr.co.in</span>
            <span>/</span>
            <span className="text-slate-700 font-semibold">account</span>
            <span>/</span>
            <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">invoicing</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Invoicing & Unbilled WIP Ledger
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            GST compliant fee notes, timer-to-invoice billing, and accounts receivable.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentUser.role === 'admin' && (
            <button
              onClick={() => {
                setSelectedClientId('');
                setSelectedWorkCodeId('');
                setBillAmount('');
                setBillNote('');
                setIsCreateModalOpen(true);
              }}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700 shadow-xs cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Raise Fee Note / Invoice</span>
            </button>
          )}
        </div>
      </div>

      {/* SUMMARY STATS */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Unbilled Work in Progress (WIP)</div>
          <div className="text-2xl font-black text-slate-900 mt-1 font-mono">
            {currentUser.role === 'user' ? '₹ --,---' : `₹${totalWip.toLocaleString('en-IN')}`}
          </div>
          <div className="text-[11px] text-amber-600 font-medium mt-1">
            Accumulated from active billable engagements
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Total Invoiced to Date</div>
          <div className="text-2xl font-black text-emerald-700 mt-1 font-mono">
            {currentUser.role === 'user' ? '₹ --,---' : `₹${totalBilled.toLocaleString('en-IN')}`}
          </div>
          <div className="text-[11px] text-slate-400 font-medium mt-1">
            Across {invoices.length} issued fee notes
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="text-xs font-medium text-slate-500">Collection Status</div>
          <div className="text-2xl font-black text-slate-900 mt-1">
            {invoices.filter((i) => i.status === 'paid').length} Paid / {invoices.length} Total
          </div>
          <div className="text-[11px] text-slate-400 font-medium mt-1">
            {invoices.filter((i) => i.status === 'overdue').length} overdue for follow-up
          </div>
        </div>
      </div>

      {/* SUB-TABS: Issued Invoices vs Unbilled WIP */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setActiveSubTab('invoices')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'invoices'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Issued Invoices & Fee Notes ({invoices.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveSubTab('wip')}
          className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
            activeSubTab === 'wip'
              ? 'bg-blue-600 text-white shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
          }`}
        >
          <Layers className="w-3.5 h-3.5 text-amber-500" />
          <span>Unbilled Work In Progress ({unbilledProjects.length})</span>
        </button>
      </div>

      {/* VIEW 1: ISSUED INVOICES TABLE */}
      {activeSubTab === 'invoices' ? (
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 font-bold text-xs text-slate-700 flex items-center justify-between">
            <span>Fee Notes & Tax Invoices Registry</span>
            <span className="text-[11px] text-slate-500 font-normal">Click &quot;View Tax Invoice&quot; to inspect full CA billing memo</span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Invoice No</th>
                  <th className="py-3 px-4">Client Entity</th>
                  <th className="py-3 px-4">Work Code Mapping</th>
                  <th className="py-3 px-4 text-right">Fee Amount</th>
                  <th className="py-3 px-4">Issue Date</th>
                  <th className="py-3 px-4">Due Date</th>
                  <th className="py-3 px-4">Payment Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoices.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                      {inv.invoiceNo}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {inv.clientName}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-xs font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded">
                        {inv.workCodeString}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                      {currentUser.role === 'user' ? '₹ --,---' : `₹${inv.amount.toLocaleString('en-IN')}`}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{inv.issueDate}</td>
                    <td className="py-3.5 px-4 text-slate-600">{inv.dueDate}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold capitalize ${
                          inv.status === 'paid'
                            ? 'bg-emerald-100 text-emerald-800'
                            : inv.status === 'overdue'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {inv.status}
                      </span>
                      {inv.paidDate && (
                        <div className="text-[10px] text-slate-400 mt-0.5">Paid: {inv.paidDate}</div>
                      )}
                    </td>
                    <td className="py-3.5 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewInvoice(inv)}
                          className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs inline-flex items-center gap-1 transition-colors cursor-pointer"
                          title="View / Print Official CA Tax Invoice"
                        >
                          <Eye className="w-3 h-3 text-slate-500" />
                          <span>View Tax Invoice</span>
                        </button>
                        {inv.status !== 'paid' && currentUser.role === 'admin' && (
                          <button
                            type="button"
                            onClick={() => handleMarkAsPaid(inv.id)}
                            className="px-2 py-1 rounded bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold text-xs inline-flex items-center gap-1 border border-emerald-200 transition-colors cursor-pointer"
                            title="Record payment receipt"
                          >
                            <Check className="w-3 h-3 text-emerald-600" />
                            <span>Mark Paid</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* VIEW 2: UNBILLED WORK IN PROGRESS TABLE (InitBooks core feature) */
        <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50 font-bold text-xs text-slate-700 flex items-center justify-between">
            <span>Active Work in Progress (WIP) Awaiting Invoicing</span>
            <span className="text-[11px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded">
              Direct Timer-to-Invoice Workflow
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                <tr>
                  <th className="py-3 px-4">Work Code</th>
                  <th className="py-3 px-4">Client Entity</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4 text-right">Logged / Budgeted</th>
                  <th className="py-3 px-4 text-right">Accrued WIP Fee</th>
                  <th className="py-3 px-4">Lead Partner</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {unbilledProjects.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-indigo-700">
                      {p.code}
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-800">
                      {p.clientName}
                      <div className="text-[11px] text-slate-500 font-normal truncate max-w-xs">{p.title}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {p.department}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-slate-700">
                      {p.loggedHours} / {p.budgetedHours} hrs
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-emerald-800">
                      ₹{p.unbilledWip.toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 text-xs">
                      {p.partnerName}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      {currentUser.role === 'admin' ? (
                        <button
                          type="button"
                          onClick={() => handleOpenWipBilling(p)}
                          className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs inline-flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                        >
                          <span>Generate Invoice</span>
                          <ArrowUpRight className="w-3 h-3" />
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400">Admin Only</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* MODAL 1: RAISE FEE NOTE */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 mb-4">
              <h3 className="text-base font-bold text-slate-900">
                + Raise Fee Note / Invoice
              </h3>
              <button
                onClick={() => {
                  setIsCreateModalOpen(false);
                  setFormError('');
                }}
                className="text-slate-400 hover:text-slate-600 p-1 cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateInvoice} className="space-y-4">
              {formError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Client Entity <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={selectedClientId}
                  onChange={(e) => setSelectedClientId(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800"
                >
                  <option value="">-- Select Client --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Engagement Work Code <span className="text-red-500">*</span>
                  </label>
                </div>
                <select
                  required
                  value={selectedWorkCodeId}
                  onChange={(e) => setSelectedWorkCodeId(e.target.value)}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 font-medium"
                >
                  <option value="">-- Select Valid Work Code --</option>
                  {eligibleWorkCodes.map((wc) => (
                    <option key={wc.id} value={wc.id}>
                      {wc.code} - {wc.title} (Client: {wc.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Fee Note Amount (₹ INR) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="1000"
                  step="1000"
                  value={billAmount}
                  onChange={(e) => setBillAmount(e.target.value)}
                  placeholder="e.g. 250000"
                  className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Billing Remarks & Scope Summary
                </label>
                <textarea
                  rows={2}
                  value={billNote}
                  onChange={(e) => setBillNote(e.target.value)}
                  placeholder="e.g. Interim fee for completion of fieldwork verification and draft observations."
                  className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs cursor-pointer"
                >
                  Generate Fee Note
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: OFFICIAL CA TAX INVOICE PREVIEW MODAL (InitBooks Core Feature) */}
      {previewInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            {/* Action Bar */}
            <div className="bg-slate-800 text-white px-6 py-3 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-indigo-400" />
                <span className="font-bold text-xs uppercase tracking-wider">Official Chartered Accountant Tax Invoice</span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-3 py-1 bg-slate-700 hover:bg-slate-600 rounded text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewInvoice(null)}
                  className="p-1 text-slate-400 hover:text-white rounded transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Document */}
            <div className="p-8 max-h-[80vh] overflow-y-auto space-y-6 text-slate-800 text-xs">
              {/* Letterhead */}
              <div className="flex justify-between items-start border-b-2 border-slate-900 pb-5">
                <div>
                  <h1 className="text-lg font-black text-slate-900 uppercase tracking-tight">
                    JPNR Corporate Consultants Pvt Ltd
                  </h1>
                  <p className="text-slate-600 font-medium">Chartered Accountants & Financial Advisors</p>
                  <div className="mt-2 space-y-0.5 text-[11px] text-slate-500">
                    <p>ICAI Firm Registration No. (FRN): <strong className="text-slate-800">014829N</strong></p>
                    <p>GSTIN: <strong className="text-slate-800">07AAACJ8291Q1ZP</strong> | PAN: <strong className="text-slate-800">AAACJ8291Q</strong></p>
                    <p>402, Barakhamba Road, Connaught Place, New Delhi - 110001</p>
                  </div>
                </div>
                <div className="text-right">
                  <div className="inline-block px-3 py-1 rounded bg-slate-100 font-bold text-slate-900 text-xs uppercase">
                    TAX INVOICE
                  </div>
                  <div className="mt-2 font-mono font-bold text-sm text-slate-900">{previewInvoice.invoiceNo}</div>
                  <div className="text-[11px] text-slate-500 mt-1">Date: {previewInvoice.issueDate}</div>
                  <div className="text-[11px] text-slate-500">Due: {previewInvoice.dueDate}</div>
                </div>
              </div>

              {/* Bill To & Matter */}
              <div className="grid grid-cols-2 gap-6 bg-slate-50 p-4 rounded-xl border border-slate-200">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">BILLED TO (CLIENT):</div>
                  <div className="font-bold text-sm text-slate-900">{previewInvoice.clientName}</div>
                  <div className="text-[11px] text-slate-600 mt-1">Registered Corporate Client</div>
                  <div className="text-[11px] text-slate-500">Place of Supply: Delhi (07)</div>
                </div>
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">ENGAGEMENT PARTICULARS:</div>
                  <div className="font-semibold text-slate-800">{previewInvoice.workCodeString}</div>
                  <div className="text-[11px] text-slate-500 mt-1">SAC Code: <strong>9982</strong> (Legal & Accounting Services)</div>
                  <div className="mt-2">
                    Status: <span className="font-bold uppercase text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded text-[10px]">{previewInvoice.status}</span>
                  </div>
                </div>
              </div>

              {/* Services Table */}
              <div className="rounded-xl border border-slate-200 overflow-hidden">
                <table className="w-full text-left">
                  <thead className="bg-slate-100 text-slate-700 font-bold text-[11px] uppercase">
                    <tr>
                      <th className="py-2.5 px-3">Description of Services</th>
                      <th className="py-2.5 px-3">SAC</th>
                      <th className="py-2.5 px-3 text-right">Taxable Value</th>
                      <th className="py-2.5 px-3 text-right">CGST (9%)</th>
                      <th className="py-2.5 px-3 text-right">SGST (9%)</th>
                      <th className="py-2.5 px-3 text-right">Total (INR ₹)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono">
                    {(() => {
                      const total = previewInvoice.amount;
                      const base = Math.round(total / 1.18);
                      const tax = Math.round(base * 0.09);
                      return (
                        <tr>
                          <td className="py-3 px-3 font-sans">
                            <span className="font-bold text-slate-900">Professional Services</span>
                            <p className="text-[10px] text-slate-500 font-sans mt-0.5">{previewInvoice.workCodeString}</p>
                          </td>
                          <td className="py-3 px-3 text-slate-600">9982</td>
                          <td className="py-3 px-3 text-right">₹{base.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-3 text-right">₹{tax.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-3 text-right">₹{tax.toLocaleString('en-IN')}</td>
                          <td className="py-3 px-3 text-right font-bold text-slate-900">₹{total.toLocaleString('en-IN')}</td>
                        </tr>
                      );
                    })()}
                  </tbody>
                </table>
              </div>

              {/* Bank & Remittance Information */}
              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-slate-200">
                <div className="space-y-1 text-[11px] text-slate-600 bg-slate-50/70 p-3 rounded-xl border border-slate-200">
                  <div className="font-bold text-slate-900 mb-1">REMITTANCE BANK DETAILS:</div>
                  <p>Account Name: <strong>JPNR Corporate Consultants Pvt Ltd</strong></p>
                  <p>Bank: <strong>HDFC Bank Ltd, Barakhamba Branch</strong></p>
                  <p>Account Number: <strong className="font-mono">50200038910482</strong></p>
                  <p>IFSC Code: <strong className="font-mono">HDFC0000003</strong></p>
                </div>

                <div className="text-right space-y-1 pt-2">
                  <div className="text-slate-500">For JPNR Corporate Consultants Pvt Ltd</div>
                  <div className="h-10"></div>
                  <div className="font-bold text-slate-900">CA Vikas Singhania</div>
                  <div className="text-[11px] text-slate-500">Managing Partner (M.No. 082491)</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
