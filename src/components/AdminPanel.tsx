import React, { useState } from 'react';
import { 
  Users, 
  Clock, 
  Calendar as CalendarIcon, 
  Briefcase, 
  IndianRupee, 
  Plus, 
  Edit3, 
  CheckCircle2, 
  AlertCircle, 
  HelpCircle, 
  Search, 
  Filter, 
  Check, 
  X, 
  FileText,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  Tag
} from 'lucide-react';
import { 
  UserProfile, 
  WorkCode, 
  TimesheetEntry, 
  Client, 
  WorkCodeStatus, 
  BillingRole, 
  Department 
} from '../types';
import { storageService } from '../services/storageService';

interface AdminPanelProps {
  users: UserProfile[];
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
  clients: Client[];
  activeSubTab: string;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  users,
  workCodes,
  timesheets,
  clients,
  activeSubTab,
}) => {
  // State for user edit modal
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editRate, setEditRate] = useState<number>(0);
  const [editDesignation, setEditDesignation] = useState('');
  const [editBillingRole, setEditBillingRole] = useState<BillingRole>('Associate');
  const [editDepartment, setEditDepartment] = useState<Department>('Statutory Audit & Assurance');
  const [editPartnerId, setEditPartnerId] = useState('');
  const [editManagerId, setEditManagerId] = useState('');

  // State for new Work Code modal
  const [isAddWorkCodeOpen, setIsAddWorkCodeOpen] = useState(false);
  const [newCode, setNewCode] = useState(`JPNR/2025/AUD-${Math.floor(100 + Math.random() * 900)}`);
  const [newTitle, setNewTitle] = useState('');
  const [newClientId, setNewClientId] = useState(clients[0]?.id || '');
  const [newDept, setNewDept] = useState<Department>('Statutory Audit & Assurance');
  const [newPartnerId, setNewPartnerId] = useState(users.find(u => u.role === 'admin')?.id || '');
  const [newManagerId, setNewManagerId] = useState(users.find(u => u.role === 'manager')?.id || '');
  const [newAgreedFee, setNewAgreedFee] = useState<number>(500000);
  const [newBudgetedHours, setNewBudgetedHours] = useState<number>(250);
  const [newTargetDate, setNewTargetDate] = useState('2025-10-31');
  const [newDesc, setNewDesc] = useState('');
  const [newAssignedUserIds, setNewAssignedUserIds] = useState<string[]>(() => users.map(u => u.id));
  const [adminMemberInput, setAdminMemberInput] = useState('');

  // State for Billing / Invoicing Work Code modal
  const [invoicingCode, setInvoicingCode] = useState<WorkCode | null>(null);
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [invoiceAmount, setInvoiceAmount] = useState<number>(0);

  // State for Time Booking Modal (Admin time booking or on behalf of staff)
  const [isBookTimeOpen, setIsBookTimeOpen] = useState(false);
  const [selectedStaffId, setSelectedStaffId] = useState(users[0]?.id || '');
  const [bookWorkCodeId, setBookWorkCodeId] = useState(workCodes[0]?.id || '');
  const [bookDate, setBookDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookHours, setBookHours] = useState<number>(8);
  const [bookIsBillable, setBookIsBillable] = useState<boolean>(true);
  const [bookIsHoliday, setBookIsHoliday] = useState<boolean>(false);
  const [bookDescription, setBookDescription] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Calendar State
  const [calendarMonth, setCalendarMonth] = useState<Date>(new Date(2025, 8, 1)); // Sept 2025
  const [selectedDayEntries, setSelectedDayEntries] = useState<TimesheetEntry[] | null>(null);
  const [selectedDayString, setSelectedDayString] = useState<string>('');

  // Work Code Filter state
  const [workCodeFilterStatus, setWorkCodeFilterStatus] = useState<'all' | WorkCodeStatus>('all');
  const [workCodeSearch, setWorkCodeSearch] = useState('');

  // Timesheet Report Filter state
  const [tsStaffFilter, setTsStaffFilter] = useState('all');
  const [tsTypeFilter, setTsTypeFilter] = useState<'all' | 'billable' | 'non-billable' | 'holiday'>('all');

  // Handle User Edit Submit
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const partnerObj = users.find(u => u.id === editPartnerId);
    const managerObj = users.find(u => u.id === editManagerId);

    const updated: UserProfile = {
      ...editingUser,
      ratePerHour: editRate,
      designation: editDesignation,
      billingRole: editBillingRole,
      department: editDepartment,
      partnerId: editPartnerId,
      partnerName: partnerObj ? partnerObj.name : editingUser.partnerName,
      managerId: editManagerId,
      managerName: managerObj ? managerObj.name : editingUser.managerName
    };

    storageService.updateUser(updated);
    setEditingUser(null);
    setFeedback(`Updated staff profile and billing rate for ${updated.name}!`);
    setTimeout(() => setFeedback(null), 3500);
  };

  // Handle Add Work Code
  const handleCreateWorkCode = (e: React.FormEvent) => {
    e.preventDefault();
    const cli = clients.find(c => c.id === newClientId);
    const partner = users.find(u => u.id === newPartnerId);
    const manager = users.find(u => u.id === newManagerId);

    const created: WorkCode = {
      id: `wc_${Date.now()}`,
      code: newCode,
      title: newTitle,
      clientId: newClientId,
      clientName: cli ? cli.name : 'Client',
      department: newDept,
      partnerId: newPartnerId,
      partnerName: partner ? partner.name : 'Partner',
      managerId: newManagerId,
      managerName: manager ? manager.name : 'Manager',
      assignedUserIds: Array.from(new Set([...newAssignedUserIds, newPartnerId, newManagerId].filter(Boolean))) as string[],
      status: 'ongoing',
      createdAt: new Date().toISOString().split('T')[0],
      targetCompletionDate: newTargetDate,
      budgetedHours: newBudgetedHours,
      totalHoursBooked: 0,
      billableHoursBooked: 0,
      nonBillableHoursBooked: 0,
      holidayHoursBooked: 0,
      agreedFee: newAgreedFee,
      description: newDesc
    };

    storageService.addWorkCode(created);
    setIsAddWorkCodeOpen(false);
    setNewTitle('');
    setNewDesc('');
    setFeedback(`Created Work Code ${created.code} for ${created.clientName}!`);
    setTimeout(() => setFeedback(null), 3500);
  };

  // Handle Status Update for Work Code
  const handleStatusChange = (code: WorkCode, nextStatus: WorkCodeStatus) => {
    if (nextStatus === 'billed') {
      setInvoicingCode(code);
      setInvoiceAmount(code.agreedFee);
      setInvoiceNumber(`INV/JPNR/${new Date().getFullYear()}/${Math.floor(100 + Math.random() * 900)}`);
      return;
    }

    storageService.updateWorkCodeStatus(code.id, nextStatus);
    setFeedback(`Status of ${code.code} transitioned to ${nextStatus.toUpperCase()}.`);
    setTimeout(() => setFeedback(null), 3000);
  };

  // Handle Final Billing submission
  const handleFinalizeBilling = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invoicingCode) return;

    storageService.updateWorkCodeStatus(invoicingCode.id, 'billed', {
      billedAmount: invoiceAmount,
      invoiceNumber: invoiceNumber,
      billedDate: new Date().toISOString().split('T')[0]
    });

    setInvoicingCode(null);
    setFeedback(`Invoice ${invoiceNumber} issued for ${invoicingCode.code}! Status is now BILLED.`);
    setTimeout(() => setFeedback(null), 3500);
  };

  // Handle Time Booking
  const handleBookTimeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const staff = users.find(u => u.id === selectedStaffId);
    const wc = workCodes.find(w => w.id === bookWorkCodeId);

    if (!staff || !wc) return;
    if (!bookDescription.trim()) {
      alert('Description box is mandatory for audit time booking.');
      return;
    }

    storageService.addTimesheet({
      userId: staff.id,
      userName: staff.name,
      userRole: staff.role,
      userDesignation: staff.designation,
      userRatePerHour: staff.ratePerHour,
      workCodeId: wc.id,
      workCodeString: `${wc.code} - ${wc.clientName}`,
      clientId: wc.clientId,
      clientName: wc.clientName,
      date: bookDate,
      hours: Number(bookHours),
      isBillable: bookIsBillable,
      isHolidayWork: bookIsHoliday,
      description: bookDescription.trim(),
      status: 'approved',
      approvedByManagerId: staff.managerId
    });

    setIsBookTimeOpen(false);
    setBookDescription('');
    setFeedback(`Time booking of ${bookHours} hrs on ${wc.code} recorded successfully!`);
    setTimeout(() => setFeedback(null), 3500);
  };

  // KPI calculations for Timesheet Report
  const totalReportHours = timesheets.reduce((acc, t) => acc + t.hours, 0);
  const totalBillableHours = timesheets.filter(t => t.isBillable).reduce((acc, t) => acc + t.hours, 0);
  const totalNonBillableHours = timesheets.filter(t => !t.isBillable).reduce((acc, t) => acc + t.hours, 0);
  const totalHolidayHours = timesheets.filter(t => t.isHolidayWork).reduce((acc, t) => acc + t.hours, 0);

  // Filtered timesheets for the report
  const filteredTimesheets = timesheets.filter(t => {
    if (tsStaffFilter !== 'all' && t.userId !== tsStaffFilter) return false;
    if (tsTypeFilter === 'billable' && !t.isBillable) return false;
    if (tsTypeFilter === 'non-billable' && t.isBillable) return false;
    if (tsTypeFilter === 'holiday' && !t.isHolidayWork) return false;
    return true;
  });

  // Calendar matrix generator (September 2025)
  const renderCalendar = () => {
    const year = calendarMonth.getFullYear();
    const month = calendarMonth.getMonth();
    const firstDayIndex = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const days = [];
    // Padding
    for (let i = 0; i < firstDayIndex; i++) {
      days.push(<div key={`pad-${i}`} className="h-24 bg-slate-50/40 border border-slate-100 p-1" />);
    }

    // Days
    for (let d = 1; d <= daysInMonth; d++) {
      const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayEntries = timesheets.filter(t => t.date === dateStr);
      const dayHours = dayEntries.reduce((acc, t) => acc + t.hours, 0);
      const hasHolidayWork = dayEntries.some(t => t.isHolidayWork);
      const isWeekend = new Date(year, month, d).getDay() === 0 || new Date(year, month, d).getDay() === 6;

      days.push(
        <div 
          key={`day-${d}`}
          onClick={() => {
            setSelectedDayEntries(dayEntries);
            setSelectedDayString(dateStr);
          }}
          className={`h-24 border border-slate-200 p-1.5 transition-all cursor-pointer hover:bg-slate-50 relative ${
            isWeekend ? 'bg-amber-50/30' : 'bg-white'
          } ${selectedDayString === dateStr ? 'ring-2 ring-slate-900 z-10' : ''}`}
        >
          <div className="flex items-center justify-between">
            <span className={`text-xs font-bold ${isWeekend ? 'text-amber-800' : 'text-slate-800'}`}>
              {d}
            </span>
            {hasHolidayWork && (
              <span className="text-[9px] bg-rose-100 text-rose-800 font-bold px-1 rounded-sm">
                Holiday
              </span>
            )}
          </div>

          {dayHours > 0 && (
            <div className="mt-1.5 space-y-1">
              <div className="text-[11px] font-bold text-slate-900 bg-slate-100 rounded-sm px-1 py-0.5 flex justify-between">
                <span>{dayHours} hrs</span>
                <span className="text-[9px] text-slate-500">{dayEntries.length} logs</span>
              </div>
              <div className="text-[9px] text-slate-500 truncate">
                {dayEntries[0]?.clientName}
              </div>
            </div>
          )}
        </div>
      );
    }

    return days;
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          {feedback}
        </div>
      )}

      {/* SUB-TAB 1: USER MASTER, DESIGNATIONS & BILLING RATES */}
      {(activeSubTab === 'overview' || activeSubTab === 'admin' || activeSubTab === 'users' || activeSubTab === 'team') && (
        <div className="space-y-5">
          {/* Section Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-purple-700" />
                Staff Directory, Billing Roles & Hourly Rates (Admin Governance)
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Manage user billable hours, non-billable hours, designations, rate per hour, billing roles, departments, partners, and managers.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsBookTimeOpen(true)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Clock className="h-3.5 w-3.5" />
                Book Time (Description Box)
              </button>
            </div>
          </div>

          {/* User Master Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
                <tr>
                  <th className="px-4 py-3">User & Designation</th>
                  <th className="px-4 py-3">Billing Role & Dept</th>
                  <th className="px-4 py-3">Rate / Hour</th>
                  <th className="px-4 py-3">Partner & Manager</th>
                  <th className="px-3 py-3 text-center">Billable Hrs</th>
                  <th className="px-3 py-3 text-center">Non-Billable</th>
                  <th className="px-3 py-3 text-center">Holiday Hrs</th>
                  <th className="px-3 py-3 text-center">Total Hrs</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map(user => {
                  const userTimesheets = timesheets.filter(t => t.userId === user.id);
                  const bHrs = userTimesheets.filter(t => t.isBillable).reduce((acc, t) => acc + t.hours, 0);
                  const nbHrs = userTimesheets.filter(t => !t.isBillable).reduce((acc, t) => acc + t.hours, 0);
                  const hHrs = userTimesheets.filter(t => t.isHolidayWork).reduce((acc, t) => acc + t.hours, 0);
                  const totHrs = userTimesheets.reduce((acc, t) => acc + t.hours, 0);

                  return (
                    <tr key={user.id} className="hover:bg-slate-50/60 transition-colors">
                      <td className="px-4 py-3">
                        <div className="font-bold text-slate-900">{user.name}</div>
                        <div className="text-[11px] text-slate-500 font-medium">{user.designation}</div>
                        <div className="text-[10px] font-mono text-slate-400">{user.email}</div>
                      </td>

                      <td className="px-4 py-3">
                        <span className="inline-block px-2 py-0.5 rounded-sm text-[10px] font-semibold bg-purple-50 text-purple-800 border border-purple-200">
                          {user.billingRole}
                        </span>
                        <div className="text-[11px] text-slate-600 mt-1">{user.department}</div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="font-mono font-bold text-slate-900 text-sm">
                          ₹{user.ratePerHour.toLocaleString('en-IN')}<span className="text-[10px] text-slate-500 font-normal">/hr</span>
                        </div>
                      </td>

                      <td className="px-4 py-3">
                        <div className="text-[11px]">
                          <span className="text-slate-400">Partner: </span>
                          <span className="font-medium text-slate-800">{user.partnerName}</span>
                        </div>
                        <div className="text-[11px] mt-0.5">
                          <span className="text-slate-400">Manager: </span>
                          <span className="font-medium text-slate-800">{user.managerName}</span>
                        </div>
                      </td>

                      <td className="px-3 py-3 text-center font-bold text-emerald-700">
                        {bHrs.toFixed(1)}
                      </td>

                      <td className="px-3 py-3 text-center text-slate-500">
                        {nbHrs.toFixed(1)}
                      </td>

                      <td className="px-3 py-3 text-center font-bold text-rose-700 bg-rose-50/40">
                        {hHrs.toFixed(1)}
                      </td>

                      <td className="px-3 py-3 text-center font-bold text-slate-900 bg-slate-50/40">
                        {totHrs.toFixed(1)}
                      </td>

                      <td className="px-4 py-3 text-right">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingUser(user);
                            setEditRate(user.ratePerHour);
                            setEditDesignation(user.designation);
                            setEditBillingRole(user.billingRole);
                            setEditDepartment(user.department);
                            setEditPartnerId(user.partnerId);
                            setEditManagerId(user.managerId);
                          }}
                          className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors inline-flex items-center gap-1"
                        >
                          <Edit3 className="h-3 w-3 text-slate-500" />
                          Edit Rates & Role
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: TIMESHEET REPORT (Billable, Non-Billable, Holiday & Total Hours) */}
      {(activeSubTab === 'timesheet-report' || activeSubTab === 'timesheets' || activeSubTab === 'reports') && (
        <div className="space-y-5">
          {/* KPI Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Billable Hours</div>
              <div className="text-2xl font-bold text-emerald-700 mt-1 font-mono">
                {totalBillableHours.toFixed(1)} <span className="text-xs font-normal text-slate-400">hrs</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">
                {totalReportHours > 0 ? ((totalBillableHours / totalReportHours) * 100).toFixed(1) : 0}% of all logged effort
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Non-Billable Hours</div>
              <div className="text-2xl font-bold text-slate-700 mt-1 font-mono">
                {totalNonBillableHours.toFixed(1)} <span className="text-xs font-normal text-slate-400">hrs</span>
              </div>
              <div className="text-[11px] text-slate-500 mt-1">Internal research & firm CPD</div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 shadow-2xs">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-800">Work on Holiday Hours</div>
              <div className="text-2xl font-bold text-rose-700 mt-1 font-mono">
                {totalHolidayHours.toFixed(1)} <span className="text-xs font-normal text-rose-400">hrs</span>
              </div>
              <div className="text-[11px] text-rose-700 mt-1">Saturdays, Sundays & Firm Holidays</div>
            </div>

            <div className="rounded-xl border border-slate-900 bg-slate-900 text-white p-4 shadow-2xs">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-300">Total Practice Hours</div>
              <div className="text-2xl font-bold text-white mt-1 font-mono">
                {totalReportHours.toFixed(1)} <span className="text-xs font-normal text-slate-400">hrs</span>
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Total recorded firm timesheets</div>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200">
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-slate-400" />
              <span className="text-xs font-bold text-slate-700">Filter Timesheet Report:</span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <select
                value={tsStaffFilter}
                onChange={(e) => setTsStaffFilter(e.target.value)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-slate-800"
              >
                <option value="all">All Staff Members ({users.length})</option>
                {users.map(u => (
                  <option key={u.id} value={u.id}>{u.name} ({u.designation})</option>
                ))}
              </select>

              <select
                value={tsTypeFilter}
                onChange={(e) => setTsTypeFilter(e.target.value as any)}
                className="rounded-md border border-slate-300 bg-white px-2.5 py-1 text-slate-800"
              >
                <option value="all">All Hours Classifications</option>
                <option value="billable">Billable Hours Only</option>
                <option value="non-billable">Non-Billable Hours Only</option>
                <option value="holiday">Work on Holiday / Weekend Only</option>
              </select>

              <button
                type="button"
                onClick={() => setIsBookTimeOpen(true)}
                className="px-3 py-1 bg-slate-900 text-white rounded-md font-semibold hover:bg-slate-800"
              >
                + New Time Entry
              </button>
            </div>
          </div>

          {/* Timesheet Entries List with mandatory Description Box */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Staff / Designation</th>
                  <th className="px-4 py-3">Work Code & Client</th>
                  <th className="px-3 py-3 text-center">Hours</th>
                  <th className="px-3 py-3 text-center">Classification</th>
                  <th className="px-3 py-3 text-center">Holiday Work</th>
                  <th className="px-5 py-3">Description Box (Mandatory Audit Detail)</th>
                  <th className="px-3 py-3 text-center">Status</th>
                  <th className="px-3 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredTimesheets.map(entry => (
                  <tr key={entry.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {entry.date}
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-slate-900">{entry.userName}</div>
                      <div className="text-[10px] text-slate-500">{entry.userDesignation}</div>
                    </td>

                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{entry.workCodeString}</div>
                    </td>

                    <td className="px-3 py-3 text-center font-bold text-slate-900 font-mono text-sm">
                      {entry.hours}
                    </td>

                    <td className="px-3 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        entry.isBillable 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-600'
                      }`}>
                        {entry.isBillable ? 'Billable' : 'Non-Billable'}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-center">
                      {entry.isHolidayWork ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                          Holiday Work
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Regular</span>
                      )}
                    </td>

                    <td className="px-5 py-3 max-w-md">
                      <div className="rounded-md bg-slate-50 p-2 text-[11px] text-slate-700 font-sans border border-slate-200/60 leading-relaxed">
                        {entry.description}
                      </div>
                    </td>

                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        entry.status === 'approved' 
                          ? 'bg-emerald-100 text-emerald-800' 
                          : 'bg-amber-100 text-amber-800'
                      }`}>
                        {entry.status.toUpperCase()}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => storageService.deleteTimesheet(entry.id)}
                        className="text-slate-400 hover:text-rose-600 p-1"
                        title="Delete timesheet entry"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: INTERACTIVE CALENDAR VIEW */}
      {activeSubTab === 'calendar' && (
        <div className="space-y-5">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <CalendarIcon className="h-5 w-5 text-purple-700" />
                Timesheet Booking Calendar Ledger
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Visual matrix of daily booked hours, work on holiday flags, and activity descriptions
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsBookTimeOpen(true)}
                className="px-3 py-1.5 text-xs font-semibold bg-slate-900 text-white rounded-lg hover:bg-slate-800"
              >
                + Book Time on Calendar
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Calendar Grid */}
            <div className="lg:col-span-2 rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-bold text-sm text-slate-800">
                  {calendarMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                </h3>
                <div className="flex items-center gap-2 text-xs">
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <span className="h-2.5 w-2.5 rounded-xs bg-amber-100 border border-amber-300" /> Weekend
                  </span>
                  <span className="inline-flex items-center gap-1 text-slate-500">
                    <span className="h-2.5 w-2.5 rounded-xs bg-rose-100 border border-rose-300" /> Holiday Work
                  </span>
                </div>
              </div>

              {/* Weekday headers */}
              <div className="grid grid-cols-7 gap-px text-center text-[11px] font-bold text-slate-500 mb-1">
                <div>Sun</div>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div>Sat</div>
              </div>

              {/* Matrix days */}
              <div className="grid grid-cols-7 gap-px bg-slate-200 rounded-lg overflow-hidden border border-slate-200">
                {renderCalendar()}
              </div>
            </div>

            {/* Selected Day Details Panel */}
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <h3 className="font-bold text-sm text-slate-900 border-b border-slate-100 pb-2 flex items-center justify-between">
                <span>Date Ledger: {selectedDayString || 'Select a day'}</span>
                {selectedDayEntries && (
                  <span className="text-xs text-emerald-700 font-mono font-bold">
                    {selectedDayEntries.reduce((acc, t) => acc + t.hours, 0)} hrs total
                  </span>
                )}
              </h3>

              <div className="mt-3 space-y-3 overflow-y-auto max-h-[500px]">
                {!selectedDayEntries || selectedDayEntries.length === 0 ? (
                  <div className="text-center py-12 text-slate-400 text-xs">
                    Click any day on the calendar to inspect logged timesheet entries and descriptions.
                  </div>
                ) : (
                  selectedDayEntries.map(entry => (
                    <div key={entry.id} className="rounded-lg border border-slate-200 p-3 bg-slate-50/50 text-xs space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-slate-900">{entry.userName}</span>
                        <span className="font-mono font-bold text-slate-800 bg-white px-2 py-0.5 rounded-sm border border-slate-200">
                          {entry.hours} hrs
                        </span>
                      </div>

                      <div className="text-[11px] text-slate-600 font-medium">
                        {entry.workCodeString}
                      </div>

                      <div className="flex items-center gap-2 text-[10px]">
                        <span className={`px-1.5 py-0.2 rounded-sm font-semibold ${entry.isBillable ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'}`}>
                          {entry.isBillable ? 'Billable' : 'Non-Billable'}
                        </span>
                        {entry.isHolidayWork && (
                          <span className="px-1.5 py-0.2 rounded-sm font-bold bg-rose-100 text-rose-800">
                            Work on Holiday
                          </span>
                        )}
                      </div>

                      <div>
                        <div className="text-[10px] uppercase font-bold text-slate-400">Description Box:</div>
                        <div className="text-slate-700 text-[11px] bg-white p-2 rounded-md border border-slate-200 mt-1 leading-relaxed">
                          {entry.description}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: WORK CODES & BILLING ENGINE */}
      {activeSubTab === 'work-codes' && (
        <div className="space-y-5">
          {/* Top Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Briefcase className="h-5 w-5 text-purple-700" />
                Work Codes & Engagement Billing Status
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Work code status: <span className="font-semibold text-blue-700">Ongoing</span>, <span className="font-semibold text-slate-700">Closed</span>, and <span className="font-semibold text-emerald-700">Billed</span>.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsAddWorkCodeOpen(true)}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-slate-900 text-white hover:bg-slate-800 transition-colors flex items-center gap-1.5 shadow-xs"
              >
                <Plus className="h-3.5 w-3.5" />
                Add New Work Code
              </button>
            </div>
          </div>

          {/* Status Filter & Search */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 bg-white p-3 rounded-xl border border-slate-200 text-xs">
            <div className="flex items-center gap-2">
              <span className="font-bold text-slate-700">Filter By Status:</span>
              <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50">
                <button
                  onClick={() => setWorkCodeFilterStatus('all')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                    workCodeFilterStatus === 'all' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  All ({workCodes.length})
                </button>
                <button
                  onClick={() => setWorkCodeFilterStatus('ongoing')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                    workCodeFilterStatus === 'ongoing' ? 'bg-blue-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Ongoing ({workCodes.filter(w => w.status === 'ongoing').length})
                </button>
                <button
                  onClick={() => setWorkCodeFilterStatus('closed')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                    workCodeFilterStatus === 'closed' ? 'bg-slate-800 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Closed ({workCodes.filter(w => w.status === 'closed').length})
                </button>
                <button
                  onClick={() => setWorkCodeFilterStatus('billed')}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-colors ${
                    workCodeFilterStatus === 'billed' ? 'bg-emerald-600 text-white shadow-2xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Billed ({workCodes.filter(w => w.status === 'billed').length})
                </button>
              </div>
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search work code or client..."
                value={workCodeSearch}
                onChange={(e) => setWorkCodeSearch(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800"
              />
            </div>
          </div>

          {/* Work Codes List */}
          <div className="space-y-3">
            {workCodes
              .filter(w => workCodeFilterStatus === 'all' || w.status === workCodeFilterStatus)
              .filter(w => !workCodeSearch || w.code.toLowerCase().includes(workCodeSearch.toLowerCase()) || w.clientName.toLowerCase().includes(workCodeSearch.toLowerCase()) || w.title.toLowerCase().includes(workCodeSearch.toLowerCase()))
              .map(code => (
                <div 
                  key={code.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 text-sm bg-slate-100 px-2 py-0.5 rounded-sm">
                          {code.code}
                        </span>
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                          code.status === 'billed' 
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200' 
                            : (code.status === 'ongoing' ? 'bg-blue-100 text-blue-800 border border-blue-200' : 'bg-slate-200 text-slate-800')
                        }`}>
                          {code.status}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          {code.department}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 mt-1">
                        {code.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Client: <strong className="text-slate-800">{code.clientName}</strong> | Partner: <span className="font-medium">{code.partnerName}</span> | Manager: <span className="font-medium">{code.managerName}</span>
                      </p>
                    </div>

                    {/* Stats & Status Actions */}
                    <div className="flex items-center gap-4 text-xs">
                      <div className="text-right">
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Agreed Fee / Billed</div>
                        <div className="font-mono font-bold text-slate-900 text-sm">
                          ₹{code.agreedFee.toLocaleString('en-IN')}
                        </div>
                        {code.status === 'billed' && (
                          <div className="text-[10px] text-emerald-700 font-semibold font-mono">
                            Inv: {code.invoiceNumber}
                          </div>
                        )}
                      </div>

                      <div className="text-right border-l border-slate-200 pl-4">
                        <div className="text-[10px] text-slate-400 uppercase font-bold">Tracked Hours</div>
                        <div className="font-mono font-bold text-slate-900 text-sm">
                          {code.totalHoursBooked} / {code.budgetedHours} <span className="text-[10px] font-normal text-slate-400">hrs</span>
                        </div>
                        <div className="text-[10px] text-slate-500">
                          Billable: {code.billableHoursBooked}h | Holiday: {code.holidayHoursBooked}h
                        </div>
                      </div>

                      {/* Status changer buttons */}
                      <div className="flex items-center gap-1.5 border-l border-slate-200 pl-4">
                        {code.status !== 'ongoing' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(code, 'ongoing')}
                            className="px-2.5 py-1 text-[11px] font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md"
                          >
                            Mark Ongoing
                          </button>
                        )}
                        {code.status !== 'closed' && code.status !== 'billed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(code, 'closed')}
                            className="px-2.5 py-1 text-[11px] font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                          >
                            Mark Closed
                          </button>
                        )}
                        {code.status !== 'billed' && (
                          <button
                            type="button"
                            onClick={() => handleStatusChange(code, 'billed')}
                            className="px-2.5 py-1 text-[11px] font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md shadow-xs flex items-center gap-1"
                          >
                            <IndianRupee className="h-3 w-3" />
                            Raise Bill
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
          </div>
        </div>
      )}

      {/* MODAL 1: EDIT USER PROFILE, DESIGNATION & HOURLY RATES */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">
                Edit Staff Profile & Hourly Billing Rate
              </h3>
              <button onClick={() => setEditingUser(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Staff Full Name</label>
                <input
                  type="text"
                  disabled
                  value={editingUser.name}
                  className="w-full rounded-md border border-slate-200 bg-slate-100 p-2 text-slate-600"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Designation</label>
                  <input
                    type="text"
                    required
                    value={editDesignation}
                    onChange={(e) => setEditDesignation(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Rate Per Hour (INR ₹)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={50}
                    value={editRate}
                    onChange={(e) => setEditRate(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Billing Role</label>
                  <select
                    value={editBillingRole}
                    onChange={(e) => setEditBillingRole(e.target.value as BillingRole)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  >
                    <option value="Partner">Partner</option>
                    <option value="Senior Manager">Senior Manager</option>
                    <option value="Engagement Manager">Engagement Manager</option>
                    <option value="Senior Consultant">Senior Consultant</option>
                    <option value="Associate">Associate</option>
                    <option value="Article Trainee">Article Trainee</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value as Department)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  >
                    <option value="Statutory Audit & Assurance">Statutory Audit & Assurance</option>
                    <option value="Direct Taxation & Transfer Pricing">Direct Taxation & Transfer Pricing</option>
                    <option value="Indirect Taxation / GST">Indirect Taxation / GST</option>
                    <option value="Corporate Advisory & M&A">Corporate Advisory & M&A</option>
                    <option value="Risk Advisory & Internal Audit">Risk Advisory & Internal Audit</option>
                    <option value="Accounting & Compliance">Accounting & Compliance</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Partner of the User</label>
                  <select
                    value={editPartnerId}
                    onChange={(e) => setEditPartnerId(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.designation})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Manager of the User</label>
                  <select
                    value={editManagerId}
                    onChange={(e) => setEditManagerId(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.designation})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                >
                  Save Profile & Rates
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: ADD WORK CODE MODAL */}
      {isAddWorkCodeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">
                Create New Client Engagement Work Code
              </h3>
              <button onClick={() => setIsAddWorkCodeOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCreateWorkCode} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Work Code Identifier</label>
                  <input
                    type="text"
                    required
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono font-bold"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Client Organization</label>
                  <select
                    value={newClientId}
                    onChange={(e) => setNewClientId(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  >
                    {clients.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Engagement Title</label>
                <input
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g. FY 2024-25 Tax Audit & Transfer Pricing Study"
                  className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Department</label>
                  <select
                    value={newDept}
                    onChange={(e) => setNewDept(e.target.value as Department)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  >
                    <option value="Statutory Audit & Assurance">Statutory Audit & Assurance</option>
                    <option value="Direct Taxation & Transfer Pricing">Direct Taxation & Transfer Pricing</option>
                    <option value="Indirect Taxation / GST">Indirect Taxation / GST</option>
                    <option value="Corporate Advisory & M&A">Corporate Advisory & M&A</option>
                    <option value="Risk Advisory & Internal Audit">Risk Advisory & Internal Audit</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Agreed Fee (INR ₹)</label>
                  <input
                    type="number"
                    required
                    min={10000}
                    step={10000}
                    value={newAgreedFee}
                    onChange={(e) => setNewAgreedFee(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Budgeted Hours</label>
                  <input
                    type="number"
                    required
                    min={10}
                    value={newBudgetedHours}
                    onChange={(e) => setNewBudgetedHours(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Target Completion Date</label>
                  <input
                    type="date"
                    required
                    value={newTargetDate}
                    onChange={(e) => setNewTargetDate(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  />
                </div>
              </div>

              {/* Assignees / Team Members (No checkboxes) */}
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-800">
                    Allocated Assignees & Team Members ({newAssignedUserIds.length})
                  </label>
                  {newAssignedUserIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setNewAssignedUserIds([])}
                      className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
                    >
                      Clear All
                    </button>
                  )}
                </div>

                <div className="flex gap-1.5 w-full">
                  <input
                    type="text"
                    value={adminMemberInput}
                    onChange={(e) => setAdminMemberInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        const val = adminMemberInput.trim().toLowerCase();
                        const found = users.find(u => u.name.toLowerCase().includes(val));
                        if (found && !newAssignedUserIds.includes(found.id)) {
                          setNewAssignedUserIds(prev => [...prev, found.id]);
                          setAdminMemberInput('');
                        }
                      }
                    }}
                    placeholder="Search and add member by name..."
                    className="flex-1 rounded border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-800"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const val = adminMemberInput.trim().toLowerCase();
                      const found = users.find(u => u.name.toLowerCase().includes(val));
                      if (found && !newAssignedUserIds.includes(found.id)) {
                        setNewAssignedUserIds(prev => [...prev, found.id]);
                        setAdminMemberInput('');
                      }
                    }}
                    disabled={!adminMemberInput.trim()}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold rounded cursor-pointer disabled:cursor-not-allowed"
                  >
                    Add
                  </button>
                </div>

                <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1.5 bg-white rounded border border-slate-200">
                  {newAssignedUserIds.map(id => {
                    const u = users.find(user => user.id === id);
                    if (!u) return null;
                    return (
                      <span
                        key={id}
                        className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-slate-100 text-slate-800 text-xs font-medium"
                      >
                        <span>{u.name}</span>
                        <button
                          type="button"
                          onClick={() => setNewAssignedUserIds(prev => prev.filter(uid => uid !== id))}
                          className="text-slate-400 hover:text-rose-600"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Scope & Description</label>
                <textarea
                  rows={2}
                  value={newDesc}
                  onChange={(e) => setNewDesc(e.target.value)}
                  placeholder="Audit scope, statutory requirements, deliverables..."
                  className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsAddWorkCodeOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg"
                >
                  Create Work Code
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: INVOICE / RAISE BILL MODAL */}
      {invoicingCode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900">
                Raise Fee Bill & Liquidate Work Code
              </h3>
              <button onClick={() => setInvoicingCode(null)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleFinalizeBilling} className="space-y-3">
              <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-emerald-950">
                <div className="font-bold text-xs">{invoicingCode.code} - {invoicingCode.clientName}</div>
                <div className="text-[11px] text-emerald-800 mt-0.5">Agreed Fee: ₹{invoicingCode.agreedFee.toLocaleString('en-IN')}</div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Invoice / Fee Note Number</label>
                <input
                  type="text"
                  required
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono font-bold"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Billed Fee Amount (INR ₹)</label>
                <input
                  type="number"
                  required
                  min={1}
                  value={invoiceAmount}
                  onChange={(e) => setInvoiceAmount(Number(e.target.value))}
                  className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono font-bold"
                />
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setInvoicingCode(null)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs"
                >
                  Confirm & Mark Billed
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 4: TIME BOOKING (WITH MANDATORY DESCRIPTION BOX) */}
      {isBookTimeOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl border border-slate-200 text-xs">
            <div className="flex justify-between items-center mb-4 pb-2 border-b border-slate-100">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Clock className="h-4 w-4 text-purple-700" />
                Book Practice Time (Admin Portal)
              </h3>
              <button onClick={() => setIsBookTimeOpen(false)} className="text-slate-400 hover:text-slate-600">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleBookTimeSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Book On Behalf Of Staff</label>
                  <select
                    value={selectedStaffId}
                    onChange={(e) => setSelectedStaffId(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  >
                    {users.map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.designation})</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Assigned Work Code</label>
                  <select
                    value={bookWorkCodeId}
                    onChange={(e) => setBookWorkCodeId(e.target.value)}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono"
                  >
                    {workCodes.filter(w => w.status !== 'billed').map(w => (
                      <option key={w.id} value={w.id}>{w.code} - {w.clientName}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Date</label>
                  <input
                    type="date"
                    required
                    value={bookDate}
                    onChange={(e) => {
                      setBookDate(e.target.value);
                      const d = new Date(e.target.value).getDay();
                      if (d === 0 || d === 6) {
                        setBookIsHoliday(true);
                      }
                    }}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hours Logged</label>
                  <input
                    type="number"
                    required
                    min={0.5}
                    max={24}
                    step={0.5}
                    value={bookHours}
                    onChange={(e) => setBookHours(Number(e.target.value))}
                    className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookIsBillable}
                    onChange={(e) => setBookIsBillable(e.target.checked)}
                    className="rounded-xs text-slate-900"
                  />
                  <span className="font-semibold text-slate-800">Billable to Client</span>
                </label>

                <label className="flex items-center gap-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={bookIsHoliday}
                    onChange={(e) => setBookIsHoliday(e.target.checked)}
                    className="rounded-xs text-rose-600"
                  />
                  <span className="font-semibold text-rose-800">Work on Holiday / Weekend</span>
                </label>
              </div>

              {/* MANDATORY DESCRIPTION BOX */}
              <div>
                <label className="block font-bold text-slate-900 mb-1">
                  Description Box (Mandatory Audit Detail) *
                </label>
                <textarea
                  rows={3}
                  required
                  value={bookDescription}
                  onChange={(e) => setBookDescription(e.target.value)}
                  placeholder="Detailed description of audit procedure, testing sample, tax review, or statutory deliverable performed..."
                  className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-slate-800 text-xs focus:ring-2 focus:ring-slate-900"
                />
                <p className="text-[10px] text-slate-400 mt-0.5">
                  Detailed description is required by JPNR quality review standards.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsBookTimeOpen(false)}
                  className="px-4 py-2 font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg shadow-xs"
                >
                  Record Time Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
