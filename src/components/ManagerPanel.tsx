import React, { useState } from 'react';
import { 
  Briefcase, 
  Clock, 
  Users, 
  CheckCircle2, 
  XCircle, 
  HelpCircle, 
  Filter, 
  Search, 
  Calendar as CalendarIcon, 
  Check, 
  X,
  FileText,
  Plus
} from 'lucide-react';
import { UserProfile, WorkCode, TimesheetEntry, Client, WorkCodeStatus } from '../types';
import { storageService } from '../services/storageService';

interface ManagerPanelProps {
  currentUser: UserProfile;
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
  users: UserProfile[];
  activeSubTab: string;
}

export const ManagerPanel: React.FC<ManagerPanelProps> = ({
  currentUser,
  workCodes,
  timesheets,
  users,
  activeSubTab,
}) => {
  const [workCodeFilter, setWorkCodeFilter] = useState<'in-progress' | 'closed'>('in-progress');
  const [searchQuery, setSearchQuery] = useState('');
  
  // Manager Time Booking Form state
  const [bookWorkCodeId, setBookWorkCodeId] = useState(workCodes[0]?.id || '');
  const [bookDate, setBookDate] = useState(new Date().toISOString().split('T')[0]);
  const [bookHours, setBookHours] = useState<number>(6);
  const [bookIsBillable, setBookIsBillable] = useState(true);
  const [bookIsHoliday, setBookIsHoliday] = useState(false);
  const [bookDescription, setBookDescription] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Filter work codes for manager: ongoing vs closed
  const relevantWorkCodes = workCodes.filter(w => {
    if (workCodeFilter === 'in-progress') {
      return w.status === 'ongoing';
    } else {
      return w.status === 'closed' || w.status === 'billed';
    }
  }).filter(w => {
    if (!searchQuery) return true;
    return (
      w.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      w.clientName.toLowerCase().includes(searchQuery.toLowerCase())
    );
  });

  // Team submissions: team members managed by this manager or in the same department
  const teamMembers = users.filter(u => u.managerId === currentUser.id || u.department === currentUser.department);
  const teamMemberIds = teamMembers.map(u => u.id);
  const teamTimesheets = timesheets.filter(t => teamMemberIds.includes(t.userId));

  // Handle Approve/Reject
  const handleApprove = (id: string) => {
    storageService.updateTimesheetStatus(id, 'approved', currentUser.id);
    setFeedback('Timesheet entry approved successfully!');
    setTimeout(() => setFeedback(null), 3000);
  };

  const handleReject = (id: string) => {
    storageService.updateTimesheetStatus(id, 'rejected', currentUser.id);
    setFeedback('Timesheet entry returned for correction.');
    setTimeout(() => setFeedback(null), 3000);
  };

  // Handle Manager Time Booking
  const handleManagerBookTime = (e: React.FormEvent) => {
    e.preventDefault();
    const wc = workCodes.find(w => w.id === bookWorkCodeId);
    if (!wc) return;

    if (!bookDescription.trim()) {
      alert('Description box is mandatory for audit time booking.');
      return;
    }

    storageService.addTimesheet({
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      userDesignation: currentUser.designation,
      userRatePerHour: currentUser.ratePerHour,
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
      approvedByManagerId: currentUser.id
    });

    setBookDescription('');
    setFeedback(`Successfully recorded ${bookHours} hrs on ${wc.code}!`);
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900 flex items-center gap-2">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          {feedback}
        </div>
      )}

      {/* SECTION 1: WORK CODES (In-Progress & Closed, only time booked per work code) */}
      {(activeSubTab === 'manager-work-codes' || activeSubTab === 'manager') && (
        <div className="space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-blue-700" />
                  Department Work Codes (Manager View)
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Displays work codes assigned to your engagements, time booked per work code, in-progress work codes, and closed work codes.
              </p>
            </div>

            {/* In-Progress vs Closed Switcher */}
            <div className="inline-flex rounded-lg border border-slate-200 p-0.5 bg-slate-50 text-xs">
              <button
                type="button"
                onClick={() => setWorkCodeFilter('in-progress')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                  workCodeFilter === 'in-progress'
                    ? 'bg-blue-600 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                In-Progress Work Codes ({workCodes.filter(w => w.status === 'ongoing').length})
              </button>
              <button
                type="button"
                onClick={() => setWorkCodeFilter('closed')}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors ${
                  workCodeFilter === 'closed'
                    ? 'bg-slate-800 text-white shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Closed Work Codes ({workCodes.filter(w => w.status === 'closed' || w.status === 'billed').length})
              </button>
            </div>
          </div>

          {/* Search bar */}
          <div className="relative w-full max-w-md">
            <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search assigned work codes or clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-md border border-slate-300 bg-white pl-8 pr-3 py-1.5 text-xs text-slate-800"
            />
          </div>

          {/* Work Codes Cards showing ONLY time booked per work code */}
          <div className="space-y-3">
            {relevantWorkCodes.length === 0 ? (
              <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-xs text-slate-400">
                No {workCodeFilter === 'in-progress' ? 'in-progress' : 'closed'} work codes found matching your criteria.
              </div>
            ) : (
              relevantWorkCodes.map(code => (
                <div 
                  key={code.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-slate-300 transition-colors"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 text-sm bg-slate-100 px-2 py-0.5 rounded-sm">
                          {code.code}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          code.status === 'ongoing' 
                            ? 'bg-blue-100 text-blue-800 border border-blue-200' 
                            : 'bg-slate-200 text-slate-800'
                        }`}>
                          {code.status === 'ongoing' ? 'In-Progress' : 'Closed'}
                        </span>
                        <span className="text-xs text-slate-500 font-medium">
                          {code.department}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 mt-1">
                        {code.title}
                      </h3>
                      <p className="text-xs text-slate-600 mt-0.5">
                        Client: <strong className="text-slate-800">{code.clientName}</strong> | Partner-in-Charge: <span className="font-medium">{code.partnerName}</span>
                      </p>
                    </div>

                    {/* ONLY TIME BOOKED PER WORK CODE (NO ADMIN RATES) */}
                    <div className="rounded-lg bg-blue-50/60 border border-blue-100 p-3 text-right">
                      <div className="text-[10px] uppercase font-bold text-blue-800 tracking-wider">
                        Time Booked on Work Code
                      </div>
                      <div className="font-mono font-bold text-blue-950 text-xl mt-0.5">
                        {code.totalHoursBooked} <span className="text-xs font-normal text-blue-700">/ {code.budgetedHours} hrs</span>
                      </div>
                      <div className="text-[10px] text-blue-800 mt-1">
                        Billable: {code.billableHoursBooked}h | Holiday: {code.holidayHoursBooked}h
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {/* SECTION 2: TEAM REPORTS (Submissions, Approvals, Holiday hours) */}
      {(activeSubTab === 'manager-team-reports' || activeSubTab === 'team-report' || activeSubTab === 'team' || activeSubTab === 'reports') && (
        <div className="space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Users className="h-5 w-5 text-blue-700" />
                Team Reports & Timesheet Approvals Queue
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Review submitted timesheets for staff members in your department, verify holiday hours, and approve logs.
              </p>
            </div>

            <div className="text-right text-xs">
              <span className="text-slate-500">Pending Approvals: </span>
              <strong className="text-amber-700 font-mono text-sm">
                {teamTimesheets.filter(t => t.status === 'submitted').length}
              </strong>
            </div>
          </div>

          {/* Team Summary KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Team Billable Effort</div>
              <div className="text-xl font-bold text-emerald-700 mt-1 font-mono">
                {teamTimesheets.filter(t => t.isBillable).reduce((acc, t) => acc + t.hours, 0).toFixed(1)} hrs
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Direct client engagement hours</div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
              <div className="text-xs font-semibold uppercase tracking-wider text-slate-500">Team Non-Billable Effort</div>
              <div className="text-xl font-bold text-slate-700 mt-1 font-mono">
                {teamTimesheets.filter(t => !t.isBillable).reduce((acc, t) => acc + t.hours, 0).toFixed(1)} hrs
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">Training, internal audit research</div>
            </div>

            <div className="rounded-xl border border-rose-200 bg-rose-50/50 p-4 shadow-2xs">
              <div className="text-xs font-bold uppercase tracking-wider text-rose-800">Team Holiday Work</div>
              <div className="text-xl font-bold text-rose-700 mt-1 font-mono">
                {teamTimesheets.filter(t => t.isHolidayWork).reduce((acc, t) => acc + t.hours, 0).toFixed(1)} hrs
              </div>
              <div className="text-[11px] text-rose-700 mt-0.5">Weekend & holiday overtime logs</div>
            </div>
          </div>

          {/* Team Submissions Table */}
          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Team Member</th>
                  <th className="px-4 py-3">Work Code & Client</th>
                  <th className="px-3 py-3 text-center">Hours</th>
                  <th className="px-3 py-3 text-center">Classification</th>
                  <th className="px-3 py-3 text-center">Holiday Work</th>
                  <th className="px-5 py-3">Description Box (Audit Detail)</th>
                  <th className="px-4 py-3 text-center">Status / Decision</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {teamTimesheets.map(entry => (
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
                        entry.isBillable ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {entry.isBillable ? 'Billable' : 'Non-Billable'}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-center">
                      {entry.isHolidayWork ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                          Holiday
                        </span>
                      ) : (
                        <span className="text-[10px] text-slate-400">Regular</span>
                      )}
                    </td>

                    <td className="px-5 py-3 max-w-md">
                      <div className="rounded-md bg-slate-50 p-2 text-[11px] text-slate-700 border border-slate-200/60 leading-relaxed">
                        {entry.description}
                      </div>
                    </td>

                    <td className="px-4 py-3 text-center whitespace-nowrap">
                      {entry.status === 'submitted' ? (
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleApprove(entry.id)}
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-md flex items-center gap-1 shadow-2xs"
                          >
                            <Check className="h-3 w-3" />
                            Approve
                          </button>
                          <button
                            type="button"
                            onClick={() => handleReject(entry.id)}
                            className="px-2.5 py-1 text-[11px] font-bold text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md flex items-center gap-1"
                          >
                            <X className="h-3 w-3" />
                            Reject
                          </button>
                        </div>
                      ) : (
                        <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          entry.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                        }`}>
                          {entry.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* SECTION 3: MANAGER TIME BOOKING (with Description Box) */}
      {activeSubTab === 'manager-time-booking' && (
        <div className="max-w-2xl mx-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-700" />
                Book Manager Hours
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Record partner review, workpaper QA, and client meeting hours.
              </p>
            </div>
          </div>

          <form onSubmit={handleManagerBookTime} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Select Work Code</label>
              <select
                value={bookWorkCodeId}
                onChange={(e) => setBookWorkCodeId(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-slate-800 font-mono"
              >
                {workCodes.filter(w => w.status !== 'billed').map(w => (
                  <option key={w.id} value={w.id}>{w.code} - {w.clientName}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={bookDate}
                  onChange={(e) => {
                    setBookDate(e.target.value);
                    const d = new Date(e.target.value).getDay();
                    if (d === 0 || d === 6) setBookIsHoliday(true);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Logged Hours</label>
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

            <div className="grid grid-cols-2 gap-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={bookIsBillable}
                  onChange={(e) => setBookIsBillable(e.target.checked)}
                  className="rounded-xs text-blue-600"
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
                placeholder="e.g. Conducted review of revenue recognition working papers under IND AS 115, evaluated internal control deficiency memo with Partner..."
                className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-slate-800 text-xs focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2 font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg shadow-xs"
              >
                Submit Time Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
