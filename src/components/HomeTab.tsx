import React, { useState, useMemo } from 'react';
import { 
  AlertTriangle, 
  Clock, 
  IndianRupee, 
  CheckCircle2, 
  Calendar, 
  Users, 
  ChevronDown, 
  Bell, 
  Send, 
  Plus, 
  Briefcase, 
  Kanban,
  Check,
  ExternalLink,
  Building2
} from 'lucide-react';
import { UserProfile, Client, WorkCode, TimesheetEntry, TaskItem, ExpenseItem } from '../types';

interface HomeTabProps {
  currentUser: UserProfile;
  clients: Client[];
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
  tasks: TaskItem[];
  expenses: ExpenseItem[];
  users?: UserProfile[];
  onNavigateTab: (tab: string) => void;
  onOpenCreateWorkCode?: () => void;
}

type PeriodFilter = 'today' | 'this-week' | 'this-month' | 'this-quarter' | 'all-time';

export const HomeTab: React.FC<HomeTabProps> = ({
  currentUser,
  clients,
  workCodes,
  timesheets,
  tasks,
  expenses,
  users = [],
  onNavigateTab,
  onOpenCreateWorkCode,
}) => {
  // Admin role check: Only Partners/Admins have the option to see missing time entries
  const isAdmin = currentUser.role === 'admin';
  const [showMissingEntries, setShowMissingEntries] = useState(true);

  // Period filter state
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodFilter>('today');
  const [remindedUserIds, setRemindedUserIds] = useState<Record<string, boolean>>({});
  const [allReminded, setAllReminded] = useState(false);
  const [feedbackToast, setFeedbackToast] = useState<string | null>(null);

  // Helper: Period info
  const periodInfo = useMemo(() => {
    switch (selectedPeriod) {
      case 'today':
        return { label: 'Today', workingDays: 1, dailyCapacityHours: 8 };
      case 'this-week':
        return { label: 'This Week', workingDays: 5, dailyCapacityHours: 8 };
      case 'this-month':
        return { label: 'This Month', workingDays: 22, dailyCapacityHours: 8 };
      case 'this-quarter':
        return { label: 'This Quarter', workingDays: 65, dailyCapacityHours: 8 };
      case 'all-time':
        return { label: 'All Time', workingDays: 30, dailyCapacityHours: 8 };
    }
  }, [selectedPeriod]);

  // Filter timesheets based on period
  const filteredTimesheets = useMemo(() => {
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];

    return timesheets.filter((t) => {
      if (selectedPeriod === 'all-time') return true;
      if (!t.date) return false;

      if (selectedPeriod === 'today') {
        // Match today's date, or if viewing demo data, match the most recent timesheet date if today has none
        return t.date === todayStr;
      }

      const tDate = new Date(t.date);
      if (selectedPeriod === 'this-week') {
        // Last 7 days
        const diffDays = (now.getTime() - tDate.getTime()) / (1000 * 3600 * 24);
        return diffDays >= 0 && diffDays <= 7;
      }

      if (selectedPeriod === 'this-month') {
        // Same month & year
        return tDate.getMonth() === now.getMonth() && tDate.getFullYear() === now.getFullYear();
      }

      if (selectedPeriod === 'this-quarter') {
        const currentQuarter = Math.floor(now.getMonth() / 3);
        const tQuarter = Math.floor(tDate.getMonth() / 3);
        return tQuarter === currentQuarter && tDate.getFullYear() === now.getFullYear();
      }

      return true;
    });
  }, [timesheets, selectedPeriod]);

  // Fallback check: if today has 0 entries in mock mode, check if there are recent entries
  // to avoid showing a completely dead state unless intended
  const effectiveLoggedHoursByUser = useMemo(() => {
    const map = new Map<string, number>();
    users.forEach((u) => map.set(u.id, 0));

    filteredTimesheets.forEach((t) => {
      const current = map.get(t.userId) || 0;
      map.set(t.userId, current + (t.hours || 0));
    });

    return map;
  }, [users, filteredTimesheets]);

  // 1. KPI Metric 1: ACTIVE PROJECTS (In-progress)
  const activeProjects = useMemo(() => {
    return workCodes.filter((w) => w.status === 'ongoing');
  }, [workCodes]);

  // 2. KPI Metric 2: OVERDUE PROJECTS (past due date)
  const overdueProjects = useMemo(() => {
    const now = new Date();
    return workCodes.filter((w) => {
      if (w.status !== 'ongoing' || !w.targetCompletionDate) return false;
      const target = new Date(w.targetCompletionDate);
      return target < now;
    });
  }, [workCodes]);

  // 3. KPI Metric 3: AWAITING BILLING (completed / closed, not yet billed)
  const awaitingBillingProjects = useMemo(() => {
    return workCodes.filter((w) => {
      if (w.status === 'billed') return false;
      // Either marked closed, or booked hours reached/exceeded budget
      return w.status === 'closed' || (w.budgetedHours > 0 && w.totalHoursBooked >= w.budgetedHours);
    });
  }, [workCodes]);

  // 4. KPI Metric 4: BILLED (billed and closed)
  const billedProjects = useMemo(() => {
    return workCodes.filter((w) => w.status === 'billed');
  }, [workCodes]);

  // Missing time entries calculation
  const unloggedUsers = useMemo(() => {
    // Exclude partners if desired or include all staff
    return users.filter((u) => {
      const logged = effectiveLoggedHoursByUser.get(u.id) || 0;
      return logged === 0;
    });
  }, [users, effectiveLoggedHoursByUser]);

  // Team capacity summary
  const totalCapacityHours = periodInfo.workingDays * periodInfo.dailyCapacityHours * users.length;
  const totalLoggedHours = useMemo(() => {
    let sum = 0;
    effectiveLoggedHoursByUser.forEach((h) => {
      sum += h;
    });
    return sum;
  }, [effectiveLoggedHoursByUser]);

  // Handlers
  const handleRemindUser = (userId: string, userName: string) => {
    setRemindedUserIds((prev) => ({ ...prev, [userId]: true }));
    showToast(`Reminder sent to ${userName} to submit timesheet for ${periodInfo.label}.`);
  };

  const handleRemindAll = () => {
    setAllReminded(true);
    const updated: Record<string, boolean> = {};
    unloggedUsers.forEach((u) => {
      updated[u.id] = true;
    });
    setRemindedUserIds(updated);
    showToast(`Timesheet submission reminders sent to all ${unloggedUsers.length} assignees.`);
  };

  const showToast = (msg: string) => {
    setFeedbackToast(msg);
    setTimeout(() => {
      setFeedbackToast(null);
    }, 4000);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return '—';
    try {
      const d = new Date(dateStr);
      return new Intl.DateTimeFormat('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }).format(d);
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto text-slate-800 antialiased font-sans">
      {/* TOAST FEEDBACK */}
      {feedbackToast && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-3 rounded-xl bg-slate-900 text-white text-xs font-semibold shadow-xl animate-in fade-in slide-in-from-bottom-2 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{feedbackToast}</span>
        </div>
      )}

      {/* TOP HEADER CONTROLS (matches top right in Capture9.JPG) */}
      <div className="flex items-center justify-end gap-3 pb-1">
        {/* Right Period Selector & Working Day indicator */}
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200/80">
            <span className="w-2 h-2 rounded-full bg-amber-500 animate-pulse" />
            <span>
              {periodInfo.workingDays} working day{periodInfo.workingDays > 1 ? 's' : ''}
            </span>
          </div>

          <div className="relative inline-block">
            <select
              value={selectedPeriod}
              onChange={(e) => setSelectedPeriod(e.target.value as PeriodFilter)}
              className="appearance-none bg-white border border-slate-300 hover:border-slate-400 text-slate-800 text-xs font-bold rounded-lg pl-3.5 pr-8 py-1.5 shadow-2xs cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-slate-400"
            >
              <option value="today">Today</option>
              <option value="this-week">This Week</option>
              <option value="this-month">This Month</option>
              <option value="this-quarter">This Quarter</option>
              <option value="all-time">All Time</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 1. ALERT BANNER: Only Partners/Admins have the option to see missing time entries */}
      {isAdmin && (
        <div
          id="jpnr-alert-banner"
          className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border transition-all ${
            unloggedUsers.length > 0
              ? 'bg-amber-50/90 border-amber-300 text-amber-950 shadow-2xs'
              : 'bg-emerald-50/90 border-emerald-200 text-emerald-950 shadow-2xs'
          }`}
        >
          <div className="flex items-center gap-3">
            {unloggedUsers.length > 0 ? (
              <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-4 h-4" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-4 h-4" />
              </div>
            )}
            <div>
              <span className="text-xs sm:text-sm font-semibold tracking-tight">
                {unloggedUsers.length > 0 ? (
                  <>
                    <strong className="font-bold">{unloggedUsers.length} of {users.length} assignees</strong> have unlogged time for {periodInfo.label}.
                  </>
                ) : (
                  <>
                    All <strong className="font-bold">{users.length} assignees</strong> have logged their time for {periodInfo.label}.
                  </>
                )}
              </span>
              <p className="text-[11px] text-slate-600 mt-0.5">
                Ensure accurate billing records by reviewing missing daily log submissions.
              </p>
            </div>
          </div>

          {unloggedUsers.length > 0 && (
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
              <button
                onClick={handleRemindAll}
                disabled={allReminded}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all shadow-2xs ${
                  allReminded
                    ? 'bg-amber-200/60 text-amber-900 cursor-default'
                    : 'bg-white hover:bg-amber-100 text-amber-950 border border-amber-300 hover:border-amber-400'
                }`}
              >
                {allReminded ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-emerald-600" />
                    <span>All Reminded</span>
                  </>
                ) : (
                  <>
                    <Bell className="w-3.5 h-3.5 text-amber-700" />
                    <span>Remind All ({unloggedUsers.length})</span>
                  </>
                )}
              </button>
              <button
                onClick={() => onNavigateTab('time')}
                className="text-xs font-semibold text-amber-900 hover:underline px-2 py-1"
              >
                Open Tracker →
              </button>
            </div>
          )}
        </div>
      )}

      {/* 2. 4 MAIN KPI / STATUS CARDS (Row of 4 in Capture9.JPG) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* CARD 1: ACTIVE PROJECTS */}
        <div
          onClick={() => onNavigateTab('work-codes')}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-slate-300 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold tracking-wider uppercase">
              <Kanban className="w-4 h-4 text-slate-400" />
              <span>ACTIVE PROJECTS</span>
            </div>
            <div className="text-3xl font-black text-slate-900 mt-3 tracking-tight">
              {activeProjects.length}
            </div>
          </div>
          <div className="mt-4">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700 border border-slate-200/70">
              In-progress
            </span>
          </div>
        </div>

        {/* CARD 2: OVERDUE PROJECTS */}
        <div
          onClick={() => onNavigateTab('work-codes')}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-slate-300 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold tracking-wider uppercase">
              <AlertTriangle className="w-4 h-4 text-rose-500" />
              <span>OVERDUE PROJECTS</span>
            </div>
            <div className="text-3xl font-black text-slate-900 mt-3 tracking-tight">
              {overdueProjects.length}
            </div>
          </div>
          <div className="mt-4">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200/70">
              past due date
            </span>
          </div>
        </div>

        {/* CARD 3: AWAITING BILLING */}
        <div
          onClick={() => onNavigateTab('invoicing')}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-slate-300 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold tracking-wider uppercase">
              <IndianRupee className="w-4 h-4 text-amber-600" />
              <span>AWAITING BILLING</span>
            </div>
            <div className="text-3xl font-black text-slate-900 mt-3 tracking-tight">
              {awaitingBillingProjects.length}
            </div>
          </div>
          <div className="mt-4">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200/70">
              completed
            </span>
          </div>
        </div>

        {/* CARD 4: BILLED */}
        <div
          onClick={() => onNavigateTab('invoicing')}
          className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs hover:border-slate-300 hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between"
        >
          <div>
            <div className="flex items-center gap-2 text-slate-500 text-[11px] font-bold tracking-wider uppercase">
              <IndianRupee className="w-4 h-4 text-emerald-600" />
              <span>BILLED</span>
            </div>
            <div className="text-3xl font-black text-slate-900 mt-3 tracking-tight">
              {billedProjects.length}
            </div>
          </div>
          <div className="mt-4">
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200/70">
              billed and closed
            </span>
          </div>
        </div>
      </div>

      {/* 3. MIDDLE SECTION: Projects (Left) & Missing Time Entries (Right - Admin only) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Projects Column: Takes full width (12 cols) for User and Manager, or 8 cols for Admin when Missing Entries is shown */}
        <div className={`${isAdmin && showMissingEntries ? 'lg:col-span-8' : 'lg:col-span-12'} bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between transition-all`}>
          <div>
            {/* Header */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-100">
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Projects
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {activeProjects.length} active as {currentUser.role === 'admin' ? 'Partner' : currentUser.role === 'manager' ? 'Manager' : 'Articles/Employee'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {isAdmin && (
                  <button
                    onClick={() => setShowMissingEntries(!showMissingEntries)}
                    className="text-xs font-semibold px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-600 transition-colors"
                  >
                    {showMissingEntries ? 'Hide Missing Entries' : 'Show Missing Entries'}
                  </button>
                )}
                <button
                  onClick={() => onNavigateTab('work-codes')}
                  className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
                >
                  <span>View all</span>
                  <ExternalLink className="w-3 h-3" />
                </button>
              </div>
            </div>

            {/* Table */}
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-2 font-semibold">Project</th>
                    {(!isAdmin || !showMissingEntries) && (
                      <th className="py-3 px-2 font-semibold">Client</th>
                    )}
                    <th className="py-3 px-2 font-semibold">Started</th>
                    <th className="py-3 px-2 font-semibold text-right">Due</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {activeProjects.length === 0 ? (
                    <tr>
                      <td colSpan={(!isAdmin || !showMissingEntries) ? 4 : 3} className="py-8 text-center text-slate-400 font-medium">
                        No data!
                      </td>
                    </tr>
                  ) : (
                    activeProjects.slice(0, (!isAdmin || !showMissingEntries) ? 8 : 5).map((project) => (
                      <tr 
                        key={project.id} 
                        onClick={() => onNavigateTab('work-codes')}
                        className="hover:bg-slate-50/80 cursor-pointer transition-colors"
                      >
                        <td className="py-3.5 px-2">
                          <div className="font-bold text-slate-900 truncate max-w-md">
                            {project.title}
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5">
                            <span className="font-mono text-[10px] text-slate-600 bg-slate-100 px-1.5 py-0.5 rounded">
                              {project.code}
                            </span>
                            {(isAdmin && showMissingEntries) && (
                              <>
                                <span>•</span>
                                <span className="truncate">{project.clientName}</span>
                              </>
                            )}
                          </div>
                        </td>
                        {(!isAdmin || !showMissingEntries) && (
                          <td className="py-3.5 px-2 text-slate-700 whitespace-nowrap">
                            {project.clientName}
                          </td>
                        )}
                        <td className="py-3.5 px-2 text-slate-600 whitespace-nowrap">
                          {formatDate(project.createdAt)}
                        </td>
                        <td className="py-3.5 px-2 text-right whitespace-nowrap">
                          <span className={`font-semibold ${
                            project.targetCompletionDate && new Date(project.targetCompletionDate) < new Date()
                              ? 'text-rose-600'
                              : 'text-slate-700'
                          }`}>
                            {formatDate(project.targetCompletionDate)}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 mt-2 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
            <span>
              Showing {Math.min(activeProjects.length, (!isAdmin || !showMissingEntries) ? 8 : 5)} of {activeProjects.length}
            </span>
            <button
              onClick={() => onNavigateTab('work-codes')}
              className="text-xs font-semibold text-slate-700 hover:text-slate-900"
            >
              Manage all engagements →
            </button>
          </div>
        </div>

        {/* RIGHT COLUMN: Missing Time entries - STRICTLY ADMIN ONLY */}
        {isAdmin && showMissingEntries && (
          <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Missing Time entries
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {unloggedUsers.length} haven't logged. Remind them.
                  </p>
                </div>
              </div>

              {/* Content / User List */}
              <div className="mt-2">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400 py-2 border-b border-slate-100">
                  User
                </div>

                {unloggedUsers.length === 0 ? (
                  <div className="py-8 text-center">
                    <CheckCircle2 className="w-7 h-7 text-emerald-500 mx-auto mb-2" />
                    <div className="text-xs font-bold text-slate-800">
                      All logged their time.
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      No missing entries found for {periodInfo.label}.
                    </div>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100">
                    {unloggedUsers.slice(0, 6).map((user) => {
                      const isReminded = remindedUserIds[user.id] || allReminded;

                      return (
                        <div
                          key={user.id}
                          className="py-3 flex items-center justify-between gap-3 hover:bg-slate-50/60 px-1 rounded-lg transition-colors"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                              {user.name.charAt(0)}
                            </div>
                            <div className="min-w-0 truncate">
                              <div className="font-bold text-xs text-slate-900 truncate">
                                {user.name}
                              </div>
                              <div className="text-[11px] text-slate-500 truncate">
                                {user.billingRole || user.designation}
                              </div>
                            </div>
                          </div>

                          <button
                            onClick={() => handleRemindUser(user.id, user.name)}
                            disabled={isReminded}
                            className={`shrink-0 text-[11px] font-bold px-2.5 py-1 rounded-md transition-all flex items-center gap-1 ${
                              isReminded
                                ? 'bg-slate-100 text-slate-400 cursor-default'
                                : 'bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-300/80 shadow-2xs'
                            }`}
                          >
                            {isReminded ? (
                              <>
                                <Check className="w-3 h-3 text-emerald-600" />
                                <span>Reminded</span>
                              </>
                            ) : (
                              <>
                                <Send className="w-3 h-3" />
                                <span>Remind</span>
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>

            {unloggedUsers.length > 6 && (
              <div className="pt-3 border-t border-slate-100 text-center text-[11px] text-slate-500">
                +{unloggedUsers.length - 6} more team members without logs
              </div>
            )}
          </div>
        )}
      </div>

      {/* 4. BOTTOM FULL-WIDTH CARD: Team Capacity (Matches Capture9.JPG) */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Team Capacity
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {periodInfo.workingDays} working day{periodInfo.workingDays > 1 ? 's' : ''} · {totalLoggedHours.toFixed(1)} Hours logged / {totalCapacityHours} hr capacity
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            {currentUser.role === 'admin' && onOpenCreateWorkCode && (
              <button
                onClick={onOpenCreateWorkCode}
                className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shadow-xs transition-all"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Assign work</span>
              </button>
            )}
            <button
              onClick={() => onNavigateTab('team')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-800 px-2 py-1"
            >
              View team rates →
            </button>
          </div>
        </div>

        {/* Capacity Table */}
        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                <th className="py-3 px-3 font-semibold">Name</th>
                <th className="py-3 px-3 font-semibold">Role</th>
                <th className="py-3 px-3 font-semibold text-center">Projects assigned</th>
                <th className="py-3 px-3 font-semibold text-right">Time logged (hrs)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {users.map((user) => {
                const loggedHours = effectiveLoggedHoursByUser.get(user.id) || 0;
                const userCapacity = periodInfo.workingDays * periodInfo.dailyCapacityHours;
                const percent = Math.min(100, Math.round((loggedHours / userCapacity) * 100));

                const assignedCount = workCodes.filter((w) =>
                  w.assignedUserIds && w.assignedUserIds.includes(user.id)
                ).length;

                return (
                  <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* Name */}
                    <td className="py-3.5 px-3">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 text-slate-700 font-bold text-xs flex items-center justify-center shrink-0">
                          {user.name.charAt(0)}
                        </div>
                        <div className="min-w-0">
                          <div className="font-bold text-slate-900 truncate">
                            {user.name}
                          </div>
                          <div className="text-[11px] text-slate-400 truncate">
                            {user.email}
                          </div>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-3 text-slate-600 whitespace-nowrap">
                      <span className="font-medium">
                        {user.billingRole || user.designation}
                      </span>
                    </td>

                    {/* Projects assigned */}
                    <td className="py-3.5 px-3 text-center whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-700 border border-slate-200">
                        {assignedCount} {assignedCount === 1 ? 'project' : 'projects'}
                      </span>
                    </td>

                    {/* Time logged (hrs) with Progress Bar */}
                    <td className="py-3.5 px-3 text-right whitespace-nowrap">
                      <div className="inline-flex flex-col items-end gap-1 min-w-[140px]">
                        <div className="font-bold text-slate-800 text-xs">
                          {loggedHours.toFixed(1)} / {userCapacity} hrs{' '}
                          <span className="text-[10px] text-slate-500 font-normal">
                            ({percent}%)
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${
                              percent >= 80
                                ? 'bg-emerald-500'
                                : percent >= 40
                                ? 'bg-indigo-500'
                                : percent > 0
                                ? 'bg-amber-500'
                                : 'bg-slate-200'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
