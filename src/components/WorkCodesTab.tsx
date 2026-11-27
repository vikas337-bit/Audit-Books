import React, { useState, useMemo } from 'react';
import { 
  Home, 
  ChevronRight, 
  Calendar, 
  ArrowUpDown, 
  X, 
  ChevronDown, 
  Briefcase, 
  Clock, 
  IndianRupee, 
  CheckCircle2, 
  AlertCircle, 
  Layers, 
  Plus, 
  Download,
  Upload,
  Filter,
  Users,
  Building2,
  Tag
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  WorkCode, 
  UserProfile, 
  Client, 
  TimesheetEntry, 
  WorkCodeStatus 
} from '../types';
import { storageService } from '../services/storageService';

interface WorkCodesTabProps {
  currentUser: UserProfile;
  workCodes: WorkCode[];
  clients: Client[];
  users: UserProfile[];
  timesheets: TimesheetEntry[];
  onOpenCreateWorkCode: () => void;
  onSelectWorkCodeForTime?: (workCodeId: string) => void;
  onOpenImport?: (tab?: any) => void;
  onNavigateTab?: (tab: string) => void;
}

type SortField = 'customer' | 'title' | 'amount' | 'status' | 'due';
type SortDirection = 'asc' | 'desc';

export const WorkCodesTab: React.FC<WorkCodesTabProps> = ({
  currentUser,
  workCodes,
  clients,
  users,
  timesheets,
  onOpenCreateWorkCode,
  onSelectWorkCodeForTime,
  onOpenImport,
  onNavigateTab,
}) => {
  // 1. FILTER STATES (Initialized matching Screenshot 1 & 2)
  const [titleOrCode, setTitleOrCode] = useState('');
  const [owner, setOwner] = useState('Select');
  // In Image 1, Manager is initially set to "Vikas Singh"
  const [manager, setManager] = useState('Vikas Singh');
  const [assignee, setAssignee] = useState('All assignees');
  const [clientGroup, setClientGroup] = useState('All customer groups');
  const [selectedClient, setSelectedClient] = useState('All clients');
  const [productCategory, setProductCategory] = useState('All categories');
  const [product, setProduct] = useState('All products');

  // In Image 2, Status has ['Open', 'In-progress'] active tags
  const [statusTags, setStatusTags] = useState<string[]>(['Open', 'In-progress']);
  const [isStatusDropdownOpen, setIsStatusDropdownOpen] = useState(false);

  // Date filters matching screenshots: [ 01-Ap 📅 ] [ To 📅 ]
  const [currentStatusDateFrom, setCurrentStatusDateFrom] = useState('01-Ap');
  const [currentStatusDateTo, setCurrentStatusDateTo] = useState('');
  const [createdDateFrom, setCreatedDateFrom] = useState('01-Ap');
  const [createdDateTo, setCreatedDateTo] = useState('');
  const [dueDateFrom, setDueDateFrom] = useState('');
  const [dueDateTo, setDueDateTo] = useState('');

  const [byTimeEntries, setByTimeEntries] = useState('Select');

  // Applied filter state (applied when user clicks "Apply" or on initial render)
  const [appliedFilters, setAppliedFilters] = useState({
    titleOrCode: '',
    owner: 'Select',
    manager: 'Vikas Singh',
    assignee: 'All assignees',
    clientGroup: 'All customer groups',
    client: 'All clients',
    productCategory: 'All categories',
    product: 'All products',
    statusTags: ['Open', 'In-progress'],
    byTimeEntries: 'Select'
  });

  // Sorting
  const [sortField, setSortField] = useState<SortField>('title');
  const [sortDir, setSortDir] = useState<SortDirection>('asc');

  // Selected project for quick details modal
  const [selectedProject, setSelectedProject] = useState<WorkCode | null>(null);

  // Status options available for multi-select
  const availableStatuses = ['Open', 'In-progress', 'Completed', 'On-hold', 'Draft'];

  const toggleStatusTag = (status: string) => {
    if (statusTags.includes(status)) {
      setStatusTags(statusTags.filter(s => s !== status));
    } else {
      setStatusTags([...statusTags, status]);
    }
  };

  const removeStatusTag = (status: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setStatusTags(statusTags.filter(s => s !== status));
  };

  const clearAllStatusTags = (e: React.MouseEvent) => {
    e.stopPropagation();
    setStatusTags([]);
  };

  // Action: Apply Filter
  const handleApply = () => {
    setAppliedFilters({
      titleOrCode,
      owner,
      manager,
      assignee,
      clientGroup,
      client: selectedClient,
      productCategory,
      product,
      statusTags: [...statusTags],
      byTimeEntries
    });
  };

  // Action: Clear All Filters
  const handleClearAll = () => {
    setTitleOrCode('');
    setOwner('Select');
    setManager('Select');
    setAssignee('All assignees');
    setClientGroup('All customer groups');
    setSelectedClient('All clients');
    setProductCategory('All categories');
    setProduct('All products');
    setStatusTags([]);
    setCurrentStatusDateFrom('');
    setCurrentStatusDateTo('');
    setCreatedDateFrom('');
    setCreatedDateTo('');
    setDueDateFrom('');
    setDueDateTo('');
    setByTimeEntries('Select');

    setAppliedFilters({
      titleOrCode: '',
      owner: 'Select',
      manager: 'Select',
      assignee: 'All assignees',
      clientGroup: 'All customer groups',
      client: 'All clients',
      productCategory: 'All categories',
      product: 'All products',
      statusTags: [],
      byTimeEntries: 'Select'
    });
  };

  // Filtered Projects Calculation
  const filteredProjects = useMemo(() => {
    return workCodes.filter((wc) => {
      // 1. Title or code search
      if (appliedFilters.titleOrCode.trim()) {
        const q = appliedFilters.titleOrCode.toLowerCase().trim();
        const matchesCode = wc.code.toLowerCase().includes(q);
        const matchesTitle = wc.title.toLowerCase().includes(q);
        const matchesClient = wc.clientName.toLowerCase().includes(q);
        if (!matchesCode && !matchesTitle && !matchesClient) return false;
      }

      // 2. Manager filter
      if (appliedFilters.manager !== 'Select' && appliedFilters.manager !== 'All managers') {
        const selectedMgr = appliedFilters.manager.toLowerCase();
        const wcMgr = (wc.managerName || '').toLowerCase();
        // If manager doesn't match
        if (!wcMgr.includes(selectedMgr) && !selectedMgr.includes(wcMgr)) {
          return false;
        }
      }

      // 3. Owner/Partner filter
      if (appliedFilters.owner !== 'Select' && appliedFilters.owner !== 'All owners') {
        const selectedOwner = appliedFilters.owner.toLowerCase();
        const wcPartner = (wc.partnerName || '').toLowerCase();
        if (!wcPartner.includes(selectedOwner)) return false;
      }

      // 4. Assignee filter
      if (appliedFilters.assignee !== 'All assignees') {
        const matchedUser = users.find(u => u.name === appliedFilters.assignee);
        if (matchedUser && !wc.assignedUserIds?.includes(matchedUser.id)) {
          return false;
        }
      }

      // 5. Client filter
      if (appliedFilters.client !== 'All clients') {
        if (wc.clientName !== appliedFilters.client && wc.clientId !== appliedFilters.client) {
          return false;
        }
      }

      // 6. Product Category (Department)
      if (appliedFilters.productCategory !== 'All categories') {
        if (wc.department !== appliedFilters.productCategory && !(wc.department || '').includes(appliedFilters.productCategory)) {
          return false;
        }
      }

      // 7. Status Multi-select filter
      if (appliedFilters.statusTags.length > 0) {
        // Map workCode.status ('ongoing', 'closed', 'billed') to display tags
        const normalized = 
          wc.status === 'ongoing' ? ['Open', 'In-progress'] :
          wc.status === 'closed' ? ['Completed'] :
          wc.status === 'billed' ? ['Completed', 'Billed'] : ['Open'];

        const hasMatch = appliedFilters.statusTags.some(tag => normalized.includes(tag));
        if (!hasMatch) return false;
      }

      // 8. By time entries
      if (appliedFilters.byTimeEntries === 'With time logged' && (wc.totalHoursBooked || 0) <= 0) {
        return false;
      }
      if (appliedFilters.byTimeEntries === 'Without time logged' && (wc.totalHoursBooked || 0) > 0) {
        return false;
      }
      if (appliedFilters.byTimeEntries === 'Exceeded budget' && (wc.totalHoursBooked || 0) <= (wc.budgetedHours || 0)) {
        return false;
      }

      return true;
    }).sort((a, b) => {
      let comparison = 0;
      if (sortField === 'customer') {
        comparison = a.clientName.localeCompare(b.clientName);
      } else if (sortField === 'title') {
        comparison = a.title.localeCompare(b.title);
      } else if (sortField === 'amount') {
        comparison = (a.agreedFee || 0) - (b.agreedFee || 0);
      } else if (sortField === 'status') {
        comparison = a.status.localeCompare(b.status);
      } else if (sortField === 'due') {
        comparison = (a.targetCompletionDate || '').localeCompare(b.targetCompletionDate || '');
      }
      return sortDir === 'asc' ? comparison : -comparison;
    });
  }, [workCodes, appliedFilters, sortField, sortDir, users]);

  // Metric Cards Calculations
  const metrics = useMemo(() => {
    const total = filteredProjects.length;

    // Overdue count: targetCompletionDate < current date AND not closed/billed
    const todayStr = '2026-09-21';
    const overdue = filteredProjects.filter(p => {
      if (p.status === 'closed' || p.status === 'billed') return false;
      return p.targetCompletionDate && p.targetCompletionDate < todayStr;
    }).length;

    const quoted = filteredProjects.reduce((sum, p) => sum + (p.agreedFee || 0), 0);
    const estimated = filteredProjects.reduce((sum, p) => sum + (p.budgetedHours || 0), 0);

    // Cost from timesheets logged for these projects
    const filteredIds = new Set(filteredProjects.map(p => p.id));
    const cost = timesheets
      .filter(t => filteredIds.has(t.workCodeId))
      .reduce((sum, t) => sum + (t.hours * (t.userRatePerHour || 1200)), 0);

    return { total, overdue, quoted, estimated, cost };
  }, [filteredProjects, timesheets]);

  // Export to CSV Action
  const handleExportCSV = () => {
    const dataToExport = filteredProjects.length > 0 ? filteredProjects : workCodes;
    const rows = dataToExport.map(p => ({
      'Customer': p.clientName,
      'Project Code': p.code,
      'Title': p.title,
      'Department / Category': p.department,
      'Manager': p.managerName || 'Unassigned',
      'Partner / Owner': p.partnerName || 'Unassigned',
      'Amount Quoted (INR)': p.agreedFee,
      'Budgeted Hours (Est)': p.budgetedHours,
      'Logged Hours': p.totalHoursBooked,
      'Status': p.status === 'ongoing' ? 'In-progress' : p.status === 'closed' ? 'Completed' : 'Billed',
      'Due Date': p.targetCompletionDate || 'Not specified',
      'Created Date': p.createdAt
    }));

    const worksheet = XLSX.utils.json_to_sheet(rows);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Projects');
    XLSX.writeFile(workbook, `JPNR_Projects_${new Date().toISOString().split('T')[0]}.csv`);
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDir(sortDir === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortDir('asc');
    }
  };

  return (
    <div id="jpnr-projects-container" className="space-y-4 font-sans text-slate-800 pb-12 animate-in fade-in duration-150">
      {/* 1. TOP BREADCRUMB CARD (Matches Image 1) */}
      <div className="bg-white rounded-2xl border border-slate-200/80 px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
        <div className="flex items-center gap-2.5 text-slate-700">
          <button 
            type="button"
            onClick={() => onNavigateTab?.('home')}
            className="text-slate-400 hover:text-slate-600 transition-colors"
            title="Go to Home"
          >
            <Home className="w-4 h-4 text-slate-500" />
          </button>
          <ChevronRight className="w-4 h-4 text-slate-300" />
          <span className="font-bold text-slate-900 text-lg tracking-tight">Projects</span>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => onOpenImport?.('workCodes')}
            className="px-4 py-1.5 rounded-full border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors shadow-2xs flex items-center gap-1.5"
            title="Import Projects / Work Codes from CSV, Excel (.xlsx), Zoho, QuickBooks, Tally or other apps"
          >
            <Upload className="w-3.5 h-3.5 text-blue-600" />
            <span>Import Data</span>
          </button>

          <button
            type="button"
            onClick={onOpenCreateWorkCode}
            className="px-5 py-1.5 rounded-full border border-blue-600 text-blue-600 hover:bg-blue-50 text-xs font-semibold transition-colors shadow-2xs"
          >
            Add Project
          </button>

          <button
            type="button"
            onClick={handleExportCSV}
            className="px-5 py-1.5 rounded-full bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors shadow-2xs flex items-center gap-1.5"
          >
            Export to CSV
          </button>
        </div>
      </div>

      {/* 2. MAIN TWO-COLUMN LAYOUT: FILTERS (LEFT) & METRICS/TABLE (RIGHT) */}
      <div className="flex flex-col lg:flex-row items-start gap-4">
        {/* ================= LEFT COLUMN: FILTER PANEL ================= */}
        <div className="w-full lg:w-76 shrink-0 bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 shadow-2xs self-start">
          {/* 1. Title or Code */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Title or Code
            </label>
            <input
              type="text"
              placeholder="title or code"
              value={titleOrCode}
              onChange={(e) => setTitleOrCode(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-blue-500 transition-colors shadow-2xs"
            />
          </div>

          {/* 2. Owner */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Owner
            </label>
            <div className="relative">
              <select
                value={owner}
                onChange={(e) => setOwner(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-blue-500 transition-colors appearance-none shadow-2xs"
              >
                <option value="Select">Select</option>
                <option value="All owners">All owners</option>
                <option value="CA Vikas Singhania">CA Vikas Singhania (Senior Partner)</option>
                <option value="CA Rajesh Gupta">CA Rajesh Gupta (Partner)</option>
                <option value="CA Pooja Sharma">CA Pooja Sharma (Director)</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 3. Manager (Vikas Singh in screenshot) */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Manager
            </label>
            <div className="relative">
              <select
                value={manager}
                onChange={(e) => setManager(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-blue-500 transition-colors appearance-none shadow-2xs"
              >
                <option value="Select">Select</option>
                <option value="Vikas Singh">Vikas Singh</option>
                <option value="Rajesh Gupta">Rajesh Gupta</option>
                <option value="Pooja Sharma">Pooja Sharma</option>
                <option value="Sanjay Kulkarni">Sanjay Kulkarni</option>
                <option value="All managers">All managers</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 4. Assignee */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Assignee
            </label>
            <div className="relative">
              <select
                value={assignee}
                onChange={(e) => setAssignee(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-blue-500 transition-colors appearance-none shadow-2xs"
              >
                <option value="All assignees">All assignees</option>
                {users.map(u => (
                  <option key={u.id} value={u.name}>{u.name}</option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 5. Client Groups */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Client Groups
            </label>
            <div className="relative">
              <select
                value={clientGroup}
                onChange={(e) => setClientGroup(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-blue-500 transition-colors appearance-none shadow-2xs"
              >
                <option value="All customer groups">All customer groups</option>
                <option value="Corporate & Conglomerates">Corporate & Conglomerates</option>
                <option value="Listed Entities">Listed Entities</option>
                <option value="MNC & Cross-Border">MNC & Cross-Border</option>
                <option value="SME & Mid-Market">SME & Mid-Market</option>
                <option value="Financial Institutions">Financial Institutions</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 6. Client */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Client
            </label>
            <div className="relative">
              <select
                value={selectedClient}
                onChange={(e) => setSelectedClient(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-blue-500 transition-colors appearance-none shadow-2xs"
              >
                <option value="All clients">All clients</option>
                {clients.map(c => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 7. Product category */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Product category
            </label>
            <div className="relative">
              <select
                value={productCategory}
                onChange={(e) => setProductCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-blue-500 transition-colors appearance-none shadow-2xs"
              >
                <option value="All categories">All categories</option>
                <option value="Statutory Audit & Assurance">Statutory Audit & Assurance</option>
                <option value="Direct Taxation & Transfer Pricing">Direct Taxation & Transfer Pricing</option>
                <option value="Indirect Taxation / GST">Indirect Taxation / GST</option>
                <option value="Corporate Advisory & M&A">Corporate Advisory & M&A</option>
                <option value="Risk Advisory & Internal Audit">Risk Advisory & Internal Audit</option>
                <option value="Accounting & Compliance">Accounting & Compliance</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 8. Product */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Product
            </label>
            <div className="relative">
              <select
                value={product}
                onChange={(e) => setProduct(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-blue-500 transition-colors appearance-none shadow-2xs"
              >
                <option value="All products">All products</option>
                <option value="Statutory Audit">Statutory Audit</option>
                <option value="Tax Audit u/s 44AB">Tax Audit u/s 44AB</option>
                <option value="Transfer Pricing Benchmark Study">Transfer Pricing Benchmark Study</option>
                <option value="GST Retainership & Returns">GST Retainership & Returns</option>
                <option value="Due Diligence & Business Valuation">Due Diligence & Business Valuation</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* 9. Status (Multi-Tag Selector from Image 2) */}
          <div className="relative">
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Status
            </label>
            <div 
              onClick={() => setIsStatusDropdownOpen(!isStatusDropdownOpen)}
              className="min-h-[38px] w-full rounded-lg border border-slate-200 bg-white p-1.5 flex flex-wrap items-center gap-1.5 cursor-pointer shadow-2xs hover:border-slate-300"
            >
              {statusTags.map(tag => (
                <span 
                  key={tag}
                  className="inline-flex items-center gap-1 bg-slate-100 text-slate-700 text-[11px] font-medium px-2 py-0.5 rounded border border-slate-200"
                >
                  <button
                    type="button"
                    onClick={(e) => removeStatusTag(tag, e)}
                    className="text-slate-400 hover:text-slate-700"
                  >
                    ×
                  </button>
                  <span>{tag}</span>
                </span>
              ))}

              {statusTags.length === 0 && (
                <span className="text-xs text-slate-400 pl-1">All statuses</span>
              )}

              <div className="ml-auto flex items-center gap-1 pr-1 text-slate-400">
                {statusTags.length > 0 && (
                  <button 
                    type="button" 
                    onClick={clearAllStatusTags} 
                    className="hover:text-slate-700 text-xs px-1"
                    title="Clear status tags"
                  >
                    ×
                  </button>
                )}
                <ChevronDown className="w-3 h-3 text-slate-500" />
              </div>
            </div>

            {/* Status Dropdown Options */}
            {isStatusDropdownOpen && (
              <div className="absolute z-20 top-full mt-1 w-full bg-white rounded-lg border border-slate-200 shadow-lg p-1.5 text-xs animate-in fade-in duration-100">
                {availableStatuses.map(status => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => toggleStatusTag(status)}
                    className="w-full text-left px-2.5 py-1.5 rounded hover:bg-slate-50 flex items-center justify-between text-slate-700"
                  >
                    <span>{status}</span>
                    {statusTags.includes(status) && (
                      <span className="text-blue-600 font-bold text-xs">✓</span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 10. Current Status Date */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Current Status Date
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <input
                  type="text"
                  placeholder="01-Ap"
                  value={currentStatusDateFrom}
                  onChange={(e) => setCurrentStatusDateFrom(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-7 text-xs text-slate-700 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <div className="relative">
                <input
                  type="text"
                  placeholder="To"
                  value={currentStatusDateTo}
                  onChange={(e) => setCurrentStatusDateTo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-7 text-xs text-slate-700 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* 11. Created */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Created
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <input
                  type="text"
                  placeholder="01-Ap"
                  value={createdDateFrom}
                  onChange={(e) => setCreatedDateFrom(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-7 text-xs text-slate-700 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <div className="relative">
                <input
                  type="text"
                  placeholder="To"
                  value={createdDateTo}
                  onChange={(e) => setCreatedDateTo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-7 text-xs text-slate-700 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* 12. Due */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              Due
            </label>
            <div className="grid grid-cols-2 gap-2">
              <div className="relative">
                <input
                  type="text"
                  placeholder="From"
                  value={dueDateFrom}
                  onChange={(e) => setDueDateFrom(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-7 text-xs text-slate-700 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
              <div className="relative">
                <input
                  type="text"
                  placeholder="To"
                  value={dueDateTo}
                  onChange={(e) => setDueDateTo(e.target.value)}
                  className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-7 text-xs text-slate-700 focus:outline-none focus:border-blue-500 shadow-2xs"
                />
                <Calendar className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* 13. By Time entries */}
          <div>
            <label className="block text-xs font-bold text-slate-800 mb-1.5">
              By Time entries
            </label>
            <div className="relative">
              <select
                value={byTimeEntries}
                onChange={(e) => setByTimeEntries(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 pr-8 text-xs text-slate-700 focus:outline-none focus:border-blue-500 transition-colors appearance-none shadow-2xs"
              >
                <option value="Select">Select</option>
                <option value="With time logged">With time logged</option>
                <option value="Without time logged">Without time logged</option>
                <option value="Exceeded budget">Exceeded budget</option>
              </select>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {/* Action Buttons: Clear All & Apply */}
          <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={handleClearAll}
              className="px-5 py-2 rounded-full border border-blue-600 text-blue-600 hover:bg-blue-50 text-xs font-medium transition-colors shadow-2xs"
            >
              Clear All
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="px-7 py-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors shadow-xs"
            >
              Apply
            </button>
          </div>
        </div>

        {/* ================= RIGHT COLUMN: 5 METRIC CARDS & DATA TABLE ================= */}
        <div className="flex-1 w-full space-y-4">
          {/* 5 METRIC CARDS (Exact match to Image 1) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {/* 1. Total */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between min-h-[96px]">
              <span className="text-xs text-slate-500 font-medium">Total</span>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight my-0.5">
                {metrics.total}
              </div>
              <span className="text-[11px] text-slate-400 font-normal">no. of projects</span>
            </div>

            {/* 2. Overdue */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between min-h-[96px]">
              <span className="text-xs text-slate-500 font-medium">Overdue</span>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight my-0.5">
                {metrics.overdue}
              </div>
              <span className="text-[11px] text-slate-400 font-normal">no. of projects</span>
            </div>

            {/* 3. Quoted */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between min-h-[96px]">
              <span className="text-xs text-slate-500 font-medium">Quoted</span>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight my-0.5">
                {metrics.quoted > 0 ? `₹${(metrics.quoted / 100000).toFixed(1)}L` : 0}
              </div>
              <span className="text-[11px] text-slate-400 font-normal">Project amount</span>
            </div>

            {/* 4. Estimated */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between min-h-[96px]">
              <span className="text-xs text-slate-500 font-medium">Estimated</span>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight my-0.5">
                {metrics.estimated > 0 ? `${metrics.estimated}h` : 0}
              </div>
              <span className="text-[11px] text-slate-400 font-normal">Internal forecast</span>
            </div>

            {/* 5. Cost */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-2xs flex flex-col justify-between min-h-[96px]">
              <span className="text-xs text-slate-500 font-medium">Cost</span>
              <div className="text-2xl font-black text-slate-900 font-mono tracking-tight my-0.5">
                {metrics.cost > 0 ? `₹${(metrics.cost / 100000).toFixed(1)}L` : 0}
              </div>
              <span className="text-[11px] text-slate-400 font-normal">Time logged</span>
            </div>
          </div>

          {/* TABLE CONTAINER CARD */}
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden">
            {/* Table Header Row with Blue Sort Titles */}
            <div className="grid grid-cols-12 px-6 py-3.5 border-b border-slate-100 bg-white text-xs font-bold text-blue-600 select-none">
              <button
                type="button"
                onClick={() => handleSort('customer')}
                className="col-span-3 text-left flex items-center gap-1 hover:text-blue-800 transition-colors"
              >
                <span>Customer</span>
                <span className="text-[11px]">↓↑</span>
              </button>

              <button
                type="button"
                onClick={() => handleSort('title')}
                className="col-span-3 text-left flex items-center gap-1 hover:text-blue-800 transition-colors"
              >
                <span>Title</span>
                <span className="text-[11px]">↓↑</span>
              </button>

              <button
                type="button"
                onClick={() => handleSort('amount')}
                className="col-span-2 text-left flex items-center gap-1 hover:text-blue-800 transition-colors"
              >
                <span>Amount / Est.</span>
                <span className="text-[11px]">↓↑</span>
              </button>

              <button
                type="button"
                onClick={() => handleSort('status')}
                className="col-span-2 text-left flex items-center gap-1 hover:text-blue-800 transition-colors"
              >
                <span>Status</span>
                <span className="text-[11px]">↓↑</span>
              </button>

              <button
                type="button"
                onClick={() => handleSort('due')}
                className="col-span-2 text-left flex items-center gap-1 hover:text-blue-800 transition-colors"
              >
                <span>Due date</span>
                <span className="text-[11px]">↓↑</span>
              </button>
            </div>

            {/* Table Content */}
            {filteredProjects.length === 0 ? (
              /* EXACT MATCH TO SCREENSHOT 1: "Nothing here yet!" and "Showing 0 of 0" */
              <div>
                <div className="px-6 py-14 text-xs font-medium text-slate-600">
                  Nothing here yet!
                </div>
                <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-end text-xs text-slate-500 font-sans">
                  Showing <span className="font-semibold text-slate-700 mx-1">0</span> of <span className="font-semibold text-slate-700 ml-1">0</span>
                </div>
              </div>
            ) : (
              /* When Projects match the criteria */
              <div className="divide-y divide-slate-100">
                {filteredProjects.map((project) => {
                  const isOngoing = project.status === 'ongoing';
                  const isClosed = project.status === 'closed';
                  const isBilled = project.status === 'billed';

                  return (
                    <div
                      key={project.id}
                      onClick={() => setSelectedProject(project)}
                      className="grid grid-cols-12 px-6 py-3.5 text-xs text-slate-700 items-center hover:bg-slate-50/70 transition-colors cursor-pointer group"
                    >
                      {/* Customer */}
                      <div className="col-span-3 pr-2">
                        <div className="font-semibold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                          {project.clientName}
                        </div>
                        <div className="text-[11px] text-slate-400 truncate">
                          {project.department || 'Corporate Engagement'}
                        </div>
                      </div>

                      {/* Title & Code */}
                      <div className="col-span-3 pr-2">
                        <div className="font-medium text-slate-800 truncate">
                          {project.title}
                        </div>
                        <div className="text-[11px] font-mono text-slate-400">
                          {project.code}
                        </div>
                      </div>

                      {/* Amount / Est. */}
                      <div className="col-span-2">
                        <div className="font-mono font-semibold text-slate-800">
                          ₹{(project.agreedFee || 0).toLocaleString('en-IN')}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          Est. {project.budgetedHours}h ({project.totalHoursBooked || 0}h logged)
                        </div>
                      </div>

                      {/* Status */}
                      <div className="col-span-2">
                        <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium ${
                          isOngoing 
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : isBilled 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : 'bg-slate-100 text-slate-700 border border-slate-200'
                        }`}>
                          {isOngoing ? 'In-progress' : isBilled ? 'Billed' : 'Completed'}
                        </span>
                      </div>

                      {/* Due date */}
                      <div className="col-span-2 font-mono text-slate-600 text-xs">
                        {project.targetCompletionDate || 'Not set'}
                      </div>
                    </div>
                  );
                })}

                {/* Footer with counts */}
                <div className="px-6 py-3.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500 font-sans">
                  <span>
                    Showing filtered projects
                  </span>
                  <div>
                    Showing <span className="font-semibold text-slate-700 mx-1">{filteredProjects.length}</span> of <span className="font-semibold text-slate-700 ml-1">{workCodes.length}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 3. PROJECT DETAILS DRILLDOWN MODAL */}
      {selectedProject && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-2xs p-4 animate-in fade-in duration-150">
          <div className="relative w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 animate-in zoom-in-95 duration-150">
            <button
              type="button"
              onClick={() => setSelectedProject(null)}
              className="absolute right-4 top-4 rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-5 w-5" />
            </button>

            <div className="flex items-center gap-3 mb-4 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-100 flex items-center justify-center text-blue-600">
                <Briefcase className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">{selectedProject.title}</h3>
                <div className="text-xs font-mono text-slate-500">{selectedProject.code} · {selectedProject.clientName}</div>
              </div>
            </div>

            <div className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-3 p-3 bg-slate-50 rounded-xl border border-slate-100">
                <div>
                  <span className="text-slate-400 block text-[11px]">Agreed Engagement Fee</span>
                  <span className="font-bold text-slate-900 text-sm font-mono">
                    ₹{selectedProject.agreedFee?.toLocaleString('en-IN')}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Due Target Date</span>
                  <span className="font-bold text-slate-900 text-sm font-mono">
                    {selectedProject.targetCompletionDate || 'Open'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Budgeted Hours</span>
                  <span className="font-semibold text-slate-800">
                    {selectedProject.budgetedHours} hours
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block text-[11px]">Total Hours Logged</span>
                  <span className="font-semibold text-slate-800">
                    {selectedProject.totalHoursBooked || 0} hours
                  </span>
                </div>
              </div>

              <div>
                <span className="text-slate-500 font-bold block mb-1">Engagement Leadership</span>
                <p className="text-slate-700">
                  <span className="font-semibold">Engagement Partner:</span> {selectedProject.partnerName || 'CA Vikas Singhania'}
                </p>
                <p className="text-slate-700">
                  <span className="font-semibold">Practice Manager:</span> {selectedProject.managerName || 'CA Rajesh Gupta'}
                </p>
              </div>
            </div>

            <div className="mt-6 pt-3 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => {
                  setSelectedProject(null);
                  onSelectWorkCodeForTime?.(selectedProject.id);
                }}
                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold transition-colors"
              >
                Log Time for this Project
              </button>

              <button
                type="button"
                onClick={() => setSelectedProject(null)}
                className="px-4 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
