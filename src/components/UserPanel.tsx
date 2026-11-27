import React, { useState } from 'react';
import { 
  Briefcase, 
  Clock, 
  HelpCircle, 
  CheckCircle2, 
  AlertCircle, 
  FileText, 
  Calendar,
  Send,
  Plus
} from 'lucide-react';
import { UserProfile, WorkCode, TimesheetEntry } from '../types';
import { storageService } from '../services/storageService';

interface UserPanelProps {
  currentUser: UserProfile;
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
  activeSubTab: string;
}

export const UserPanel: React.FC<UserPanelProps> = ({
  currentUser,
  workCodes,
  timesheets,
  activeSubTab,
}) => {
  // Only work codes assigned to this user or ongoing in their department
  const userWorkCodes = workCodes.filter(w => 
    w.assignedUserIds.includes(currentUser.id) || 
    w.department === currentUser.department
  );

  // Only timesheets logged by this user
  const userTimesheets = timesheets.filter(t => t.userId === currentUser.id);

  // Time Booking Form state
  const [selectedWorkCodeId, setSelectedWorkCodeId] = useState(userWorkCodes[0]?.id || workCodes[0]?.id || '');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [hours, setHours] = useState<number>(8);
  const [isBillable, setIsBillable] = useState(true);
  const [isHolidayWork, setIsHolidayWork] = useState(false);
  const [description, setDescription] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Handle time submission
  const handleSubmitTime = (e: React.FormEvent) => {
    e.preventDefault();
    const wc = workCodes.find(w => w.id === selectedWorkCodeId);
    if (!wc) return;

    if (!description.trim()) {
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
      date: date,
      hours: Number(hours),
      isBillable: isBillable,
      isHolidayWork: isHolidayWork,
      description: description.trim(),
      status: 'submitted',
      approvedByManagerId: currentUser.managerId
    });

    setDescription('');
    setFeedback(`Timesheet of ${hours} hours submitted on ${wc.code} for manager approval!`);
    setTimeout(() => setFeedback(null), 3500);
  };

  // Calculate user totals
  const totalUserHours = userTimesheets.reduce((acc, t) => acc + t.hours, 0);
  const billableUserHours = userTimesheets.filter(t => t.isBillable).reduce((acc, t) => acc + t.hours, 0);
  const holidayUserHours = userTimesheets.filter(t => t.isHolidayWork).reduce((acc, t) => acc + t.hours, 0);

  return (
    <div className="space-y-6">
      {/* Toast Feedback */}
      {feedback && (
        <div className="rounded-lg bg-emerald-50 border border-emerald-200 p-3 text-xs font-semibold text-emerald-900 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          {feedback}
        </div>
      )}

      {/* SUB-TAB 1: WORK CODES & TIME BOOKED PER WORK CODE */}
      {(activeSubTab === 'user-work-codes' || activeSubTab === 'user') && (
        <div className="space-y-5">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                  <Briefcase className="h-5 w-5 text-emerald-700" />
                  My Assigned Work Codes (Audit & Tax Portal)
                </h2>
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Review your active work codes and track your logged hours per work code.
              </p>
            </div>

            <div className="text-right text-xs">
              <span className="text-slate-500">My Logged Hours: </span>
              <strong className="text-emerald-800 font-mono text-sm">{totalUserHours.toFixed(1)} hrs</strong>
            </div>
          </div>

          {/* Cards for Work Codes showing Time Booked per Work Code */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {userWorkCodes.map(code => {
              const myHoursOnThisCode = userTimesheets
                .filter(t => t.workCodeId === code.id)
                .reduce((acc, t) => acc + t.hours, 0);

              return (
                <div 
                  key={code.id}
                  className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs hover:border-emerald-300 transition-colors space-y-3"
                >
                  <div className="flex items-start justify-between">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono font-bold text-slate-900 text-xs bg-slate-100 px-2 py-0.5 rounded-sm">
                          {code.code}
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-emerald-100 text-emerald-800">
                          {code.status}
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-1.5">{code.title}</h3>
                      <p className="text-xs text-slate-600">Client: <strong className="text-slate-800">{code.clientName}</strong></p>
                    </div>

                    {/* TIME BOOKED PER WORK CODE (USER'S PERSONAL TIME) */}
                    <div className="rounded-lg bg-emerald-50 border border-emerald-100 p-2.5 text-right shrink-0">
                      <div className="text-[10px] uppercase font-bold text-emerald-800 tracking-wider">
                        My Booked Time
                      </div>
                      <div className="font-mono font-bold text-emerald-950 text-lg mt-0.5">
                        {myHoursOnThisCode.toFixed(1)} <span className="text-xs font-normal text-emerald-700">hrs</span>
                      </div>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                    <span>Target: {code.targetCompletionDate}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedWorkCodeId(code.id);
                        const bookingTab = document.getElementById('user-booking-tab-btn');
                        if (bookingTab) bookingTab.click();
                      }}
                      className="text-emerald-700 font-semibold hover:underline flex items-center gap-1"
                    >
                      <Plus className="h-3 w-3" />
                      Book Time on this Code
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: BOOK TIME WITH MANDATORY DESCRIPTION BOX */}
      {activeSubTab === 'user-time-booking' && (
        <div className="max-w-2xl mx-auto rounded-xl border border-slate-200 bg-white p-6 shadow-2xs">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="h-4 w-4 text-emerald-700" />
                Book Audit & Compliance Time
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Every booking requires a valid work code and description box.
              </p>
            </div>
          </div>

          <form onSubmit={handleSubmitTime} className="space-y-4 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">
                Assigned Work Code *
              </label>
              <select
                required
                value={selectedWorkCodeId}
                onChange={(e) => setSelectedWorkCodeId(e.target.value)}
                className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-slate-800 font-mono"
              >
                {userWorkCodes.map(w => (
                  <option key={w.id} value={w.id}>
                    {w.code} - {w.clientName} ({w.title})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Date Logged *</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => {
                    setDate(e.target.value);
                    const day = new Date(e.target.value).getDay();
                    if (day === 0 || day === 6) setIsHolidayWork(true);
                  }}
                  className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Hours Logged *</label>
                <input
                  type="number"
                  required
                  min={0.5}
                  max={24}
                  step={0.5}
                  value={hours}
                  onChange={(e) => setHours(Number(e.target.value))}
                  className="w-full rounded-md border border-slate-300 bg-white p-2 text-slate-800 font-mono font-bold"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 p-3 rounded-lg bg-slate-50 border border-slate-200">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isBillable}
                  onChange={(e) => setIsBillable(e.target.checked)}
                  className="rounded-xs text-emerald-600"
                />
                <span className="font-semibold text-slate-800">Billable to Client</span>
              </label>

              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isHolidayWork}
                  onChange={(e) => setIsHolidayWork(e.target.checked)}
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
                rows={4}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Detailed description of audit procedure performed: e.g. Performed vouching of statutory compliances for Q1, verified 26AS with books of accounts, drafted audit query memo..."
                className="w-full rounded-md border border-slate-300 bg-white p-2.5 text-slate-800 text-xs focus:ring-2 focus:ring-emerald-600 leading-relaxed"
              />
              <p className="text-[10px] text-slate-400 mt-1">
                * Note: JPNR practice guidelines strictly enforce detailed notes in the description box for every logged timesheet.
              </p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                className="px-5 py-2 font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg shadow-xs flex items-center gap-2"
              >
                <Send className="h-4 w-4" />
                Submit for Manager Approval
              </button>
            </div>
          </form>
        </div>
      )}

      {/* SUB-TAB 3: MY SUBMITTED TIMESHEETS */}
      {activeSubTab === 'user-my-timesheets' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between bg-white p-4 rounded-xl border border-slate-200">
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <Clock className="h-5 w-5 text-emerald-700" />
                My Timesheet Log & Submissions
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Audit trail of your personal hours, holiday logs, and approval status.
              </p>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <div>Billable: <strong className="text-emerald-700 font-mono">{billableUserHours.toFixed(1)}h</strong></div>
              <div>Holiday: <strong className="text-rose-700 font-mono">{holidayUserHours.toFixed(1)}h</strong></div>
              <div>Total: <strong className="text-slate-900 font-mono">{totalUserHours.toFixed(1)}h</strong></div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Work Code</th>
                  <th className="px-3 py-3 text-center">Hours</th>
                  <th className="px-3 py-3 text-center">Classification</th>
                  <th className="px-3 py-3 text-center">Holiday Work</th>
                  <th className="px-5 py-3">Description Box</th>
                  <th className="px-3 py-3 text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {userTimesheets.map(entry => (
                  <tr key={entry.id} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono font-medium text-slate-900 whitespace-nowrap">
                      {entry.date}
                    </td>

                    <td className="px-4 py-3 font-semibold text-slate-900 whitespace-nowrap">
                      {entry.workCodeString}
                    </td>

                    <td className="px-3 py-3 text-center font-bold text-slate-900 font-mono text-sm">
                      {entry.hours}
                    </td>

                    <td className="px-3 py-3 text-center">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        entry.isBillable ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
                      }`}>
                        {entry.isBillable ? 'Billable' : 'Non-Billable'}
                      </span>
                    </td>

                    <td className="px-3 py-3 text-center">
                      {entry.isHolidayWork ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800">
                          Holiday Work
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

                    <td className="px-3 py-3 text-center whitespace-nowrap">
                      <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        entry.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                      }`}>
                        {entry.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
