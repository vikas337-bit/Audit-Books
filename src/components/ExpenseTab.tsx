import React, { useState } from 'react';
import { 
  Receipt, 
  Plus, 
  Search, 
  Filter, 
  IndianRupee, 
  CheckCircle2, 
  Clock, 
  AlertCircle, 
  FileText, 
  Briefcase, 
  User, 
  Building2, 
  Check, 
  X, 
  Download,
  Calendar,
  CreditCard,
  ShieldCheck
} from 'lucide-react';
import { ExpenseItem, ExpenseCategory, ExpenseStatus, UserProfile, WorkCode, Client } from '../types';
import { storageService } from '../services/storageService';

interface ExpenseTabProps {
  currentUser: UserProfile;
  expenses: ExpenseItem[];
  workCodes: WorkCode[];
  clients: Client[];
  users: UserProfile[];
  onNavigateTab: (tab: string) => void;
}

export const ExpenseTab: React.FC<ExpenseTabProps> = ({
  currentUser,
  expenses,
  workCodes,
  clients,
  users,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [billableFilter, setBillableFilter] = useState<string>('all'); // 'all' | 'billable' | 'overhead'
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);

  // Form State
  const [newTitle, setNewTitle] = useState('');
  const [newWorkCodeId, setNewWorkCodeId] = useState(workCodes[0]?.id || '');
  const [newCategory, setNewCategory] = useState<ExpenseCategory>('Travel & Conveyance');
  const [newAmount, setNewAmount] = useState<number | ''>('');
  const [newDate, setNewDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [newBillable, setNewBillable] = useState(true);
  const [newReceiptRef, setNewReceiptRef] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Currency Formatter
  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // KPI Metrics
  const totalIncurred = expenses.reduce((sum, e) => sum + e.amount, 0);
  const clientBillableTotal = expenses.filter(e => e.billableToClient).reduce((sum, e) => sum + e.amount, 0);
  const pendingApprovalTotal = expenses.filter(e => e.status === 'submitted').reduce((sum, e) => sum + e.amount, 0);
  const reimbursedTotal = expenses.filter(e => e.status === 'reimbursed' || e.status === 'approved').reduce((sum, e) => sum + e.amount, 0);

  // Filtered list
  const filteredExpenses = expenses.filter(e => {
    const matchesSearch = 
      e.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.workCodeCode.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.clientName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      e.incurredByName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (e.receiptRef && e.receiptRef.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesStatus = statusFilter === 'all' || e.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || e.category === categoryFilter;
    
    let matchesBillable = true;
    if (billableFilter === 'billable') matchesBillable = e.billableToClient === true;
    if (billableFilter === 'overhead') matchesBillable = e.billableToClient === false;

    return matchesSearch && matchesStatus && matchesCategory && matchesBillable;
  });

  const handleCreateExpense = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle || !newWorkCodeId || !newAmount) return;

    const selectedCode = workCodes.find(w => w.id === newWorkCodeId);

    const newExpenseItem: ExpenseItem = {
      id: `exp_${Date.now()}`,
      title: newTitle,
      workCodeId: newWorkCodeId,
      workCodeCode: selectedCode?.code || 'JPNR/2025/GEN-001',
      clientId: selectedCode?.clientId || '',
      clientName: selectedCode?.clientName || 'Client Entity',
      category: newCategory,
      amount: Number(newAmount),
      date: newDate,
      incurredById: currentUser.id,
      incurredByName: currentUser.name,
      billableToClient: newBillable,
      receiptRef: newReceiptRef || undefined,
      status: 'submitted', // submitted for partner approval
      notes: newNotes,
      createdAt: new Date().toISOString().split('T')[0],
    };

    storageService.addExpense(newExpenseItem);
    setIsRecordModalOpen(false);
    setNewTitle('');
    setNewAmount('');
    setNewReceiptRef('');
    setNewNotes('');
  };

  const handleApprove = (expenseId: string) => {
    storageService.updateExpenseStatus(expenseId, 'approved', currentUser.name);
  };

  const handleReject = (expenseId: string) => {
    storageService.updateExpenseStatus(expenseId, 'rejected', currentUser.name);
  };

  const handleMarkReimbursed = (expenseId: string) => {
    storageService.updateExpenseStatus(expenseId, 'reimbursed');
  };

  const getStatusBadge = (status: ExpenseStatus) => {
    switch (status) {
      case 'draft':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      case 'submitted':
        return 'bg-amber-100 text-amber-800 border-amber-200';
      case 'approved':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'reimbursed':
        return 'bg-emerald-100 text-emerald-800 border-emerald-200';
      case 'rejected':
        return 'bg-rose-100 text-rose-800 border-rose-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* HEADER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>portal.jpnr.co.in</span>
            <span>/</span>
            <span className="text-slate-700 font-semibold">account</span>
            <span>/</span>
            <span className="text-indigo-600 font-semibold">expense</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
            <Receipt className="h-6 w-6 text-indigo-700" />
            Disbursements & Practice Expense Claims
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Record client-reimbursable out-of-pocket expenses, statutory ROC/court filing challans, and staff travel claims.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setIsRecordModalOpen(true)}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors shadow-xs"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>+ Record Expense Claim</span>
          </button>
        </div>
      </div>

      {/* KPI METRIC CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-slate-500 text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>Total Incurred</span>
            <IndianRupee className="h-4 w-4 text-slate-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {formatINR(totalIncurred)}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Across {expenses.length} recorded expense vouchers
          </div>
        </div>

        <div className="bg-white rounded-xl border border-blue-200 bg-blue-50/20 p-4 shadow-2xs">
          <div className="text-blue-700 text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>Client Billable (Out-of-Pocket)</span>
            <Briefcase className="h-4 w-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-blue-900 mt-2">
            {formatINR(clientBillableTotal)}
          </div>
          <div className="text-[11px] text-blue-700/80 mt-1">
            Eligible to add on client fee notes
          </div>
        </div>

        <div className="bg-white rounded-xl border border-amber-200 bg-amber-50/20 p-4 shadow-2xs">
          <div className="text-amber-700 text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>Pending Partner Approval</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-800 mt-2">
            {formatINR(pendingApprovalTotal)}
          </div>
          <div className="text-[11px] text-amber-700/80 mt-1">
            {expenses.filter(e => e.status === 'submitted').length} claims awaiting review
          </div>
        </div>

        <div className="bg-white rounded-xl border border-emerald-200 bg-emerald-50/20 p-4 shadow-2xs">
          <div className="text-emerald-700 text-xs font-bold uppercase tracking-wider flex items-center justify-between">
            <span>Approved / Reimbursed</span>
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-800 mt-2">
            {formatINR(reimbursedTotal)}
          </div>
          <div className="text-[11px] text-emerald-700/80 mt-1">
            Cleared for settlement
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search expenses, receipt #, or clients..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Category Filter */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Expense Categories</option>
            <option value="Travel & Conveyance">Travel & Conveyance</option>
            <option value="ROC & MCA Filing Fees">ROC & MCA Filing Fees</option>
            <option value="Stamp Duty & Legal Charges">Stamp Duty & Legal Charges</option>
            <option value="Professional Sub-contracting">Professional Sub-contracting</option>
            <option value="Printing & Workpaper Stationery">Printing & Stationery</option>
            <option value="Client Hospitality & Meals">Client Hospitality</option>
          </select>

          {/* Billable filter */}
          <select
            value={billableFilter}
            onChange={(e) => setBillableFilter(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Types</option>
            <option value="billable">Billable to Client Only</option>
            <option value="overhead">Firm Overhead Only</option>
          </select>

          {/* Status Filter */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="py-1.5 px-2.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Statuses</option>
            <option value="submitted">Submitted (Pending)</option>
            <option value="approved">Approved</option>
            <option value="reimbursed">Reimbursed</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* EXPENSES TABLE */}
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
              <tr>
                <th className="p-3.5">Expense Description</th>
                <th className="p-3.5">Engagement Work Code & Client</th>
                <th className="p-3.5">Category</th>
                <th className="p-3.5">Claimed By</th>
                <th className="p-3.5">Date</th>
                <th className="p-3.5">Amount (INR)</th>
                <th className="p-3.5">Billable?</th>
                <th className="p-3.5">Status</th>
                <th className="p-3.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredExpenses.length === 0 ? (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400">
                    No expense vouchers matching the selected filters.
                  </td>
                </tr>
              ) : (
                filteredExpenses.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="p-3.5 max-w-xs">
                      <div className="font-bold text-slate-900 leading-snug">{exp.title}</div>
                      {exp.receiptRef && (
                        <div className="text-[10px] text-indigo-600 font-mono mt-0.5">
                          Ref / Receipt: {exp.receiptRef}
                        </div>
                      )}
                      {exp.notes && (
                        <div className="text-[11px] text-slate-500 mt-0.5 line-clamp-1">{exp.notes}</div>
                      )}
                    </td>
                    <td className="p-3.5">
                      <div className="font-mono text-indigo-700 font-bold text-[11px]">{exp.workCodeCode}</div>
                      <div className="text-slate-600 text-[11px]">{exp.clientName}</div>
                    </td>
                    <td className="p-3.5 text-slate-700">{exp.category}</td>
                    <td className="p-3.5">
                      <div className="font-medium text-slate-900">{exp.incurredByName}</div>
                      {exp.approvedBy && (
                        <div className="text-[10px] text-emerald-600">Appr: {exp.approvedBy}</div>
                      )}
                    </td>
                    <td className="p-3.5 text-slate-600 font-mono text-[11px]">{exp.date}</td>
                    <td className="p-3.5 font-bold text-slate-900 text-sm">
                      {formatINR(exp.amount)}
                    </td>
                    <td className="p-3.5">
                      {exp.billableToClient ? (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                          Billable
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-100 text-slate-600">
                          Firm Overhead
                        </span>
                      )}
                    </td>
                    <td className="p-3.5">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${getStatusBadge(exp.status)}`}>
                        {exp.status}
                      </span>
                    </td>
                    <td className="p-3.5 text-right">
                      {/* Partner / Manager Approval Actions */}
                      {(currentUser.role === 'admin' || currentUser.role === 'manager') && exp.status === 'submitted' ? (
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => handleApprove(exp.id)}
                            className="p-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 transition-colors"
                            title="Approve Claim"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleReject(exp.id)}
                            className="p-1 rounded bg-rose-50 text-rose-700 hover:bg-rose-100 transition-colors"
                            title="Reject Claim"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : exp.status === 'approved' && currentUser.role === 'admin' ? (
                        <button
                          onClick={() => handleMarkReimbursed(exp.id)}
                          className="px-2 py-1 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 text-[10px] font-bold"
                        >
                          Mark Paid
                        </button>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">—</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* RECORD NEW EXPENSE MODAL */}
      {isRecordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Receipt className="w-5 h-5 text-indigo-600" />
                Record Practice / Client Expense Claim
              </h3>
              <button 
                onClick={() => setIsRecordModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateExpense} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Expense Purpose / Item Description <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. MCA-21 Portal Form AOC-4 XBRL Filing Fee"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Engagement Work Code <span className="text-rose-500">*</span>
                </label>
                <select
                  required
                  value={newWorkCodeId}
                  onChange={(e) => setNewWorkCodeId(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none font-mono"
                >
                  {workCodes.map((wc) => (
                    <option key={wc.id} value={wc.id}>
                      {wc.code} - {wc.title} ({wc.clientName})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Expense Category</label>
                  <select
                    value={newCategory}
                    onChange={(e) => setNewCategory(e.target.value as ExpenseCategory)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  >
                    <option value="Travel & Conveyance">Travel & Conveyance</option>
                    <option value="ROC & MCA Filing Fees">ROC & MCA Filing Fees</option>
                    <option value="Stamp Duty & Legal Charges">Stamp Duty & Legal Charges</option>
                    <option value="Professional Sub-contracting">Professional Sub-contracting</option>
                    <option value="Printing & Workpaper Stationery">Printing & Stationery</option>
                    <option value="Client Hospitality & Meals">Client Hospitality & Meals</option>
                    <option value="Courier & Dispatch">Courier & Dispatch</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Amount (INR ₹) <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="12500"
                    value={newAmount}
                    onChange={(e) => setNewAmount(Number(e.target.value))}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Date Incurred</label>
                  <input
                    type="date"
                    required
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Receipt / Challan Ref #</label>
                  <input
                    type="text"
                    placeholder="CHALLAN-99231 or INVOICE-44"
                    value={newReceiptRef}
                    onChange={(e) => setNewReceiptRef(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none font-mono"
                  />
                </div>
              </div>

              {/* Billable toggle */}
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <div className="font-bold text-slate-800">Billable to Client Out-of-Pocket</div>
                  <div className="text-[11px] text-slate-500">
                    Include this disbursement as a reimbursable line item on client fee note.
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={newBillable}
                  onChange={(e) => setNewBillable(e.target.checked)}
                  className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Detailed Remarks / Vendor Info</label>
                <textarea
                  rows={2}
                  placeholder="Additional context or GSTIN of vendor..."
                  value={newNotes}
                  onChange={(e) => setNewNotes(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700"
                >
                  Submit Expense Claim
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
