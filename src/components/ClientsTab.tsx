import React, { useState } from 'react';
import { 
  Briefcase, 
  Building2, 
  TrendingUp, 
  Clock, 
  AlertCircle, 
  Search, 
  Plus, 
  Upload,
  FileText, 
  CheckCircle2, 
  IndianRupee, 
  ExternalLink, 
  ChevronDown, 
  ChevronUp, 
  Mail, 
  Phone, 
  MapPin, 
  ShieldCheck,
  Receipt,
  User
} from 'lucide-react';
import { Client, WorkCode, UserProfile, TimesheetEntry, ClientFinancialMetrics } from '../types';
import { storageService } from '../services/storageService';

interface ClientsTabProps {
  currentUser: UserProfile;
  clients: Client[];
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
  onNavigateTab: (tab: string) => void;
  onOpenCreateWorkCode?: () => void;
  onOpenImport?: (tab?: any) => void;
}

export const ClientsTab: React.FC<ClientsTabProps> = ({
  currentUser,
  clients,
  workCodes,
  timesheets,
  onNavigateTab,
  onOpenCreateWorkCode,
  onOpenImport,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [industryFilter, setIndustryFilter] = useState('all');
  const [expandedClientId, setExpandedClientId] = useState<string | null>(clients[0]?.id || null);
  const [isAddClientModalOpen, setIsAddClientModalOpen] = useState(false);

  // New Client Form State
  const [newClientName, setNewClientName] = useState('');
  const [newClientCode, setNewClientCode] = useState('');
  const [newClientIndustry, setNewClientIndustry] = useState('Information Technology');
  const [newClientContact, setNewClientContact] = useState('');
  const [newClientEmail, setNewClientEmail] = useState('');
  const [newClientPhone, setNewClientPhone] = useState('');
  const [newClientAddress, setNewClientAddress] = useState('');

  // Industries list
  const industries = Array.from(new Set(clients.map(c => c.industry))).filter(Boolean);

  // Calculate Key Financial and Engagement Metrics for a client
  const getClientMetrics = (client: Client): ClientFinancialMetrics => {
    const clientProjects = workCodes.filter(w => w.clientId === client.id);
    const totalProjects = clientProjects.length;

    // Total Quoted Amount: sum of agreedFee across all engagements for this client
    const totalQuotedAmount = clientProjects.reduce((sum, w) => sum + (w.agreedFee || 0), 0);

    // Net Value / Realization: billed / realized amounts
    const realizedFromCodes = clientProjects.reduce((sum, w) => sum + (w.billedAmount || 0), 0);
    const netRealization = Math.max(realizedFromCodes, client.totalBilledAmount || 0);

    // Pending Pipeline / Variance: difference between quoted and realized
    const pendingPipelineVariance = Math.max(0, totalQuotedAmount - netRealization);

    const realizationRatePercent = totalQuotedAmount > 0 
      ? Math.round((netRealization / totalQuotedAmount) * 100) 
      : 0;

    return {
      totalProjects,
      totalQuotedAmount,
      netRealization,
      pendingPipelineVariance,
      realizationRatePercent
    };
  };

  // Format currency in Indian format
  const formatINR = (val: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0
    }).format(val);
  };

  // Overall firm portfolio metrics
  const portfolioSummary = clients.reduce((acc, c) => {
    const m = getClientMetrics(c);
    return {
      totalProjects: acc.totalProjects + m.totalProjects,
      totalQuoted: acc.totalQuoted + m.totalQuotedAmount,
      totalRealized: acc.totalRealized + m.netRealization,
      totalPipeline: acc.totalPipeline + m.pendingPipelineVariance,
    };
  }, { totalProjects: 0, totalQuoted: 0, totalRealized: 0, totalPipeline: 0 });

  // Filter clients
  const filteredClients = clients.filter(c => {
    const matchesSearch = 
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.industry.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesIndustry = industryFilter === 'all' || c.industry === industryFilter;
    return matchesSearch && matchesIndustry;
  });

  const handleCreateClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newClientName || !newClientCode) return;

    const newClient: Client = {
      id: `cli_${Date.now()}`,
      code: newClientCode.toUpperCase(),
      name: newClientName,
      industry: newClientIndustry,
      contactPerson: newClientContact || 'Finance Director',
      contactEmail: newClientEmail || 'accounts@client.com',
      phone: newClientPhone || '+91 22 0000 0000',
      address: newClientAddress || 'Corporate Office, Mumbai',
      totalBilledAmount: 0,
      unbilledAmount: 0,
    };

    storageService.addClient(newClient);
    setIsAddClientModalOpen(false);
    setNewClientName('');
    setNewClientCode('');
    setNewClientContact('');
    setNewClientEmail('');
    setNewClientPhone('');
    setNewClientAddress('');
    setExpandedClientId(newClient.id);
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
            <span className="text-indigo-600 font-semibold">clients</span>
          </div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 flex items-center gap-2.5">
            <Building2 className="h-6 w-6 text-indigo-700" />
            Client Accounts & Engagement Portfolio
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage corporate client accounts, track quoted amounts, net realizations, and ongoing engagement deliverables.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {currentUser.role === 'admin' && (
            <>
              <button
                type="button"
                onClick={() => onOpenImport?.('clients')}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-200 bg-indigo-50/80 text-indigo-700 text-xs font-bold hover:bg-indigo-100 transition-colors shadow-2xs"
                title="Import Clients from other apps, websites, CSV, Excel (.xlsx), or Tally XML"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-600" />
                <span>Import Clients</span>
              </button>
              <button
                onClick={() => setIsAddClientModalOpen(true)}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-bold hover:bg-indigo-700 transition-colors shadow-xs"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>+ Add Client Entity</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* OVERALL PORTFOLIO METRICS BANNER */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider flex items-center justify-between">
            <span>Total Projects</span>
            <Briefcase className="h-4 w-4 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {portfolioSummary.totalProjects}
          </div>
          <div className="text-[11px] text-slate-500 mt-1">
            Across {clients.length} corporate client entities
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider flex items-center justify-between">
            <span>Total Quoted Amount</span>
            <IndianRupee className="h-4 w-4 text-purple-600" />
          </div>
          <div className="text-2xl font-black text-purple-900 mt-2">
            {formatINR(portfolioSummary.totalQuoted)}
          </div>
          <div className="text-[11px] text-purple-700/80 mt-1">
            Active engagement contracts agreed fee
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider flex items-center justify-between">
            <span>Net Value / Realization</span>
            <TrendingUp className="h-4 w-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-700 mt-2">
            {formatINR(portfolioSummary.totalRealized)}
          </div>
          <div className="text-[11px] text-emerald-700/80 mt-1">
            Billed & realized revenue across practice
          </div>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-2xs">
          <div className="text-slate-500 text-xs font-semibold uppercase tracking-wider flex items-center justify-between">
            <span>Pending Pipeline / Variance</span>
            <Clock className="h-4 w-4 text-amber-600" />
          </div>
          <div className="text-2xl font-black text-amber-700 mt-2">
            {formatINR(portfolioSummary.totalPipeline)}
          </div>
          <div className="text-[11px] text-amber-700/80 mt-1">
            Work-in-progress to be invoiced
          </div>
        </div>
      </div>

      {/* SEARCH AND FILTERS */}
      <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by client, code, contact or industry..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg border border-slate-200 bg-slate-50 text-xs focus:bg-white focus:border-indigo-500 focus:outline-none transition-colors"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <label className="text-xs text-slate-500 font-medium whitespace-nowrap">Industry:</label>
          <select
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="py-1.5 px-3 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none"
          >
            <option value="all">All Industries ({clients.length})</option>
            {industries.map(ind => (
              <option key={ind} value={ind}>{ind}</option>
            ))}
          </select>
        </div>
      </div>

      {/* CLIENT CARDS LIST */}
      <div className="space-y-4">
        {filteredClients.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center">
            <Building2 className="w-10 h-10 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-bold text-slate-800">No client accounts found</h3>
            <p className="text-xs text-slate-500 mt-1">Try adjusting your search query or industry filter.</p>
          </div>
        ) : (
          filteredClients.map((client) => {
            const metrics = getClientMetrics(client);
            const clientProjects = workCodes.filter(w => w.clientId === client.id);
            const isExpanded = expandedClientId === client.id;

            return (
              <div 
                key={client.id}
                className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden transition-all duration-200 hover:border-slate-300"
              >
                {/* CLIENT SUMMARY HEADER */}
                <div 
                  className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 cursor-pointer select-none bg-slate-50/40 hover:bg-slate-50/90 transition-colors"
                  onClick={() => setExpandedClientId(isExpanded ? null : client.id)}
                >
                  <div className="flex items-start gap-3.5">
                    <div className="w-11 h-11 rounded-xl bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center font-black text-sm shrink-0">
                      {client.code.replace('CLI-', '')}
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="text-base font-bold text-slate-900 tracking-tight">
                          {client.name}
                        </h2>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {client.code}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-50 text-indigo-700 border border-indigo-200">
                          {client.industry}
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 mt-1.5">
                        <span className="flex items-center gap-1">
                          <User className="w-3.5 h-3.5 text-slate-400" />
                          {client.contactPerson}
                        </span>
                        <span className="flex items-center gap-1">
                          <Mail className="w-3.5 h-3.5 text-slate-400" />
                          {client.contactEmail}
                        </span>
                        <span className="flex items-center gap-1">
                          <Phone className="w-3.5 h-3.5 text-slate-400" />
                          {client.phone}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* QUICK FINANCIAL CHIPS & TOGGLE */}
                  <div className="flex items-center gap-4 self-end lg:self-center">
                    <div className="text-right hidden sm:block">
                      <div className="text-[11px] text-slate-500 font-medium">Quoted Amount</div>
                      <div className="text-sm font-black text-slate-900">{formatINR(metrics.totalQuotedAmount)}</div>
                    </div>
                    <div className="text-right hidden md:block">
                      <div className="text-[11px] text-slate-500 font-medium">Realized</div>
                      <div className="text-sm font-black text-emerald-700">{formatINR(metrics.netRealization)}</div>
                    </div>
                    <div className="text-right hidden lg:block">
                      <div className="text-[11px] text-slate-500 font-medium">Pipeline / Variance</div>
                      <div className="text-sm font-black text-amber-700">{formatINR(metrics.pendingPipelineVariance)}</div>
                    </div>
                    <button 
                      type="button" 
                      className="p-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 hover:text-slate-800"
                    >
                      {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* EXPANDED CONTENT: KEY FINANCIAL & ENGAGEMENT METRICS */}
                {isExpanded && (
                  <div className="p-5 border-t border-slate-200 space-y-6 bg-white">
                    {/* 1. KEY FINANCIAL AND ENGAGEMENT METRICS CARD */}
                    <div className="rounded-xl border-2 border-indigo-100 bg-gradient-to-br from-indigo-50/30 via-white to-purple-50/20 p-5 shadow-xs">
                      <div className="flex items-center justify-between pb-3 border-b border-indigo-100/80 mb-4">
                        <div className="flex items-center gap-2">
                          <Briefcase className="w-4 h-4 text-indigo-700" />
                          <h3 className="text-sm font-black text-slate-900 uppercase tracking-wider">
                            Key Financial and Engagement Metrics
                          </h3>
                        </div>
                        <span className="text-[11px] font-semibold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded-md border border-indigo-200">
                          Account Ledger Reference: {client.code}
                        </span>
                      </div>

                      {/* 4 SPECIFIC REQUESTED METRICS */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                        {/* 1. Total Projects */}
                        <div className="bg-white rounded-lg p-3.5 border border-slate-200/90 shadow-2xs">
                          <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                            Total Projects:
                          </div>
                          <div className="text-xl font-black text-slate-900 mt-1">
                            {metrics.totalProjects} {metrics.totalProjects === 1 ? 'Engagement' : 'Engagements'}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5">
                            {clientProjects.filter(p => p.status === 'ongoing').length} ongoing, {clientProjects.filter(p => p.status === 'billed').length} billed
                          </div>
                        </div>

                        {/* 2. Total Quoted Amount */}
                        <div className="bg-white rounded-lg p-3.5 border border-purple-200 shadow-2xs">
                          <div className="text-[11px] font-bold text-purple-700 uppercase tracking-wider">
                            Total Quoted Amount:
                          </div>
                          <div className="text-xl font-black text-purple-900 mt-1">
                            {formatINR(metrics.totalQuotedAmount)}
                          </div>
                          <div className="text-[10px] text-purple-700/80 mt-0.5">
                            Contracted client fee schedule
                          </div>
                        </div>

                        {/* 3. Net Value / Realization */}
                        <div className="bg-white rounded-lg p-3.5 border border-emerald-200 shadow-2xs">
                          <div className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                            Net Value / Realization:
                          </div>
                          <div className="text-xl font-black text-emerald-700 mt-1">
                            {formatINR(metrics.netRealization)}
                          </div>
                          <div className="text-[10px] text-emerald-700/80 mt-0.5">
                            Realization Rate: {metrics.realizationRatePercent}%
                          </div>
                        </div>

                        {/* 4. Pending Pipeline / Variance */}
                        <div className="bg-white rounded-lg p-3.5 border border-amber-200 shadow-2xs">
                          <div className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">
                            Pending Pipeline / Variance:
                          </div>
                          <div className="text-xl font-black text-amber-700 mt-1">
                            {formatINR(metrics.pendingPipelineVariance)}
                          </div>
                          <div className="text-[10px] text-amber-700/80 mt-0.5">
                            Deliverables WIP to be invoiced
                          </div>
                        </div>
                      </div>

                      {/* MANDATORY EXACT COMPLIANCE NOTICE AS REQUESTED */}
                      <div className="mt-4 p-3 rounded-lg bg-emerald-50/70 border border-emerald-200 flex items-start gap-2.5">
                        <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                        <div className="text-xs text-emerald-950 font-medium leading-relaxed">
                          The account remains compliant and operational, with ongoing project deliverables currently tracking against the quoted fee schedule for your review.
                        </div>
                      </div>
                    </div>

                    {/* 2. ONGOING & BILLED PROJECTS LIST */}
                    <div>
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider flex items-center gap-1.5">
                          <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                          Engagement Work Codes ({clientProjects.length})
                        </h4>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onNavigateTab('invoicing')}
                            className="text-xs font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                          >
                            <Receipt className="w-3.5 h-3.5" />
                            View Invoices & WIP
                          </button>
                          {currentUser.role === 'admin' && onOpenCreateWorkCode && (
                            <button
                              onClick={onOpenCreateWorkCode}
                              className="text-xs font-bold text-purple-700 hover:text-purple-900 ml-2"
                            >
                              + New Work Code
                            </button>
                          )}
                        </div>
                      </div>

                      {clientProjects.length === 0 ? (
                        <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 text-center text-xs text-slate-500">
                          No engagement work codes currently mapped to this client.
                        </div>
                      ) : (
                        <div className="overflow-x-auto rounded-lg border border-slate-200">
                          <table className="w-full text-left text-xs">
                            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold">
                              <tr>
                                <th className="p-3">Work Code & Title</th>
                                <th className="p-3">Department</th>
                                <th className="p-3">Partner / Manager</th>
                                <th className="p-3">Budget / Booked</th>
                                <th className="p-3">Quoted Fee</th>
                                <th className="p-3">Realized</th>
                                <th className="p-3">Status</th>
                                <th className="p-3 text-right">Actions</th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-200 bg-white">
                              {clientProjects.map((wc) => (
                                <tr key={wc.id} className="hover:bg-slate-50/60">
                                  <td className="p-3">
                                    <div className="font-bold text-slate-900 font-mono text-[11px]">{wc.code}</div>
                                    <div className="text-slate-600 mt-0.5 line-clamp-1">{wc.title}</div>
                                  </td>
                                  <td className="p-3 text-slate-700">{wc.department}</td>
                                  <td className="p-3">
                                    <div className="font-medium text-slate-900">{wc.partnerName}</div>
                                    <div className="text-[11px] text-slate-500">{wc.managerName}</div>
                                  </td>
                                  <td className="p-3">
                                    <div className="font-bold text-slate-800">{wc.totalHoursBooked} / {wc.budgetedHours} hrs</div>
                                    <div className="w-20 h-1.5 bg-slate-100 rounded-full mt-1 overflow-hidden">
                                      <div 
                                        className={`h-full rounded-full ${
                                          wc.totalHoursBooked > wc.budgetedHours ? 'bg-rose-500' : 'bg-indigo-600'
                                        }`}
                                        style={{ width: `${Math.min(100, (wc.totalHoursBooked / (wc.budgetedHours || 1)) * 100)}%` }}
                                      />
                                    </div>
                                  </td>
                                  <td className="p-3 font-bold text-slate-900">{formatINR(wc.agreedFee || 0)}</td>
                                  <td className="p-3 font-bold text-emerald-700">{formatINR(wc.billedAmount || 0)}</td>
                                  <td className="p-3">
                                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                      wc.status === 'ongoing' ? 'bg-blue-100 text-blue-800' :
                                      wc.status === 'billed' ? 'bg-emerald-100 text-emerald-800' :
                                      'bg-slate-100 text-slate-800'
                                    }`}>
                                      {wc.status}
                                    </span>
                                  </td>
                                  <td className="p-3 text-right">
                                    <button
                                      onClick={() => onNavigateTab('time')}
                                      className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] transition-colors"
                                    >
                                      Log Time
                                    </button>
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>

                    {/* 3. CORPORATE DETAILS & ADDRESS */}
                    <div className="p-3.5 rounded-lg bg-slate-50/80 border border-slate-200 text-xs text-slate-600 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span><strong>Registered Office:</strong> {client.address}</span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Primary Contact: <strong>{client.contactPerson}</strong> ({client.contactEmail})
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* ADD CLIENT ENTITY MODAL (ADMIN ONLY) */}
      {isAddClientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
          <div className="w-full max-w-lg bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-600" />
                Register New Client Entity
              </h3>
              <button 
                onClick={() => setIsAddClientModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 text-sm font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleCreateClient} className="space-y-3.5 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">
                  Company / Entity Legal Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Larsen & Toubro Infotech Ltd"
                  value={newClientName}
                  onChange={(e) => setNewClientName(e.target.value)}
                  className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Client Code <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="CLI-006"
                    value={newClientCode}
                    onChange={(e) => setNewClientCode(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none font-mono"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Industry Sector
                  </label>
                  <input
                    type="text"
                    placeholder="Engineering / Manufacturing"
                    value={newClientIndustry}
                    onChange={(e) => setNewClientIndustry(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Person</label>
                  <input
                    type="text"
                    placeholder="CFO / Head of Finance"
                    value={newClientContact}
                    onChange={(e) => setNewClientContact(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Contact Email</label>
                  <input
                    type="email"
                    placeholder="finance@company.com"
                    value={newClientEmail}
                    onChange={(e) => setNewClientEmail(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Phone Number</label>
                  <input
                    type="text"
                    placeholder="+91 22 2800 0000"
                    value={newClientPhone}
                    onChange={(e) => setNewClientPhone(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Corporate Address</label>
                  <input
                    type="text"
                    placeholder="Bandra Kurla Complex, Mumbai"
                    value={newClientAddress}
                    onChange={(e) => setNewClientAddress(e.target.value)}
                    className="w-full p-2 rounded-lg border border-slate-300 focus:border-indigo-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsAddClientModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 rounded-lg bg-indigo-600 text-white font-bold hover:bg-indigo-700"
                >
                  Save Client Entity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
