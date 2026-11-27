import React, { useState } from 'react';
import { 
  Users, 
  Clock, 
  IndianRupee, 
  Plus, 
  Edit3, 
  CheckCircle2, 
  Search, 
  Filter, 
  TrendingUp, 
  Briefcase, 
  ShieldCheck, 
  Building2, 
  UserCheck, 
  X,
  Award,
  ChevronRight,
  ArrowUpRight,
  Upload
} from 'lucide-react';
import { 
  UserProfile, 
  WorkCode, 
  TimesheetEntry, 
  Client, 
  BillingRole, 
  Department,
  UserRole
} from '../types';
import { storageService } from '../services/storageService';

interface TeamTabProps {
  currentUser: UserProfile;
  users: UserProfile[];
  workCodes: WorkCode[];
  timesheets: TimesheetEntry[];
  clients: Client[];
  onNavigateTab?: (tab: string) => void;
  onOpenImport?: (tab?: any) => void;
}

export const TeamTab: React.FC<TeamTabProps> = ({
  currentUser,
  users,
  workCodes,
  timesheets,
  clients,
  onNavigateTab,
  onOpenImport
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [feedback, setFeedback] = useState<string | null>(null);

  // Edit Rate & Role Modal State
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [editRate, setEditRate] = useState<number>(0);
  const [editDesignation, setEditDesignation] = useState('');
  const [editBillingRole, setEditBillingRole] = useState<BillingRole>('Associate');
  const [editDepartment, setEditDepartment] = useState<Department>('Statutory Audit & Assurance');
  const [editPartnerId, setEditPartnerId] = useState('');
  const [editManagerId, setEditManagerId] = useState('');

  // Add New Team Member Modal State
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserRole, setNewUserRole] = useState<UserRole>('user');
  const [newUserDesignation, setNewUserDesignation] = useState('Senior Audit Associate');
  const [newUserRate, setNewUserRate] = useState<number>(2000);
  const [newUserBillingRole, setNewUserBillingRole] = useState<BillingRole>('Associate');
  const [newUserDept, setNewUserDept] = useState<Department>('Statutory Audit & Assurance');
  const [newUserPartnerId, setNewUserPartnerId] = useState(users.find(u => u.role === 'admin')?.id || '');
  const [newUserManagerId, setNewUserManagerId] = useState(users.find(u => u.role === 'manager')?.id || '');
  const [newUserPhone, setNewUserPhone] = useState('+91 98');

  // Selected User Timesheets Drawer
  const [selectedUserForLogs, setSelectedUserForLogs] = useState<UserProfile | null>(null);

  // Filtered Users List
  const filteredUsers = users.filter((u) => {
    if (departmentFilter !== 'all' && u.department !== departmentFilter) return false;
    if (roleFilter !== 'all' && u.role !== roleFilter) return false;
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase();
    return (
      u.name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      u.designation.toLowerCase().includes(q) ||
      u.department.toLowerCase().includes(q) ||
      u.billingRole.toLowerCase().includes(q)
    );
  });

  // KPI calculations
  const totalTeamMembers = users.length;
  const totalPracticeHours = timesheets.reduce((acc, t) => acc + t.hours, 0);
  const totalBillableHours = timesheets.filter(t => t.isBillable).reduce((acc, t) => acc + t.hours, 0);
  const totalNonBillableHours = timesheets.filter(t => !t.isBillable).reduce((acc, t) => acc + t.hours, 0);
  const totalHolidayHours = timesheets.filter(t => t.isHolidayWork).reduce((acc, t) => acc + t.hours, 0);
  const overallUtilization = totalPracticeHours > 0 ? ((totalBillableHours / totalPracticeHours) * 100).toFixed(1) : '0';
  const averageHourlyRate = users.length > 0 
    ? Math.round(users.reduce((acc, u) => acc + u.ratePerHour, 0) / users.length) 
    : 0;

  // Handle Edit User Submit
  const handleSaveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingUser) return;

    const partnerObj = users.find(u => u.id === editPartnerId);
    const managerObj = users.find(u => u.id === editManagerId);

    const updated: UserProfile = {
      ...editingUser,
      ratePerHour: Number(editRate),
      designation: editDesignation,
      billingRole: editBillingRole,
      department: editDepartment,
      partnerId: editPartnerId,
      partnerName: partnerObj ? partnerObj.name : editingUser.partnerName,
      managerId: editManagerId,
      managerName: managerObj ? managerObj.name : editingUser.managerName,
    };

    storageService.updateUser(updated);
    setEditingUser(null);
    setFeedback(`Updated designation and billing rate for ${updated.name} (₹${updated.ratePerHour}/hr).`);
    setTimeout(() => setFeedback(null), 3500);
  };

  // Handle Create User Submit
  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newUserName.trim() || !newUserEmail.trim()) {
      alert('Name and Email are required.');
      return;
    }

    const partnerObj = users.find(u => u.id === newUserPartnerId);
    const managerObj = users.find(u => u.id === newUserManagerId);

    const newUser: UserProfile = {
      id: `usr_${Date.now()}`,
      name: newUserName.trim(),
      email: newUserEmail.trim(),
      role: newUserRole,
      designation: newUserDesignation.trim(),
      ratePerHour: Number(newUserRate),
      billingRole: newUserBillingRole,
      department: newUserDept,
      partnerId: newUserPartnerId,
      partnerName: partnerObj ? partnerObj.name : 'Senior Partner',
      managerId: newUserManagerId,
      managerName: managerObj ? managerObj.name : 'Engagement Manager',
      phone: newUserPhone.trim(),
      mfaEnabled: true,
    };

    storageService.addUser(newUser);
    setIsAddUserOpen(false);
    setNewUserName('');
    setNewUserEmail('');
    setFeedback(`New team member ${newUser.name} registered under ${newUser.department}!`);
    setTimeout(() => setFeedback(null), 3500);
  };

  return (
    <div id="jpnr-team-tab" className="space-y-6 animate-in fade-in duration-150">
      {/* 1. TOP TITLE BAR & CONTROLS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div>
          <div className="flex items-center gap-2 text-xs font-medium text-slate-500 mb-1">
            <span>portal.jpnr.co.in</span>
            <span>/</span>
            <span className="text-slate-700 font-semibold">account</span>
            <span>/</span>
            <span className="text-indigo-600 font-bold bg-indigo-50 px-2 py-0.5 rounded">team</span>
          </div>
          <h2 className="text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            Team & Staff Directory
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-purple-100 text-purple-800">
              {totalTeamMembers} Professionals
            </span>
          </h2>
          <p className="text-sm text-slate-600 mt-0.5">
            Chartered Accountants, engagement managers, billing rates (₹/hr), billable hours, and reporting hierarchies.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {currentUser.role === 'admin' && (
            <>
              <button
                type="button"
                onClick={() => onOpenImport?.('users')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-indigo-200 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold transition-all shadow-2xs"
                title="Import Team, designations, and billing rates from CSV / Excel"
              >
                <Upload className="w-3.5 h-3.5 text-indigo-600" />
                <span>Import Team CSV</span>
              </button>

              <button
                type="button"
                onClick={() => setIsAddUserOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>+ Add Team Member</span>
              </button>
            </>
          )}
        </div>
      </div>

      {/* Feedback Toast */}
      {feedback && (
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* 2. KPI SUMMARY CARDS */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Team Strength</span>
            <Users className="w-4 h-4 text-purple-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 font-mono">
            {totalTeamMembers}
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {users.filter(u => u.role === 'admin').length} Partners • {users.filter(u => u.role === 'manager').length} Managers • {users.filter(u => u.role === 'user').length} Staff
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Billable Utilization</span>
            <TrendingUp className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-emerald-700 font-mono">
            {overallUtilization}%
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            {totalBillableHours.toFixed(0)} of {totalPracticeHours.toFixed(0)} total practice hours
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Average Billing Rate</span>
            <IndianRupee className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="mt-2 text-2xl font-black text-slate-900 font-mono">
            ₹{averageHourlyRate.toLocaleString('en-IN')}<span className="text-xs text-slate-400 font-normal">/hr</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Weighted standard charge-out rate
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
          <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
            <span>Holiday & Overtime</span>
            <Clock className="w-4 h-4 text-rose-500" />
          </div>
          <div className="mt-2 text-2xl font-black text-rose-700 font-mono">
            {totalHolidayHours.toFixed(1)} <span className="text-xs font-normal text-slate-400">hrs</span>
          </div>
          <div className="mt-1 text-[11px] text-slate-500">
            Weekend & statutory audit overtime
          </div>
        </div>
      </div>

      {/* 3. TOOLBAR: SEARCH & FILTERS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search by name, email, designation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full rounded-lg border border-slate-300 bg-slate-50 pl-8 pr-3 py-1.5 text-xs text-slate-800 focus:bg-white focus:border-indigo-500"
            />
          </div>

          <select
            value={departmentFilter}
            onChange={(e) => setDepartmentFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 font-medium"
          >
            <option value="all">All Departments ({users.length})</option>
            <option value="Statutory Audit & Assurance">Statutory Audit</option>
            <option value="Direct Taxation & Transfer Pricing">Direct Tax & TP</option>
            <option value="Indirect Taxation / GST">Indirect Tax / GST</option>
            <option value="Corporate Advisory & M&A">Corporate Advisory</option>
            <option value="Risk Advisory & Internal Audit">Risk Advisory</option>
          </select>

          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-xs text-slate-700 font-medium"
          >
            <option value="all">All Practice Roles</option>
            <option value="admin">Partners / Admin ({users.filter(u => u.role === 'admin').length})</option>
            <option value="manager">Engagement Managers ({users.filter(u => u.role === 'manager').length})</option>
            <option value="user">Associates & Trainees ({users.filter(u => u.role === 'user').length})</option>
          </select>
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Showing <strong>{filteredUsers.length}</strong> of {users.length} team members
        </div>
      </div>

      {/* 4. TEAM DATA TABLE WITH ALL COLUMNS FILLED */}
      <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
        <table className="w-full text-left text-xs text-slate-700">
          <thead className="bg-slate-50/90 border-b border-slate-200 text-[11px] font-bold text-slate-700 uppercase tracking-wider">
            <tr>
              <th className="px-4 py-3">Team Member & Designation</th>
              <th className="px-4 py-3">Role & Department</th>
              <th className="px-4 py-3">Rate / Hour</th>
              <th className="px-4 py-3">Reporting Hierarchy</th>
              <th className="px-3 py-3 text-center">Billable Hrs</th>
              <th className="px-3 py-3 text-center">Non-Billable</th>
              <th className="px-3 py-3 text-center">Holiday Hrs</th>
              <th className="px-3 py-3 text-center">Total Hrs</th>
              <th className="px-3 py-3 text-center">Utilization</th>
              <th className="px-3 py-3 text-center">Work Codes</th>
              <th className="px-4 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredUsers.length === 0 ? (
              <tr>
                <td colSpan={11} className="py-12 text-center text-slate-400">
                  No team members found matching your search.
                </td>
              </tr>
            ) : (
              filteredUsers.map((user) => {
                const userTimesheets = timesheets.filter(t => t.userId === user.id);
                const bHrs = userTimesheets.filter(t => t.isBillable).reduce((acc, t) => acc + t.hours, 0);
                const nbHrs = userTimesheets.filter(t => !t.isBillable).reduce((acc, t) => acc + t.hours, 0);
                const hHrs = userTimesheets.filter(t => t.isHolidayWork).reduce((acc, t) => acc + t.hours, 0);
                const totHrs = userTimesheets.reduce((acc, t) => acc + t.hours, 0);
                const userUtil = totHrs > 0 ? Math.round((bHrs / totHrs) * 100) : 0;
                const assignedCodesCount = workCodes.filter(w => 
                  w.assignedUserIds.includes(user.id) || w.partnerId === user.id || w.managerId === user.id
                ).length;

                return (
                  <tr key={user.id} className="hover:bg-slate-50/70 transition-colors">
                    {/* User & Designation */}
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-9 w-9 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-xs shrink-0 border border-indigo-200">
                          {user.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900 flex items-center gap-1.5">
                            <span>{user.name}</span>
                            {user.role === 'admin' && (
                              <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-purple-100 text-purple-800">
                                Partner
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-600 font-medium">{user.designation}</div>
                          <div className="text-[10px] font-mono text-slate-400">{user.email}</div>
                        </div>
                      </div>
                    </td>

                    {/* Billing Role & Dept */}
                    <td className="px-4 py-3">
                      <span className="inline-block px-2 py-0.5 rounded-sm text-[10px] font-semibold bg-purple-50 text-purple-800 border border-purple-200">
                        {user.billingRole}
                      </span>
                      <div className="text-[11px] text-slate-600 mt-1 max-w-[170px] truncate" title={user.department}>
                        {user.department}
                      </div>
                    </td>

                    {/* Rate Per Hour */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-mono font-bold text-slate-900 text-sm">
                        ₹{user.ratePerHour.toLocaleString('en-IN')}
                        <span className="text-[10px] text-slate-400 font-normal">/hr</span>
                      </div>
                      <div className="text-[10px] text-slate-400">Standard rate</div>
                    </td>

                    {/* Partner & Manager */}
                    <td className="px-4 py-3 text-[11px]">
                      <div>
                        <span className="text-slate-400">Partner: </span>
                        <span className="font-medium text-slate-800">{user.partnerName}</span>
                      </div>
                      <div className="mt-0.5">
                        <span className="text-slate-400">Manager: </span>
                        <span className="font-medium text-slate-800">{user.managerName}</span>
                      </div>
                    </td>

                    {/* Billable Hours */}
                    <td className="px-3 py-3 text-center font-mono font-bold text-emerald-700 bg-emerald-50/30">
                      {bHrs.toFixed(1)}
                    </td>

                    {/* Non-Billable Hours */}
                    <td className="px-3 py-3 text-center font-mono text-slate-600">
                      {nbHrs.toFixed(1)}
                    </td>

                    {/* Holiday Hours */}
                    <td className="px-3 py-3 text-center font-mono font-bold text-rose-700 bg-rose-50/40">
                      {hHrs.toFixed(1)}
                    </td>

                    {/* Total Hours */}
                    <td className="px-3 py-3 text-center font-mono font-bold text-slate-900 bg-slate-50">
                      {totHrs.toFixed(1)}
                    </td>

                    {/* Utilization Rate */}
                    <td className="px-3 py-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                        <span className="font-mono font-bold text-xs text-slate-800">
                          {userUtil}%
                        </span>
                        <div className="w-12 h-1.5 rounded-full bg-slate-200 overflow-hidden">
                          <div 
                            className={`h-full rounded-full ${
                              userUtil >= 75 ? 'bg-emerald-500' : userUtil >= 50 ? 'bg-blue-500' : 'bg-amber-500'
                            }`}
                            style={{ width: `${Math.min(100, userUtil)}%` }}
                          />
                        </div>
                      </div>
                    </td>

                    {/* Work Codes Count */}
                    <td className="px-3 py-3 text-center">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-bold font-mono bg-slate-100 text-slate-800 border border-slate-200">
                        {assignedCodesCount}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setSelectedUserForLogs(user)}
                          className="px-2 py-1 text-[11px] font-semibold text-slate-600 hover:text-slate-900 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
                          title="Inspect user's timesheet history"
                        >
                          Logs
                        </button>
                        
                        {(currentUser.role === 'admin' || currentUser.id === user.id) && (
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
                            className="px-2.5 py-1 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-200 rounded-md transition-colors inline-flex items-center gap-1"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit Rates</span>
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {/* 5. MODAL: EDIT RATES & DESIGNATION */}
      {editingUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <Edit3 className="w-4 h-4 text-indigo-600" />
                  Edit Rates & Role: {editingUser.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Update hourly charge-out rate (₹/hr), designation, billing tier, and department.
                </p>
              </div>
              <button 
                onClick={() => setEditingUser(null)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Rate per Hour (INR ₹) <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input
                      type="number"
                      required
                      min={0}
                      step={50}
                      value={editRate}
                      onChange={(e) => setEditRate(Number(e.target.value))}
                      className="w-full rounded-lg border border-slate-300 pl-7 pr-3 py-2 text-xs font-mono font-bold text-slate-900 focus:border-indigo-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Designation <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={editDesignation}
                    onChange={(e) => setEditDesignation(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Billing Role
                  </label>
                  <select
                    value={editBillingRole}
                    onChange={(e) => setEditBillingRole(e.target.value as BillingRole)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500"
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
                  <label className="block font-bold text-slate-700 mb-1">
                    Department
                  </label>
                  <select
                    value={editDepartment}
                    onChange={(e) => setEditDepartment(e.target.value as Department)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500"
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
                  <label className="block font-bold text-slate-700 mb-1">
                    Supervising Partner
                  </label>
                  <select
                    value={editPartnerId}
                    onChange={(e) => setEditPartnerId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500"
                  >
                    {users.filter(u => u.role === 'admin').map(p => (
                      <option key={p.id} value={p.id}>{p.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Reporting Manager
                  </label>
                  <select
                    value={editManagerId}
                    onChange={(e) => setEditManagerId(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-indigo-500"
                  >
                    {users.filter(u => u.role === 'manager' || u.role === 'admin').map(m => (
                      <option key={m.id} value={m.id}>{m.name} ({m.role})</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setEditingUser(null)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs"
                >
                  Save Rate & Privileges
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 6. MODAL: ADD NEW TEAM MEMBER */}
      {isAddUserOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 animate-in fade-in">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
                  <UserCheck className="w-4 h-4 text-indigo-600" />
                  Register New Professional / Staff Member
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Set up user profile, role-based access, and hourly billing rate.
                </p>
              </div>
              <button 
                onClick={() => setIsAddUserOpen(false)} 
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Full Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. CA Meera Deshmukh"
                    value={newUserName}
                    onChange={(e) => setNewUserName(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Email Address <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    required
                    placeholder="name@jpnr.in"
                    value={newUserEmail}
                    onChange={(e) => setNewUserEmail(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900 focus:border-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Portal Privilege Role
                  </label>
                  <select
                    value={newUserRole}
                    onChange={(e) => setNewUserRole(e.target.value as UserRole)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                  >
                    <option value="user">Staff / Audit Consultant</option>
                    <option value="manager">Manager (Approvals & Reviews)</option>
                    <option value="admin">Senior Partner (Full Admin)</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Designation
                  </label>
                  <input
                    type="text"
                    required
                    value={newUserDesignation}
                    onChange={(e) => setNewUserDesignation(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Hourly Charge-out Rate (INR ₹) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    step={100}
                    value={newUserRate}
                    onChange={(e) => setNewUserRate(Number(e.target.value))}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 font-mono font-bold text-slate-900"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">
                    Billing Role
                  </label>
                  <select
                    value={newUserBillingRole}
                    onChange={(e) => setNewUserBillingRole(e.target.value as BillingRole)}
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                  >
                    <option value="Associate">Associate</option>
                    <option value="Senior Consultant">Senior Consultant</option>
                    <option value="Engagement Manager">Engagement Manager</option>
                    <option value="Senior Manager">Senior Manager</option>
                    <option value="Partner">Partner</option>
                    <option value="Article Trainee">Article Trainee</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">
                  Department
                </label>
                <select
                  value={newUserDept}
                  onChange={(e) => setNewUserDept(e.target.value as Department)}
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-slate-900"
                >
                  <option value="Statutory Audit & Assurance">Statutory Audit & Assurance</option>
                  <option value="Direct Taxation & Transfer Pricing">Direct Taxation & Transfer Pricing</option>
                  <option value="Indirect Taxation / GST">Indirect Taxation / GST</option>
                  <option value="Corporate Advisory & M&A">Corporate Advisory & M&A</option>
                  <option value="Risk Advisory & Internal Audit">Risk Advisory & Internal Audit</option>
                </select>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-slate-200 pt-3">
                <button
                  type="button"
                  onClick={() => setIsAddUserOpen(false)}
                  className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs"
                >
                  Register Team Member
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 7. DRAWER: USER TIMESHEET LOGS INSPECTION */}
      {selectedUserForLogs && (
        <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 animate-in fade-in">
          <div className="w-full max-w-xl bg-white h-full shadow-2xl flex flex-col border-l border-slate-200 animate-in slide-in-from-right duration-200">
            <div className="p-5 border-b border-slate-200 flex items-center justify-between bg-slate-50/70">
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Timesheets History: {selectedUserForLogs.name}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedUserForLogs.designation} • ₹{selectedUserForLogs.ratePerHour}/hr
                </p>
              </div>
              <button
                onClick={() => setSelectedUserForLogs(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 hover:bg-slate-200"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-3">
              {timesheets.filter(t => t.userId === selectedUserForLogs.id).length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  No timesheet entries recorded for this team member yet.
                </div>
              ) : (
                timesheets.filter(t => t.userId === selectedUserForLogs.id).map(entry => (
                  <div key={entry.id} className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2 text-xs shadow-2xs">
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-bold text-slate-900">{entry.date}</span>
                      <span className="font-mono font-black text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-100">
                        {entry.hours} hrs (₹{(entry.hours * entry.userRatePerHour).toLocaleString('en-IN')})
                      </span>
                    </div>
                    <div className="font-semibold text-slate-800">
                      {entry.workCodeString}
                    </div>
                    <div className="flex items-center gap-2 text-[10px]">
                      <span className={`px-2 py-0.5 rounded-full font-bold ${
                        entry.isBillable ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                      }`}>
                        {entry.isBillable ? 'Billable' : 'Non-Billable'}
                      </span>
                      {entry.isHolidayWork && (
                        <span className="px-2 py-0.5 rounded-full font-bold bg-rose-100 text-rose-800">
                          Holiday Work
                        </span>
                      )}
                      <span className="text-slate-400 ml-auto font-medium">
                        Status: <strong className="text-slate-700">{entry.status.toUpperCase()}</strong>
                      </span>
                    </div>
                    <div className="p-2 rounded-md bg-slate-50 border border-slate-200/70 text-slate-600 text-[11px] leading-relaxed">
                      {entry.description}
                    </div>
                  </div>
                ))
              )}
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between text-xs">
              <span className="text-slate-500">
                Total Logged: <strong>{timesheets.filter(t => t.userId === selectedUserForLogs.id).reduce((acc, t) => acc + t.hours, 0).toFixed(1)} hrs</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedUserForLogs(null)}
                className="px-4 py-1.5 rounded-lg bg-slate-800 text-white font-semibold text-xs"
              >
                Close Drawer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
