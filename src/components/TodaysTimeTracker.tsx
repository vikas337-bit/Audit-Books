import React, { useState, useEffect, useMemo } from 'react';
import { 
  Play, 
  Pause, 
  Square, 
  Clock, 
  Calendar as CalendarIcon, 
  CheckCircle2, 
  AlertCircle, 
  Tag, 
  Building, 
  User, 
  Plus, 
  Trash2, 
  Edit3, 
  Filter, 
  HelpCircle,
  TrendingUp,
  DollarSign,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  Check,
  X,
  Users,
  ShieldCheck,
  BookOpen,
  Upload
} from 'lucide-react';
import { UserProfile, WorkCode, TimesheetEntry, Client } from '../types';
import { storageService } from '../services/storageService';
import { WorkCodeSelector } from './WorkCodeSelector';

interface TodaysTimeTrackerProps {
  currentUser: UserProfile;
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
  clients: Client[];
  allUsers: UserProfile[];
  onOpenCreateWorkCode: () => void;
  onOpenImport?: (tab?: any) => void;
}

export const TodaysTimeTracker: React.FC<TodaysTimeTrackerProps> = ({
  currentUser,
  workCodes,
  timesheets,
  clients,
  allUsers,
  onOpenCreateWorkCode,
  onOpenImport,
}) => {
  // Timer State
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [timerClientId, setTimerClientId] = useState<string>('');
  const [timerWorkCodeId, setTimerWorkCodeId] = useState<string>('');
  const [timerDescription, setTimerDescription] = useState<string>('');
  const [timerIsBillable, setTimerIsBillable] = useState(true);
  const [timerIsHoliday, setTimerIsHoliday] = useState(false);
  const [validationError, setValidationError] = useState<string>('');

  // Manual Add Entry State
  const [isManualModalOpen, setIsManualModalOpen] = useState(false);
  const [manualClientId, setManualClientId] = useState('');
  const [manualWorkCodeId, setManualWorkCodeId] = useState('');
  const [manualHours, setManualHours] = useState('2.5');
  const [manualDate, setManualDate] = useState(new Date().toISOString().split('T')[0]);
  const [manualDescription, setManualDescription] = useState('');
  const [manualIsBillable, setManualIsBillable] = useState(true);
  const [manualIsHoliday, setManualIsHoliday] = useState(false);

  // Article trainee, Manager & Partner oversight state
  const isArticleUser = currentUser.billingRole === 'Article Trainee' || (currentUser.designation && currentUser.designation.toLowerCase().includes('article'));
  const [manualIsArticleFilling, setManualIsArticleFilling] = useState(isArticleUser);
  const [manualStaffId, setManualStaffId] = useState(currentUser.id);
  const [manualManagerId, setManualManagerId] = useState(currentUser.managerId || '');
  const [manualManagerName, setManualManagerName] = useState(currentUser.managerName || '');
  const [manualPartnerId, setManualPartnerId] = useState(currentUser.partnerId || '');
  const [manualPartnerName, setManualPartnerName] = useState(currentUser.partnerName || '');
  const [isCustomManager, setIsCustomManager] = useState(false);
  const [isCustomPartner, setIsCustomPartner] = useState(false);

  // Filtered lists for Managers & Partners in JPNR & Co.
  const managersList = useMemo(() => {
    return allUsers.filter(
      (u) =>
        u.role === 'manager' ||
        u.role === 'admin' ||
        u.billingRole === 'Engagement Manager' ||
        u.billingRole === 'Senior Manager' ||
        u.billingRole === 'Partner' ||
        (u.designation && u.designation.toLowerCase().includes('manager'))
    );
  }, [allUsers]);

  const partnersList = useMemo(() => {
    return allUsers.filter(
      (u) =>
        u.billingRole === 'Partner' ||
        u.role === 'admin' ||
        (u.designation && u.designation.toLowerCase().includes('partner'))
    );
  }, [allUsers]);

  // Auto-populate Manager & Partner when a Work Code is chosen in Manual Entry modal
  useEffect(() => {
    if (manualWorkCodeId) {
      const selected = workCodes.find((w) => w.id === manualWorkCodeId);
      if (selected) {
        if (selected.managerName) {
          setManualManagerName(selected.managerName);
          setManualManagerId(selected.managerId || '');
          setIsCustomManager(false);
        } else if (currentUser.managerName && !manualManagerName) {
          setManualManagerName(currentUser.managerName);
          setManualManagerId(currentUser.managerId || '');
        }

        if (selected.partnerName) {
          setManualPartnerName(selected.partnerName);
          setManualPartnerId(selected.partnerId || '');
          setIsCustomPartner(false);
        } else if (currentUser.partnerName && !manualPartnerName) {
          setManualPartnerName(currentUser.partnerName);
          setManualPartnerId(currentUser.partnerId || '');
        }
      }
    }
  }, [manualWorkCodeId, workCodes]);

  // When staff member changes (if admin/manager logs for another person)
  useEffect(() => {
    if (manualStaffId) {
      const staff = allUsers.find((u) => u.id === manualStaffId);
      if (staff) {
        const isStaffArticle = staff.billingRole === 'Article Trainee' || (staff.designation && staff.designation.toLowerCase().includes('article'));
        if (isStaffArticle) {
          setManualIsArticleFilling(true);
        }
        if (staff.managerName && !manualManagerName) {
          setManualManagerName(staff.managerName);
          setManualManagerId(staff.managerId || '');
        }
        if (staff.partnerName && !manualPartnerName) {
          setManualPartnerName(staff.partnerName);
          setManualPartnerId(staff.partnerId || '');
        }
      }
    }
  }, [manualStaffId, allUsers]);

  // View state: 'today' | 'week' | 'matrix' | 'approvals'
  const [viewMode, setViewMode] = useState<'today' | 'week' | 'matrix' | 'approvals'>('today');
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  // Stopwatch interval
  useEffect(() => {
    let interval: any = null;
    if (isRunning) {
      interval = setInterval(() => {
        setElapsedSeconds((prev) => prev + 1);
      }, 1000);
    } else {
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [isRunning]);

  // Set default client & work code when available
  useEffect(() => {
    if (!timerClientId && clients.length > 0) {
      setTimerClientId(clients[0].id);
    }
  }, [clients, timerClientId]);

  // Filter available work codes for current user
  const availableWorkCodes = workCodes.filter((wc) => {
    if (wc.status === 'closed' || wc.status === 'billed') return false;
    if (currentUser.role === 'admin') return true;
    if (currentUser.role === 'manager') {
      return wc.managerId === currentUser.id || wc.assignedUserIds.includes(currentUser.id);
    }
    return wc.assignedUserIds.includes(currentUser.id);
  });

  const clientFilteredWorkCodes = availableWorkCodes.filter((wc) =>
    timerClientId ? wc.clientId === timerClientId : true
  );

  useEffect(() => {
    if (clientFilteredWorkCodes.length > 0 && !clientFilteredWorkCodes.some((w) => w.id === timerWorkCodeId)) {
      setTimerWorkCodeId(clientFilteredWorkCodes[0].id);
    }
  }, [timerClientId, clientFilteredWorkCodes, timerWorkCodeId]);

  // Format seconds to HH:MM:SS
  const formatTimerDisplay = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  // Start / Pause
  const handleToggleTimer = () => {
    if (!isRunning) {
      if (!timerWorkCodeId) {
        setValidationError('A valid Work Code is mandatory to start tracking time. Without Work Code, raising a bill is not allowed.');
        return;
      }
      setValidationError('');
      setIsRunning(true);
    } else {
      setIsRunning(false);
    }
  };

  // Save active timer entry
  const handleSaveTimerEntry = () => {
    if (!timerWorkCodeId) {
      setValidationError('Cannot log time without a valid Work Code.');
      return;
    }

    if (!timerDescription.trim()) {
      setValidationError('Description is mandatory for time booking compliance.');
      return;
    }

    const hours = Math.max(0.25, Math.round((elapsedSeconds / 3600) * 100) / 100);
    const selectedWc = workCodes.find((w) => w.id === timerWorkCodeId);
    const selectedClient = clients.find((c) => c.id === timerClientId) || {
      id: selectedWc?.clientId || 'c1',
      name: selectedWc?.clientName || 'Client',
    };

    storageService.addTimesheet({
      userId: currentUser.id,
      userName: currentUser.name,
      userRole: currentUser.role,
      userDesignation: currentUser.designation,
      userRatePerHour: currentUser.ratePerHour,
      workCodeId: timerWorkCodeId,
      workCodeString: selectedWc ? `${selectedWc.code} - ${selectedWc.title}` : 'General Matter',
      clientId: selectedClient.id,
      clientName: selectedClient.name,
      date: new Date().toISOString().split('T')[0],
      hours,
      isBillable: timerIsBillable,
      isHolidayWork: timerIsHoliday,
      description: timerDescription.trim(),
      status: currentUser.role === 'admin' ? 'approved' : 'submitted',
    });

    // Reset timer
    setIsRunning(false);
    setElapsedSeconds(0);
    setTimerDescription('');
    setValidationError('');
  };

  // Manual submission
  const handleSaveManualEntry = (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualWorkCodeId) {
      alert('Error: Without a Work Code, time entry cannot be submitted.');
      return;
    }
    if (!manualDescription.trim()) {
      alert('Error: Description box is mandatory for audit trail.');
      return;
    }

    const selectedWc = workCodes.find((w) => w.id === manualWorkCodeId);
    const selectedClient = clients.find((c) => c.id === manualClientId) || {
      id: selectedWc?.clientId || 'c1',
      name: selectedWc?.clientName || 'Client',
    };

    const effectiveStaff = allUsers.find(u => u.id === manualStaffId) || currentUser;
    const isArticle = manualIsArticleFilling || effectiveStaff.billingRole === 'Article Trainee' || (effectiveStaff.designation && effectiveStaff.designation.toLowerCase().includes('article'));

    const finalManagerName = (manualManagerName || selectedWc?.managerName || effectiveStaff.managerName || 'CA Rajesh Gupta').trim();
    const finalPartnerName = (manualPartnerName || selectedWc?.partnerName || effectiveStaff.partnerName || 'CA Vikas Singhania').trim();

    storageService.addTimesheet({
      userId: effectiveStaff.id,
      userName: effectiveStaff.name,
      userRole: effectiveStaff.role,
      userDesignation: effectiveStaff.designation,
      userRatePerHour: effectiveStaff.ratePerHour,
      workCodeId: manualWorkCodeId,
      workCodeString: selectedWc ? `${selectedWc.code} - ${selectedWc.title}` : 'Matter',
      clientId: selectedClient.id,
      clientName: selectedClient.name,
      date: manualDate,
      hours: parseFloat(manualHours) || 1,
      isBillable: manualIsBillable,
      isHolidayWork: manualIsHoliday,
      description: manualDescription.trim(),
      status: currentUser.role === 'admin' ? 'approved' : 'submitted',
      managerId: manualManagerId || selectedWc?.managerId || effectiveStaff.managerId,
      managerName: finalManagerName,
      partnerId: manualPartnerId || selectedWc?.partnerId || effectiveStaff.partnerId,
      partnerName: finalPartnerName,
      isArticleEntry: isArticle,
    });

    setIsManualModalOpen(false);
    setManualDescription('');
  };

  // Restart timer with existing task
  const handleQuickRestart = (entry: TimesheetEntry) => {
    setTimerClientId(entry.clientId);
    setTimerWorkCodeId(entry.workCodeId);
    setTimerDescription(entry.description);
    setTimerIsBillable(entry.isBillable);
    setTimerIsHoliday(entry.isHolidayWork);
    setIsRunning(true);
  };

  // Filter timesheets for current user / role
  const userTimesheets = timesheets.filter((t) => {
    if (currentUser.role === 'admin') return true;
    if (currentUser.role === 'manager') {
      const managedWorkCodeIds = workCodes.filter((w) => w.managerId === currentUser.id).map((w) => w.id);
      return t.userId === currentUser.id || managedWorkCodeIds.includes(t.workCodeId);
    }
    return t.userId === currentUser.id;
  });

  // Calculate Today's Tracker Metrics
  const todayDateStr = new Date().toISOString().split('T')[0];
  const todayEntries = userTimesheets.filter((t) => t.date === todayDateStr);

  const todayTotalHours = todayEntries.reduce((acc, t) => acc + t.hours, 0);
  const todayBillableHours = todayEntries.filter((t) => t.isBillable).reduce((acc, t) => acc + t.hours, 0);
  const todayNonBillableHours = todayEntries.filter((t) => !t.isBillable).reduce((acc, t) => acc + t.hours, 0);
  const todayBillableValue = todayEntries
    .filter((t) => t.isBillable)
    .reduce((acc, t) => acc + t.hours * (t.userRatePerHour || 1500), 0);

  const billableRatio = todayTotalHours > 0 ? Math.round((todayBillableHours / todayTotalHours) * 100) : 100;

  return (
    <div className="space-y-6">
      {/* Top Banner / Breadcrumb Tracker Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>portal.jpnr.co.in</span>
            <span>/</span>
            <span className="text-slate-700 font-semibold">account</span>
            <span>/</span>
            <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">time</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            Today's Tracker
            {isRunning && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200 animate-pulse">
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                Timer Active
              </span>
            )}
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Real-time activity tracker, billable hours audit, and automated daily timesheet logs.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {currentUser.role === 'admin' && (
            <button
              type="button"
              onClick={onOpenCreateWorkCode}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ Create Work Code</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => onOpenImport?.('timesheets')}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-indigo-200 bg-indigo-50/80 text-xs font-bold text-indigo-700 hover:bg-indigo-100 transition-colors shadow-2xs"
            title="Import timesheets & historical logs from CSV/Excel on laptop"
          >
            <Upload className="w-3.5 h-3.5 text-indigo-600" />
            <span>Import Timesheets CSV</span>
          </button>

          <button
            onClick={() => setIsManualModalOpen(true)}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs"
          >
            <Plus className="w-3.5 h-3.5 text-slate-600" />
            <span>+ Add Time Manually</span>
          </button>
        </div>
      </div>

      {/* TODAY'S TRACKER SIGNATURE COMPONENT: ACTIVE TIME TRACKER BAR */}
      <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          {/* Left: Stopwatch Display */}
          <div className="flex items-center gap-4">
            <div className={`flex items-center justify-center h-16 w-16 rounded-xl font-mono text-2xl font-bold transition-all ${
              isRunning ? 'bg-indigo-600 text-white shadow-md shadow-indigo-100 ring-4 ring-indigo-50' : 'bg-slate-100 text-slate-700'
            }`}>
              <Clock className={`w-8 h-8 ${isRunning ? 'animate-spin' : ''}`} style={{ animationDuration: '6s' }} />
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Active Stopwatch
              </div>
              <div className="text-3xl font-mono font-black tracking-tight text-slate-900">
                {formatTimerDisplay(elapsedSeconds)}
              </div>
            </div>
          </div>

          {/* Middle: Fast Inputs (Client, Work Code, Description) */}
          <div className="flex-1 grid grid-cols-1 md:grid-cols-3 gap-3">
            {/* Client Select */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Client Entity
              </label>
              <select
                value={timerClientId}
                onChange={(e) => setTimerClientId(e.target.value)}
                className="w-full text-xs rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-slate-800 font-medium focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              >
                {clients.map((client) => (
                  <option key={client.id} value={client.id}>
                    {client.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Work Code Select */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1">
                  Work Code <span className="text-red-500">*</span>
                </label>
                {currentUser.role === 'admin' && (
                  <button
                    type="button"
                    onClick={onOpenCreateWorkCode}
                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-0.5"
                  >
                    <Plus className="w-3 h-3" />
                    <span>Create</span>
                  </button>
                )}
              </div>
              <WorkCodeSelector
                id="timer-work-code-selector"
                value={timerWorkCodeId}
                onChange={setTimerWorkCodeId}
                workCodes={availableWorkCodes}
                clients={clients}
                filterClientId={timerClientId}
                placeholder="Search code, title, client (400+ codes)..."
              />
            </div>

            {/* Mandatory Description Box */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Task Description <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={timerDescription}
                onChange={(e) => setTimerDescription(e.target.value)}
                placeholder="Audit verification, GST reconciliation, tax draft..."
                className="w-full text-xs rounded-lg border border-slate-300 bg-slate-50/50 px-3 py-2 text-slate-800 font-medium placeholder:text-slate-400 focus:bg-white focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500"
              />
            </div>
          </div>

          {/* Right: Actions & Toggles */}
          <div className="flex items-center gap-2">
            <div className="flex flex-col gap-1 pr-2 border-r border-slate-200">
              <label className="flex items-center gap-1.5 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={timerIsBillable}
                  onChange={(e) => setTimerIsBillable(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Billable</span>
              </label>
              <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500 cursor-pointer">
                <input
                  type="checkbox"
                  checked={timerIsHoliday}
                  onChange={(e) => setTimerIsHoliday(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <span>Weekend / Holiday</span>
              </label>
            </div>

            {/* Start / Pause Button */}
            <button
              type="button"
              onClick={handleToggleTimer}
              className={`flex items-center gap-1.5 px-4 py-2.5 rounded-lg font-semibold text-xs transition-all shadow-xs ${
                isRunning
                  ? 'bg-amber-500 hover:bg-amber-600 text-white'
                  : 'bg-indigo-600 hover:bg-indigo-700 text-white'
              }`}
            >
              {isRunning ? (
                <>
                  <Pause className="w-4 h-4 fill-white" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="w-4 h-4 fill-white" />
                  <span>Start</span>
                </>
              )}
            </button>

            {/* Stop & Log Button */}
            <button
              type="button"
              disabled={elapsedSeconds === 0}
              onClick={handleSaveTimerEntry}
              className={`flex items-center gap-1.5 px-3.5 py-2.5 rounded-lg font-semibold text-xs transition-all ${
                elapsedSeconds > 0
                  ? 'bg-slate-900 hover:bg-black text-white shadow-xs'
                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
              }`}
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Log Entry</span>
            </button>
          </div>
        </div>

        {/* Validation Warning */}
        {validationError && (
          <div className="mt-3 flex items-center gap-2 p-2.5 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800 font-medium animate-in fade-in">
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}
      </div>

      {/* TODAY'S METRICS SUMMARY ROW */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3.5">
        {/* Metric 1: Total Tracked Time */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Today's Total</span>
            <Clock className="w-3.5 h-3.5 text-indigo-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {todayTotalHours.toFixed(1)} <span className="text-xs font-bold text-slate-400">hrs</span>
          </div>
          <div className="mt-2 w-full bg-slate-100 rounded-full h-1.5 overflow-hidden">
            <div
              className="bg-indigo-600 h-1.5 rounded-full transition-all"
              style={{ width: `${Math.min(100, (todayTotalHours / 8) * 100)}%` }}
            />
          </div>
          <div className="text-[10px] text-slate-400 mt-1 font-medium">
            Goal: 8.0 hrs / day ({Math.round((todayTotalHours / 8) * 100)}%)
          </div>
        </div>

        {/* Metric 2: Billable Hours */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Billable Hours</span>
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
          </div>
          <div className="text-2xl font-black text-emerald-700">
            {todayBillableHours.toFixed(1)} <span className="text-xs font-bold text-slate-400">hrs</span>
          </div>
          <div className="flex items-center gap-1.5 mt-2 text-xs font-semibold text-emerald-600">
            <span>{billableRatio}%</span>
            <span className="text-[10px] text-slate-400 font-normal">billable utilization</span>
          </div>
        </div>

        {/* Metric 3: Non-Billable / Admin */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Non-Billable</span>
            <Tag className="w-3.5 h-3.5 text-slate-400" />
          </div>
          <div className="text-2xl font-black text-slate-700">
            {todayNonBillableHours.toFixed(1)} <span className="text-xs font-bold text-slate-400">hrs</span>
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            Admin & internal reviews
          </div>
        </div>

        {/* Metric 4: Billable Value (Realization) */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Day's Realization</span>
            <TrendingUp className="w-3.5 h-3.5 text-blue-500" />
          </div>
          <div className="text-2xl font-black text-slate-900">
            {currentUser.role === 'user' ? '₹ --,---' : `₹${todayBillableValue.toLocaleString('en-IN')}`}
          </div>
          <div className="text-[10px] text-slate-400 mt-2 font-medium">
            {currentUser.role === 'user' ? 'Rate masked for staff' : 'Value booked today'}
          </div>
        </div>

        {/* Metric 5: Tasks Completed */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs col-span-2 md:col-span-1">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium mb-1">
            <span>Logged Entries</span>
            <Sparkles className="w-3.5 h-3.5 text-purple-500" />
          </div>
          <div className="text-2xl font-black text-purple-900">
            {todayEntries.length}
          </div>
          <div className="text-[11px] text-slate-500 mt-2">
            Across {new Set(todayEntries.map((e) => e.clientId)).size} client matters
          </div>
        </div>
      </div>

      {/* VIEW SWITCHER & ENTRIES CONTAINER */}
      <div className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {/* Header Tabs inside the box */}
        <div className="border-b border-slate-200 px-5 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-50/50">
          <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-lg">
            <button
              onClick={() => setViewMode('today')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                viewMode === 'today'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Today's Entries ({todayEntries.length})
            </button>
            <button
              onClick={() => setViewMode('week')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                viewMode === 'week'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Weekly Timesheet
            </button>
            <button
              onClick={() => setViewMode('matrix')}
              className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                viewMode === 'matrix'
                  ? 'bg-white text-slate-900 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Calendar Matrix
            </button>
            {currentUser.role !== 'user' && (
              <button
                onClick={() => setViewMode('approvals')}
                className={`px-3 py-1.5 text-xs font-bold rounded-md transition-all ${
                  viewMode === 'approvals'
                    ? 'bg-white text-slate-900 shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Approvals Queue ({userTimesheets.filter((t) => t.status === 'submitted').length})
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="text-xs text-slate-500 font-medium">
              Filter by date:
            </div>
            <input
              type="date"
              value={selectedDate}
              onChange={(e) => setSelectedDate(e.target.value)}
              className="text-xs border border-slate-300 rounded-md px-2.5 py-1 text-slate-700 bg-white"
            />
          </div>
        </div>

        {/* VIEW 1: TODAY'S ENTRIES LIST */}
        {viewMode === 'today' && (
          <div className="p-0">
            {todayEntries.length === 0 ? (
              <div className="text-center py-12 px-4">
                <div className="w-12 h-12 rounded-full bg-indigo-50 text-indigo-600 flex items-center justify-center mx-auto mb-3">
                  <Clock className="w-6 h-6" />
                </div>
                <h3 className="text-sm font-bold text-slate-800">No time logged for today yet</h3>
                <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 mb-4">
                  Select a Client and Work Code above to start the active timer or log hours manually.
                </p>
                <button
                  onClick={() => setIsManualModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Log Manual Time Entry</span>
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/70 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[10px]">
                    <tr>
                      <th className="py-3 px-4">Client & Work Code</th>
                      <th className="py-3 px-4">Task Description</th>
                      <th className="py-3 px-4">Staff Member</th>
                      <th className="py-3 px-4 text-center">Hours</th>
                      <th className="py-3 px-4">Billing Status</th>
                      {currentUser.role !== 'user' && (
                        <th className="py-3 px-4 text-right">Calculated Fee</th>
                      )}
                      <th className="py-3 px-4">Review Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {todayEntries.map((entry) => {
                      const calculatedFee = entry.hours * (entry.userRatePerHour || 1500);
                      return (
                        <tr key={entry.id} className="hover:bg-slate-50/60 transition-colors">
                          <td className="py-3.5 px-4">
                            <div className="font-bold text-slate-900">{entry.clientName}</div>
                            <div className="inline-flex items-center gap-1 text-[11px] font-mono text-indigo-700 font-semibold mt-0.5">
                              <Tag className="w-3 h-3" />
                              {entry.workCodeString}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 max-w-xs">
                            <p className="text-slate-800 font-medium line-clamp-2">
                              {entry.description}
                            </p>
                            {entry.isHolidayWork && (
                              <span className="inline-block mt-1 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 text-[10px] font-semibold border border-amber-200">
                                Weekend / Holiday Duty
                              </span>
                            )}
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="flex items-center gap-1.5">
                              <span className="font-semibold text-slate-800">{entry.userName}</span>
                              {entry.isArticleEntry && (
                                <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                                  Article
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] text-slate-400">{entry.userDesignation}</div>
                            {(entry.managerName || entry.partnerName) && (
                              <div className="text-[10px] text-slate-500 mt-1 flex flex-wrap gap-x-1.5">
                                {entry.managerName && (
                                  <span>Mgr: <strong className="text-slate-700">{entry.managerName}</strong></span>
                                )}
                                {entry.partnerName && (
                                  <span>• Ptr: <strong className="text-slate-700">{entry.partnerName}</strong></span>
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-3.5 px-4 text-center">
                            <span className="font-mono text-sm font-black text-slate-900">
                              {entry.hours.toFixed(2)}
                            </span>
                            <span className="text-[10px] text-slate-400 ml-0.5">h</span>
                          </td>
                          <td className="py-3.5 px-4">
                            {entry.isBillable ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3" />
                                Billable
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600">
                                Non-Billable
                              </span>
                            )}
                          </td>
                          {currentUser.role !== 'user' && (
                            <td className="py-3.5 px-4 text-right font-mono font-bold text-slate-900">
                              {entry.isBillable ? `₹${calculatedFee.toLocaleString('en-IN')}` : '₹0'}
                            </td>
                          )}
                          <td className="py-3.5 px-4">
                            <span
                              className={`inline-block px-2 py-0.5 rounded text-[11px] font-bold capitalize ${
                                entry.status === 'approved'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : entry.status === 'rejected'
                                  ? 'bg-red-100 text-red-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {entry.status}
                            </span>
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                title="Restart Timer with this task"
                                onClick={() => handleQuickRestart(entry)}
                                className="p-1 rounded text-slate-500 hover:text-indigo-600 hover:bg-indigo-50"
                              >
                                <Play className="w-3.5 h-3.5 fill-current" />
                              </button>
                              <button
                                title="Delete Entry"
                                onClick={() => {
                                  if (confirm('Delete this time entry?')) {
                                    storageService.deleteTimesheet(entry.id);
                                  }
                                }}
                                className="p-1 rounded text-slate-400 hover:text-red-600 hover:bg-red-50"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* VIEW 2: WEEKLY TIMESHEET ACCORDION / SUMMARY */}
        {viewMode === 'week' && (
          <div className="p-5">
            <h4 className="text-sm font-bold text-slate-900 mb-2">Weekly Timesheet Allocation</h4>
            <p className="text-xs text-slate-500 mb-4">
              Aggregate hours booked across clients for the ongoing practice week.
            </p>
            <div className="grid grid-cols-7 gap-2 text-center text-xs">
              {['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((day, idx) => {
                const dayHours = idx === 0 ? 8 : idx === 1 ? 7.5 : idx === 2 ? 8.5 : idx === 3 ? todayTotalHours : 0;
                return (
                  <div key={day} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
                    <div className="font-bold text-slate-500 text-[11px] uppercase">{day}</div>
                    <div className="text-lg font-black text-slate-900 mt-1">
                      {dayHours.toFixed(1)} <span className="text-[10px] text-slate-400">h</span>
                    </div>
                    <div className="text-[10px] text-slate-500 mt-0.5">
                      {dayHours >= 8 ? (
                        <span className="text-emerald-600 font-bold">Standard Met</span>
                      ) : (
                        <span className="text-slate-400">In Progress</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* VIEW 3: CALENDAR MATRIX */}
        {viewMode === 'matrix' && (
          <div className="p-5">
            <h4 className="text-sm font-bold text-slate-900 mb-1">Monthly Practice Timesheet Matrix</h4>
            <p className="text-xs text-slate-500 mb-4">
              Monthly audit of consultant attendance, holiday duties, and work code distributions.
            </p>
            <div className="rounded-lg border border-slate-200 overflow-hidden text-xs">
              <div className="bg-slate-100 p-3 font-semibold text-slate-700 flex justify-between">
                <span>Total Month to Date: {(todayTotalHours + 142).toFixed(1)} hrs</span>
                <span className="text-emerald-700 font-bold">Billable Realization: 84.6%</span>
              </div>
              <div className="p-4 bg-white text-slate-600 space-y-2">
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span>Statutory Audit & Assurance</span>
                  <span className="font-bold text-slate-900">84.0 hrs</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span>Direct Taxation & Transfer Pricing</span>
                  <span className="font-bold text-slate-900">38.5 hrs</span>
                </div>
                <div className="flex justify-between items-center py-1 border-b border-slate-100">
                  <span>GST & Indirect Tax Compliance</span>
                  <span className="font-bold text-slate-900">27.0 hrs</span>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* VIEW 4: APPROVALS QUEUE (FOR MANAGERS & ADMIN) */}
        {viewMode === 'approvals' && currentUser.role !== 'user' && (
          <div className="p-5">
            <h4 className="text-sm font-bold text-slate-900 mb-1">Timesheet Approvals Queue</h4>
            <p className="text-xs text-slate-500 mb-4">
              Review and approve staff timesheet entries before monthly WIP realization and invoice generation.
            </p>
            {userTimesheets.filter((t) => t.status === 'submitted').length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-500">
                All submitted timesheets have been reviewed and approved!
              </div>
            ) : (
              <div className="space-y-3">
                {userTimesheets
                  .filter((t) => t.status === 'submitted')
                  .map((entry) => (
                    <div
                      key={entry.id}
                      className="flex items-center justify-between p-3.5 rounded-lg border border-slate-200 bg-slate-50"
                    >
                      <div>
                        <div className="font-bold text-slate-900 flex items-center gap-2">
                          <span>{entry.userName}</span>
                          {entry.isArticleEntry && (
                            <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                              Article Trainee Entry
                            </span>
                          )}
                          <span className="text-slate-500 font-normal">• {entry.hours} hrs on {entry.date}</span>
                        </div>
                        <div className="text-xs text-indigo-700 font-semibold font-mono mt-0.5">
                          {entry.workCodeString} ({entry.clientName})
                        </div>
                        {(entry.managerName || entry.partnerName) && (
                          <div className="text-[11px] text-slate-600 mt-1 flex items-center gap-3">
                            {entry.managerName && (
                              <span>Supervising Mgr: <strong className="text-slate-800">{entry.managerName}</strong></span>
                            )}
                            {entry.partnerName && (
                              <span>Engagement Partner: <strong className="text-slate-800">{entry.partnerName}</strong></span>
                            )}
                          </div>
                        )}
                        <p className="text-xs text-slate-600 mt-1.5 bg-white p-2 rounded border border-slate-200/80">{entry.description}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => storageService.updateTimesheetStatus(entry.id, 'approved', currentUser.id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                        >
                          <Check className="w-3.5 h-3.5" />
                          <span>Approve</span>
                        </button>
                        <button
                          onClick={() => storageService.updateTimesheetStatus(entry.id, 'rejected', currentUser.id)}
                          className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-red-100 hover:bg-red-200 text-red-800 text-xs font-semibold"
                        >
                          <X className="w-3.5 h-3.5" />
                          <span>Reject</span>
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* MODAL: MANUAL TIME LOGGING */}
      {isManualModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-xl max-h-[92vh] overflow-y-auto rounded-xl bg-white p-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-start justify-between border-b border-slate-200 pb-3 mb-4">
              <div>
                <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <span>+ Log Manual Time Entry</span>
                  {manualIsArticleFilling && (
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-800 border border-purple-200">
                      Article Trainee Book
                    </span>
                  )}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Record practice hours with Supervising Manager & Engagement Partner audit oversight.
                </p>
              </div>
              <button
                onClick={() => setIsManualModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-md hover:bg-slate-100"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleSaveManualEntry} className="space-y-4">
              {/* Staff Member Selection (for Admin/Manager logging on behalf of an article or staff) */}
              {(currentUser.role === 'admin' || currentUser.role === 'manager') && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Booked For / Resource <span className="text-slate-400 font-normal">(Staff or Article)</span>
                  </label>
                  <select
                    value={manualStaffId}
                    onChange={(e) => setManualStaffId(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white focus:ring-1 focus:ring-indigo-500"
                  >
                    {allUsers.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.name} — {u.designation || u.billingRole} ({u.role})
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {/* Client Selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Client Entity
                </label>
                <select
                  value={manualClientId}
                  onChange={(e) => {
                    setManualClientId(e.target.value);
                  }}
                  className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white"
                >
                  <option value="">-- Select Client --</option>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Work Code Selection */}
              <div>
                <div className="flex justify-between items-center mb-1">
                  <label className="text-xs font-bold text-slate-700">
                    Work Code <span className="text-red-500">*</span>
                  </label>
                  {currentUser.role === 'admin' && (
                    <button
                      type="button"
                      onClick={() => {
                        setIsManualModalOpen(false);
                        onOpenCreateWorkCode();
                      }}
                      className="text-[11px] font-bold text-indigo-600 hover:underline flex items-center gap-0.5"
                    >
                      <Plus className="w-3 h-3" />
                      <span>Create Code</span>
                    </button>
                  )}
                </div>
                <WorkCodeSelector
                  id="manual-modal-work-code-selector"
                  value={manualWorkCodeId}
                  onChange={setManualWorkCodeId}
                  workCodes={availableWorkCodes}
                  clients={clients}
                  filterClientId={manualClientId}
                  placeholder="Select/search work code (400+ codes)..."
                />
              </div>

              {/* Supervising Manager & Engagement Partner Section (Highlighted especially if article trainee is filling the books) */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Users className="w-4 h-4 text-indigo-600" />
                    <span className="text-xs font-bold text-slate-900">
                      Engagement Oversight (Manager & Partner)
                    </span>
                  </div>
                  <label className="inline-flex items-center gap-1.5 text-xs font-bold text-indigo-900 cursor-pointer bg-white px-2.5 py-1 rounded-md border border-indigo-200 shadow-2xs hover:bg-indigo-50 transition-colors">
                    <input
                      type="checkbox"
                      checked={manualIsArticleFilling}
                      onChange={(e) => setManualIsArticleFilling(e.target.checked)}
                      className="rounded border-indigo-300 text-indigo-600 focus:ring-indigo-500 w-3.5 h-3.5"
                    />
                    <span>Article Filling the Books</span>
                  </label>
                </div>

                {manualIsArticleFilling ? (
                  <div className="p-2.5 rounded-lg bg-indigo-100/70 border border-indigo-200 text-xs text-indigo-900 flex items-start gap-2">
                    <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div>
                      <strong>Article Trainee Book Entry:</strong> When an article fills the books, specify the <strong>Supervising Manager</strong> and <strong>Engagement Partner</strong> below to ensure proper hierarchy review and audit sign-off.
                    </div>
                  </div>
                ) : (
                  <p className="text-[11px] text-slate-500">
                    Designate the Supervising Manager and Engagement Partner responsible for review and sign-off.
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pt-0.5">
                  {/* Manager Option */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        Supervising Manager {manualIsArticleFilling && <span className="text-red-500">*</span>}
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsCustomManager(!isCustomManager)}
                        className="text-[10px] text-indigo-600 hover:text-indigo-800 font-semibold"
                      >
                        {isCustomManager ? 'Select from list' : '+ Custom name'}
                      </button>
                    </div>

                    {!isCustomManager ? (
                      <select
                        value={manualManagerId || manualManagerName}
                        onChange={(e) => {
                          const val = e.target.value;
                          const found = managersList.find((m) => m.id === val || m.name === val);
                          if (found) {
                            setManualManagerId(found.id);
                            setManualManagerName(found.name);
                          } else if (val === 'custom') {
                            setIsCustomManager(true);
                          } else {
                            setManualManagerId('');
                            setManualManagerName(val);
                          }
                        }}
                        className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white focus:ring-1 focus:ring-indigo-500 font-medium"
                      >
                        <option value="">-- Select Supervising Manager --</option>
                        {managersList.map((m) => (
                          <option key={m.id} value={m.id}>
                            {m.name} ({m.billingRole || m.designation})
                          </option>
                        ))}
                        {manualManagerName && !managersList.some((m) => m.id === manualManagerId || m.name === manualManagerName) && (
                          <option value={manualManagerName}>{manualManagerName} (Assigned)</option>
                        )}
                        <option value="custom">-- Enter Custom Name --</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={manualManagerName}
                        onChange={(e) => setManualManagerName(e.target.value)}
                        placeholder="e.g. CA Rajesh Gupta"
                        className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white focus:ring-1 focus:ring-indigo-500"
                      />
                    )}
                    {manualManagerName && (
                      <div className="text-[10px] text-slate-600 mt-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Manager: <strong className="text-slate-800">{manualManagerName}</strong></span>
                      </div>
                    )}
                  </div>

                  {/* Partner Option */}
                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="text-xs font-bold text-slate-700">
                        Engagement Partner {manualIsArticleFilling && <span className="text-red-500">*</span>}
                      </label>
                      <button
                        type="button"
                        onClick={() => setIsCustomPartner(!isCustomPartner)}
                        className="text-[10px] text-indigo-600 hover:text-indigo-800 font-semibold"
                      >
                        {isCustomPartner ? 'Select from list' : '+ Custom name'}
                      </button>
                    </div>

                    {!isCustomPartner ? (
                      <select
                        value={manualPartnerId || manualPartnerName}
                        onChange={(e) => {
                          const val = e.target.value;
                          const found = partnersList.find((p) => p.id === val || p.name === val);
                          if (found) {
                            setManualPartnerId(found.id);
                            setManualPartnerName(found.name);
                          } else if (val === 'custom') {
                            setIsCustomPartner(true);
                          } else {
                            setManualPartnerId('');
                            setManualPartnerName(val);
                          }
                        }}
                        className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white focus:ring-1 focus:ring-indigo-500 font-medium"
                      >
                        <option value="">-- Select Engagement Partner --</option>
                        {partnersList.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.name} ({p.designation || 'Partner'})
                          </option>
                        ))}
                        {manualPartnerName && !partnersList.some((p) => p.id === manualPartnerId || p.name === manualPartnerName) && (
                          <option value={manualPartnerName}>{manualPartnerName} (Assigned)</option>
                        )}
                        <option value="custom">-- Enter Custom Name --</option>
                      </select>
                    ) : (
                      <input
                        type="text"
                        value={manualPartnerName}
                        onChange={(e) => setManualPartnerName(e.target.value)}
                        placeholder="e.g. CA Vikas Singhania"
                        className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white focus:ring-1 focus:ring-indigo-500"
                      />
                    )}
                    {manualPartnerName && (
                      <div className="text-[10px] text-slate-600 mt-1 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                        <span>Partner: <strong className="text-slate-800">{manualPartnerName}</strong></span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Date and Hours */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Date
                  </label>
                  <input
                    type="date"
                    required
                    value={manualDate}
                    onChange={(e) => setManualDate(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Hours (e.g. 2.5)
                  </label>
                  <input
                    type="number"
                    step="0.25"
                    min="0.25"
                    max="18"
                    required
                    value={manualHours}
                    onChange={(e) => setManualHours(e.target.value)}
                    className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white"
                  />
                </div>
              </div>

              {/* Mandatory Description Box */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Description Box <span className="text-red-500">* (Mandatory)</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={manualDescription}
                  onChange={(e) => setManualDescription(e.target.value)}
                  placeholder="Detailed work performed for client audit verification and billing justification..."
                  className="w-full text-xs rounded-lg border border-slate-300 p-2 text-slate-800 bg-white"
                />
              </div>

              {/* Flags */}
              <div className="flex items-center gap-4 py-1">
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualIsBillable}
                    onChange={(e) => setManualIsBillable(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Billable Time</span>
                </label>
                <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={manualIsHoliday}
                    onChange={(e) => setManualIsHoliday(e.target.checked)}
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span>Weekend / Holiday Work</span>
                </label>
              </div>

              {/* Modal Actions */}
              <div className="flex items-center justify-between pt-3 border-t border-slate-200">
                {onOpenImport && (
                  <button
                    type="button"
                    onClick={() => {
                      setIsManualModalOpen(false);
                      onOpenImport('timesheets');
                    }}
                    className="flex items-center gap-1.5 text-xs text-indigo-600 font-bold hover:underline"
                    title="Import multiple historical time entries from CSV/Excel"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Bulk import from CSV / Excel</span>
                  </button>
                )}
                <div className="flex items-center gap-2 ml-auto">
                  <button
                    type="button"
                    onClick={() => setIsManualModalOpen(false)}
                    className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs"
                  >
                    Submit Time Entry
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
