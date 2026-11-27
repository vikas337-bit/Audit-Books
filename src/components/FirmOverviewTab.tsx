import React from 'react';
import { 
  Building2, 
  ShieldCheck, 
  Award, 
  Users, 
  Briefcase, 
  Clock, 
  Receipt, 
  CheckCircle2, 
  HelpCircle, 
  FileText, 
  TrendingUp,
  MapPin,
  Mail,
  Phone,
  Calendar,
  Sparkles,
  Plus
} from 'lucide-react';
import { UserProfile, WorkCode, TimesheetEntry, Client } from '../types';

interface FirmOverviewTabProps {
  currentUser: UserProfile;
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
  clients: Client[];
  users: UserProfile[];
  onOpenCreateWorkCode?: () => void;
  onNavigateTab: (tab: string) => void;
}

export const FirmOverviewTab: React.FC<FirmOverviewTabProps> = ({
  currentUser,
  workCodes,
  timesheets,
  clients,
  users,
  onOpenCreateWorkCode,
  onNavigateTab,
}) => {
  const ongoingWorkCodes = workCodes.filter((w) => w.status === 'ongoing');
  const closedWorkCodes = workCodes.filter((w) => w.status === 'closed');
  const billedWorkCodes = workCodes.filter((w) => w.status === 'billed');

  const totalHours = timesheets.reduce((acc, t) => acc + t.hours, 0);
  const totalBillableHours = timesheets.filter((t) => t.isBillable).reduce((acc, t) => acc + t.hours, 0);
  const totalWipAmount = clients.reduce((acc, c) => acc + (c.unbilledAmount || 0), 0);
  const totalBilledAmount = clients.reduce((acc, c) => acc + (c.totalBilledAmount || 0), 0);

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>portal.jpnr.co.in</span>
            <span>/</span>
            <span className="text-slate-700 font-semibold">account</span>
            <span>/</span>
            <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">workspace</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2">
            Practice Overview & Firm Profile
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            JPNR Corporate Consultant Pvt Ltd • Practice Management Portal
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentUser.role === 'admin' && onOpenCreateWorkCode && (
            <button
              type="button"
              onClick={onOpenCreateWorkCode}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create Work Code</span>
            </button>
          )}
          <button
            onClick={() => onNavigateTab('time')}
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-700 text-xs font-semibold hover:bg-slate-50 shadow-2xs"
          >
            <Clock className="w-3.5 h-3.5" />
            <span>Open Today's Tracker</span>
          </button>
        </div>
      </div>

      {/* METRICS ROW */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Active Engagements</span>
            <Briefcase className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {ongoingWorkCodes.length} <span className="text-xs font-bold text-slate-400">matters</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            {closedWorkCodes.length} completed, {billedWorkCodes.length} billed
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Total Hours Booked</span>
            <Clock className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {totalHours.toFixed(1)} <span className="text-xs font-bold text-slate-400">hrs</span>
          </div>
          <div className="text-xs text-emerald-600 font-semibold mt-1 flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{Math.round((totalBillableHours / (totalHours || 1)) * 100)}% billable realization</span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Unbilled WIP Ledger</span>
            <Receipt className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {currentUser.role === 'user' ? '₹ --,---' : `₹${totalWipAmount.toLocaleString('en-IN')}`}
          </div>
          <div className="text-xs text-amber-700 font-medium mt-1">
            {currentUser.role === 'user' ? 'Masked for staff' : 'Awaiting fee note'}
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Practice Staff</span>
            <Users className="w-4 h-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {users.length} <span className="text-xs font-bold text-slate-400">professionals</span>
          </div>
          <div className="text-xs text-slate-500 mt-1">
            Across Audit, Tax, Advisory & Compliance
          </div>
        </div>
      </div>

      {/* FIRM IDENTITY & SETTINGS CARD */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left 2 Cols: Firm Details */}
        <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-slate-900 text-white font-serif font-black text-xl shadow-xs">
                JP
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  JPNR CORPORATE CONSULTANT PVT LTD
                </h3>
                <p className="text-xs text-slate-500">
                  Corporate Identity No (CIN): U74140MH2012PTC234567 • Established 2012
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              Active Practice
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">
                Managing Director / Lead Partner
              </div>
              <div className="font-bold text-slate-900">CA Vikas Singhania (Director, FCA)</div>
              <div className="text-slate-500">vikas.jpnr@gmail.com</div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">
                Registered Head Office
              </div>
              <div className="font-bold text-slate-900">Maker Chambers V, Nariman Point</div>
              <div className="text-slate-500">Mumbai, Maharashtra - 400021</div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">
                Statutory Identifiers
              </div>
              <div className="text-slate-700">PAN: <span className="font-mono font-bold text-slate-900">AAACJ1234F</span></div>
              <div className="text-slate-700">GSTIN: <span className="font-mono font-bold text-slate-900">27AAACJ1234F1Z5</span></div>
            </div>

            <div className="p-3 rounded-lg bg-slate-50 border border-slate-200/80">
              <div className="text-[10px] uppercase tracking-wider font-bold text-slate-400 mb-1">
                Practice Currency & Base
              </div>
              <div className="font-bold text-slate-900">Indian Rupee (₹ INR)</div>
              <div className="text-slate-500">Multi-currency Export Support (USD, EUR, GBP)</div>
            </div>
          </div>

          <div className="pt-2">
            <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider mb-2">
              Practice Disciplines
            </h4>
            <div className="flex flex-wrap gap-1.5 text-xs">
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium">
                Statutory Audit & Assurance
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium">
                Direct Taxation & Transfer Pricing
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium">
                Indirect Taxation / GST Filings
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium">
                Corporate Advisory & M&A Due Diligence
              </span>
              <span className="px-2.5 py-1 rounded-md bg-slate-100 text-slate-700 font-medium">
                Risk Advisory & Internal Audit
              </span>
            </div>
          </div>
        </div>

        {/* Right 1 Col: Quick Links */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h3 className="text-sm font-bold text-slate-900">Practice Quick Navigation</h3>
          <p className="text-xs text-slate-500">
            Jump to key administrative modules within your firm account.
          </p>

          <div className="space-y-2 text-xs">
            <button
              onClick={() => onNavigateTab('home')}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 text-left transition-all group"
            >
              <div>
                <div className="font-bold text-slate-800 group-hover:text-indigo-700">
                  Home Practice Cockpit
                </div>
                <div className="text-[10px] text-slate-400">Executive metrics & priority focus</div>
              </div>
              <Briefcase className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
            </button>

            <button
              onClick={() => onNavigateTab('time')}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 text-left transition-all group"
            >
              <div>
                <div className="font-bold text-slate-800 group-hover:text-indigo-700">
                  Today's Time Tracker
                </div>
                <div className="text-[10px] text-slate-400">Live stopwatch & daily timesheets</div>
              </div>
              <Clock className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
            </button>

            <button
              onClick={() => onNavigateTab('task')}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 text-left transition-all group"
            >
              <div>
                <div className="font-bold text-slate-800 group-hover:text-indigo-700">
                  Tasks & Deliverables
                </div>
                <div className="text-[10px] text-slate-400">Audit checklists, CARO & review queue</div>
              </div>
              <CheckCircle2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
            </button>

            <button
              onClick={() => onNavigateTab('expense')}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 text-left transition-all group"
            >
              <div>
                <div className="font-bold text-slate-800 group-hover:text-indigo-700">
                  Disbursements & Expenses
                </div>
                <div className="text-[10px] text-slate-400">Client out-of-pocket & ROC filing fees</div>
              </div>
              <Receipt className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
            </button>

            <button
              onClick={() => onNavigateTab('invoicing')}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 text-left transition-all group"
            >
              <div>
                <div className="font-bold text-slate-800 group-hover:text-indigo-700">
                  Invoicing & WIP
                </div>
                <div className="text-[10px] text-slate-400">Fee notes & billing ledger</div>
              </div>
              <FileText className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
            </button>

            <button
              onClick={() => onNavigateTab('clients')}
              className="w-full flex items-center justify-between p-2.5 rounded-lg border border-slate-200 hover:border-indigo-500 hover:bg-indigo-50/40 text-left transition-all group"
            >
              <div>
                <div className="font-bold text-slate-800 group-hover:text-indigo-700">
                  Clients & Financial Metrics
                </div>
                <div className="text-[10px] text-slate-400">Quoted fee, realization & variance</div>
              </div>
              <Building2 className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-600" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
