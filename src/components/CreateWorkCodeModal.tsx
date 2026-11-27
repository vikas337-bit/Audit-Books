import React, { useState, useEffect, useRef } from 'react';
import { 
  X, 
  Briefcase, 
  Plus, 
  CheckCircle2, 
  AlertCircle, 
  Calendar, 
  IndianRupee, 
  Clock, 
  Users, 
  FileText, 
  Sparkles,
  Layers,
  ShieldCheck,
  Building2,
  Trash2,
  UserPlus,
  Search
} from 'lucide-react';
import { 
  UserProfile, 
  WorkCode, 
  Client, 
  Department 
} from '../types';
import { storageService } from '../services/storageService';

interface CreateWorkCodeModalProps {
  isOpen: boolean;
  onClose: () => void;
  clients: Client[];
  users: UserProfile[];
  currentUser: UserProfile;
  onCreated?: (workCode: WorkCode) => void;
}

export const CreateWorkCodeModal: React.FC<CreateWorkCodeModalProps> = ({
  isOpen,
  onClose,
  clients,
  users,
  currentUser,
  onCreated,
}) => {
  // Generate random initial code
  const currentYear = new Date().getFullYear();
  const generateCode = (prefix: string) => `JPNR/${currentYear}/${prefix}-${Math.floor(100 + Math.random() * 900)}`;

  const [code, setCode] = useState(() => generateCode('AUD'));
  const [title, setTitle] = useState('');
  const [clientId, setClientId] = useState(clients[0]?.id || '');
  const [department, setDepartment] = useState<Department>('Statutory Audit & Assurance');
  const [partnerId, setPartnerId] = useState(() => {
    const admin = users.find(u => u.role === 'admin');
    return admin?.id || users[0]?.id || '';
  });
  const [managerId, setManagerId] = useState(() => {
    const mgr = users.find(u => u.role === 'manager');
    return mgr?.id || users[1]?.id || '';
  });
  const [allUsers, setAllUsers] = useState<UserProfile[]>(users);

  useEffect(() => {
    setAllUsers(users);
  }, [users]);

  const [assignedUserIds, setAssignedUserIds] = useState<string[]>([]);
  const [memberNameInput, setMemberNameInput] = useState('');
  const [showMemberSuggestions, setShowMemberSuggestions] = useState(false);
  const suggestionContainerRef = useRef<HTMLDivElement>(null);

  // Close suggestion dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (suggestionContainerRef.current && !suggestionContainerRef.current.contains(event.target as Node)) {
        setShowMemberSuggestions(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  const [agreedFee, setAgreedFee] = useState<number>(350000);
  const [budgetedHours, setBudgetedHours] = useState<number>(180);
  const [targetDate, setTargetDate] = useState(() => {
    const d = new Date();
    d.setMonth(d.getMonth() + 2);
    return d.toISOString().split('T')[0];
  });
  const [description, setDescription] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  // Derived assignee lists
  const assignedMembers = assignedUserIds
    .map(id => allUsers.find(u => u.id === id))
    .filter((u): u is UserProfile => Boolean(u));

  const unassignedUsers = allUsers.filter(u => !assignedUserIds.includes(u.id));

  const matchingSuggestions = unassignedUsers.filter(u => 
    u.name.toLowerCase().includes(memberNameInput.toLowerCase().trim()) ||
    (u.designation && u.designation.toLowerCase().includes(memberNameInput.toLowerCase().trim())) ||
    (u.role && u.role.toLowerCase().includes(memberNameInput.toLowerCase().trim()))
  );

  // Quick Client Creation Toggle
  const [isAddingNewClient, setIsAddingNewClient] = useState(false);
  const [newClientName, setNewClientName] = useState('');
  const [newClientCode, setNewClientCode] = useState('');
  const [newClientIndustry, setNewClientIndustry] = useState('Manufacturing');
  const [newClientEmail, setNewClientEmail] = useState('');

  if (!isOpen) return null;

  if (currentUser.role !== 'admin') {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4">
        <div className="w-full max-w-md bg-white rounded-2xl p-6 shadow-2xl border border-slate-200 text-center">
          <div className="h-12 w-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
            <AlertCircle className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">Admin Permission Required</h3>
          <p className="text-xs text-slate-600 mt-2">
            Only administrators (Senior Partners) have the authority to create and register new engagement work codes.
          </p>
          <button
            onClick={onClose}
            className="mt-5 px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-lg"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  const handlePrefixClick = (prefix: string, dept: Department) => {
    setCode(generateCode(prefix));
    setDepartment(dept);
  };

  const handleAddMemberById = (userId: string) => {
    if (!userId) return;
    if (!assignedUserIds.includes(userId)) {
      setAssignedUserIds(prev => [...prev, userId]);
    }
    setMemberNameInput('');
    setShowMemberSuggestions(false);
  };

  const handleAddMemberByName = (typedName?: string) => {
    const raw = typedName !== undefined ? typedName : memberNameInput;
    const trimmed = raw.trim();
    if (!trimmed) return;

    // Check if name matches any existing user (case-insensitive)
    const matched = allUsers.find(
      u => u.name.toLowerCase() === trimmed.toLowerCase()
    );

    if (matched) {
      if (!assignedUserIds.includes(matched.id)) {
        setAssignedUserIds(prev => [...prev, matched.id]);
      }
      setMemberNameInput('');
      setShowMemberSuggestions(false);
      return;
    }

    // Register a new team member with this name and assign to work code
    const newId = `usr_${Date.now()}`;
    const pObj = allUsers.find(u => u.id === partnerId);
    const mObj = allUsers.find(u => u.id === managerId);

    const newUser: UserProfile = {
      id: newId,
      name: trimmed,
      email: `${trimmed.toLowerCase().replace(/[^a-z0-9]/g, '.')}@jpnr.co.in`,
      role: 'user',
      designation: 'Associate Consultant',
      ratePerHour: 1500,
      billingRole: 'Associate',
      department: department,
      partnerId: partnerId,
      partnerName: pObj?.name || 'Partner',
      managerId: managerId,
      managerName: mObj?.name || 'Manager',
      mfaEnabled: false
    };

    storageService.addUser(newUser);
    setAllUsers(prev => [...prev, newUser]);
    setAssignedUserIds(prev => [...prev, newId]);
    setMemberNameInput('');
    setShowMemberSuggestions(false);
  };

  const handleRemoveMember = (userId: string) => {
    setAssignedUserIds(prev => prev.filter(id => id !== userId));
  };

  const handleSelectAllUsers = () => {
    setAssignedUserIds(allUsers.map(u => u.id));
  };

  const handleLeadsOnly = () => {
    setAssignedUserIds([partnerId, managerId].filter(Boolean));
  };

  const handleClearUsers = () => {
    setAssignedUserIds([]);
  };

  const handleQuickAddClient = () => {
    if (!newClientName.trim()) {
      setValidationError('Please enter a valid Client Entity name.');
      return;
    }

    const cCode = newClientCode.trim() || newClientName.slice(0, 4).toUpperCase();
    const createdClient: Client = {
      id: `cli_${Date.now()}`,
      code: cCode,
      name: newClientName.trim(),
      industry: newClientIndustry,
      contactPerson: 'Client Director',
      contactEmail: newClientEmail.trim() || `finance@${cCode.toLowerCase()}.com`,
      phone: '+91 22 2200 4567',
      address: 'Corporate Park, Mumbai',
      totalBilledAmount: 0,
      unbilledAmount: 0,
    };

    storageService.addClient(createdClient);
    setClientId(createdClient.id);
    setIsAddingNewClient(false);
    setNewClientName('');
    setNewClientCode('');
    setValidationError(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setValidationError(null);

    if (!code.trim()) {
      setValidationError('Work Code identifier is required.');
      return;
    }

    // Check code uniqueness
    const existingCodes = storageService.getWorkCodes();
    if (existingCodes.some(w => w.code.trim().toLowerCase() === code.trim().toLowerCase())) {
      setValidationError(`Work Code "${code}" already exists in the system. Please use a unique code.`);
      return;
    }

    if (!title.trim()) {
      setValidationError('Engagement / Service Title is required.');
      return;
    }

    if (!clientId) {
      setValidationError('Please select or add a Client Entity for this Work Code.');
      return;
    }

    const finalAssignees = assignedUserIds.length > 0
      ? Array.from(new Set([...assignedUserIds, partnerId, managerId].filter(Boolean)))
      : [partnerId, managerId].filter(Boolean);

    if (finalAssignees.length === 0) {
      setValidationError('Please assign at least one team member or assignee by name.');
      return;
    }

    const clientObj = storageService.getClients().find(c => c.id === clientId) || clients.find(c => c.id === clientId);
    const partnerObj = allUsers.find(u => u.id === partnerId) || users.find(u => u.id === partnerId);
    const managerObj = allUsers.find(u => u.id === managerId) || users.find(u => u.id === managerId);

    const workCodeId = `wc_${Date.now()}`;

    const newWorkCode: WorkCode = {
      id: workCodeId,
      code: code.trim().toUpperCase(),
      title: title.trim(),
      clientId: clientId,
      clientName: clientObj ? clientObj.name : 'Client Entity',
      department: department,
      partnerId: partnerId,
      partnerName: partnerObj ? partnerObj.name : 'Partner-in-Charge',
      managerId: managerId,
      managerName: managerObj ? managerObj.name : 'Engagement Manager',
      assignedUserIds: finalAssignees,
      status: 'ongoing',
      createdAt: new Date().toISOString().split('T')[0],
      targetCompletionDate: targetDate,
      budgetedHours: Number(budgetedHours) || 100,
      totalHoursBooked: 0,
      billableHoursBooked: 0,
      nonBillableHoursBooked: 0,
      holidayHoursBooked: 0,
      agreedFee: Number(agreedFee) || 0,
      description: description.trim() || `Approved practice engagement for ${clientObj?.name || 'client'}.`
    };

    storageService.addWorkCode(newWorkCode);

    if (onCreated) {
      onCreated(newWorkCode);
    }

    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-in fade-in duration-200">
      <div 
        id="create-work-code-modal"
        className="relative w-full max-w-2xl rounded-2xl bg-white shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden"
      >
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-200 bg-slate-50/80 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-xs">
              <Briefcase className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-black tracking-tight text-slate-900">
                  Create New Work Code
                </h3>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-100 text-indigo-800 border border-indigo-200">
                  Admin Authorized
                </span>
              </div>
              <p className="text-xs text-slate-500 font-medium">
                Mandatory engagement authorization for staff timesheets and fee invoicing
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/80 hover:text-slate-700 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Validation error notice */}
        {validationError && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-800 flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span>{validationError}</span>
          </div>
        )}

        {/* Scrollable Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto px-6 py-4 space-y-5 text-xs">
          {/* Quick Code Generation Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="font-bold text-slate-800 flex items-center gap-1.5">
                <span>Work Code Identifier</span>
                <span className="text-rose-500">*</span>
              </label>
              <span className="text-[11px] text-slate-400">Quick Generate by Practice:</span>
            </div>

            {/* Quick prefix buttons */}
            <div className="flex flex-wrap gap-1.5 mb-2">
              <button
                type="button"
                onClick={() => handlePrefixClick('AUD', 'Statutory Audit & Assurance')}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-[11px] font-semibold text-slate-600 transition-colors"
              >
                + Audit (AUD)
              </button>
              <button
                type="button"
                onClick={() => handlePrefixClick('TAX', 'Direct Taxation & Transfer Pricing')}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-[11px] font-semibold text-slate-600 transition-colors"
              >
                + Tax (TAX)
              </button>
              <button
                type="button"
                onClick={() => handlePrefixClick('GST', 'Indirect Taxation / GST')}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-[11px] font-semibold text-slate-600 transition-colors"
              >
                + GST
              </button>
              <button
                type="button"
                onClick={() => handlePrefixClick('CORP', 'Corporate Advisory & M&A')}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-[11px] font-semibold text-slate-600 transition-colors"
              >
                + Corp Advisory (CORP)
              </button>
              <button
                type="button"
                onClick={() => handlePrefixClick('RSK', 'Risk Advisory & Internal Audit')}
                className="px-2 py-1 rounded bg-slate-100 hover:bg-indigo-50 hover:text-indigo-700 border border-slate-200 text-[11px] font-semibold text-slate-600 transition-colors"
              >
                + Risk & Internal Audit
              </button>
            </div>

            <div className="relative">
              <input
                type="text"
                required
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="e.g. JPNR/2025/AUD-082"
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-slate-900 font-mono font-bold text-sm tracking-wide focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-slate-400 uppercase">
                Unique Key
              </span>
            </div>
          </div>

          {/* Engagement Title */}
          <div>
            <label className="block font-bold text-slate-800 mb-1">
              Engagement / Matter Title <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Statutory Audit & Tax Audit FY 2024-25, Limited Review Q3..."
              className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-slate-900 font-medium placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
            />
          </div>

          {/* Client Selection & Quick Add */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-800 flex items-center gap-1.5">
                <Building2 className="w-3.5 h-3.5 text-slate-500" />
                <span>Client Entity</span>
                <span className="text-rose-500">*</span>
              </label>

              <button
                type="button"
                onClick={() => setIsAddingNewClient(!isAddingNewClient)}
                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-1"
              >
                <Plus className="w-3 h-3" />
                {isAddingNewClient ? 'Select from Existing Clients' : '+ Quick Add New Client'}
              </button>
            </div>

            {!isAddingNewClient ? (
              <select
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 font-medium focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
              >
                {clients.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.code}) — {c.industry}
                  </option>
                ))}
              </select>
            ) : (
              <div className="p-3 bg-white rounded-lg border border-indigo-200 space-y-2.5 animate-in fade-in">
                <div className="font-bold text-indigo-900 text-[11px]">New Client Details:</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Client Full Name *</label>
                    <input
                      type="text"
                      value={newClientName}
                      onChange={(e) => setNewClientName(e.target.value)}
                      placeholder="e.g. Adani Green Energy Ltd"
                      className="w-full rounded border border-slate-300 p-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Client Short Code</label>
                    <input
                      type="text"
                      value={newClientCode}
                      onChange={(e) => setNewClientCode(e.target.value.toUpperCase())}
                      placeholder="e.g. AGEL"
                      className="w-full rounded border border-slate-300 p-1.5 text-xs font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Industry Sector</label>
                    <input
                      type="text"
                      value={newClientIndustry}
                      onChange={(e) => setNewClientIndustry(e.target.value)}
                      placeholder="e.g. Renewable Energy / Power"
                      className="w-full rounded border border-slate-300 p-1.5 text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">Billing Contact Email</label>
                    <input
                      type="email"
                      value={newClientEmail}
                      onChange={(e) => setNewClientEmail(e.target.value)}
                      placeholder="e.g. accounts@client.com"
                      className="w-full rounded border border-slate-300 p-1.5 text-xs"
                    />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleQuickAddClient}
                  className="px-3 py-1.5 bg-indigo-600 text-white font-bold text-xs rounded hover:bg-indigo-700 shadow-2xs"
                >
                  Save & Select Client
                </button>
              </div>
            )}
          </div>

          {/* Department, Partner, Manager Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Practice Department
              </label>
              <select
                value={department}
                onChange={(e) => setDepartment(e.target.value as Department)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 font-medium"
              >
                <option value="Statutory Audit & Assurance">Statutory Audit & Assurance</option>
                <option value="Direct Taxation & Transfer Pricing">Direct Taxation & Transfer Pricing</option>
                <option value="Indirect Taxation / GST">Indirect Taxation / GST</option>
                <option value="Corporate Advisory & M&A">Corporate Advisory & M&A</option>
                <option value="Risk Advisory & Internal Audit">Risk Advisory & Internal Audit</option>
                <option value="Accounting & Compliance">Accounting & Compliance</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Lead Partner
              </label>
              <select
                value={partnerId}
                onChange={(e) => setPartnerId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 font-medium"
              >
                {users
                  .filter(u => u.role === 'admin' || u.billingRole === 'Partner')
                  .concat(users.filter(u => u.role !== 'admin' && u.billingRole !== 'Partner'))
                  .map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.name} ({u.designation})
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Engagement Manager
              </label>
              <select
                value={managerId}
                onChange={(e) => setManagerId(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800 font-medium"
              >
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.name} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Budget Hours, Agreed Fee, Target Date */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-slate-400" />
                <span>Budgeted Hours</span>
              </label>
              <input
                type="number"
                required
                min={5}
                step={5}
                value={budgetedHours}
                onChange={(e) => setBudgetedHours(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 font-mono font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <IndianRupee className="w-3.5 h-3.5 text-slate-400" />
                <span>Agreed Fee (INR ₹)</span>
              </label>
              <input
                type="number"
                required
                min={1000}
                step={5000}
                value={agreedFee}
                onChange={(e) => setAgreedFee(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 font-mono font-bold text-emerald-800"
              />
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                <span>Target Due Date</span>
              </label>
              <input
                type="date"
                required
                value={targetDate}
                onChange={(e) => setTargetDate(e.target.value)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-900 font-medium"
              />
            </div>
          </div>

          {/* Allocated Team Members / Assignees by Name (No Checkboxes / No Member List) */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <label className="font-bold text-slate-800 flex items-center gap-1.5 text-sm">
                  <Users className="w-4 h-4 text-indigo-600" />
                  <span>Assigned Team Members & Assignees</span>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 border border-indigo-200">
                    {assignedMembers.length} {assignedMembers.length === 1 ? 'member' : 'members'} allocated
                  </span>
                </label>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Type a member's name in the search bar to assign them to this work code.
                </p>
              </div>

              {assignedMembers.length > 0 && (
                <button
                  type="button"
                  onClick={handleClearUsers}
                  className="text-xs font-semibold text-rose-600 hover:text-rose-800 hover:underline cursor-pointer"
                >
                  Clear All
                </button>
              )}
            </div>

            {/* Just the Search Bar */}
            <div className="relative w-full" ref={suggestionContainerRef}>
              <div className="relative flex items-center">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={memberNameInput}
                  onChange={(e) => {
                    setMemberNameInput(e.target.value);
                    setShowMemberSuggestions(true);
                  }}
                  onFocus={() => {
                    if (memberNameInput.trim()) {
                      setShowMemberSuggestions(true);
                    }
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (matchingSuggestions.length > 0) {
                        handleAddMemberById(matchingSuggestions[0].id);
                      } else if (memberNameInput.trim()) {
                        handleAddMemberByName();
                      }
                    }
                  }}
                  placeholder="Search and add team member by name..."
                  className="w-full rounded-lg border border-slate-300 bg-white pl-9 pr-20 py-2.5 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (matchingSuggestions.length > 0) {
                      handleAddMemberById(matchingSuggestions[0].id);
                    } else if (memberNameInput.trim()) {
                      handleAddMemberByName();
                    }
                  }}
                  disabled={!memberNameInput.trim()}
                  className="absolute right-1.5 top-1.5 bottom-1.5 px-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-bold rounded-md transition-colors flex items-center gap-1 shadow-2xs cursor-pointer disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>

              {/* Autocomplete Dropdown only when typing */}
              {showMemberSuggestions && memberNameInput.trim().length > 0 && (
                <div className="absolute left-0 right-0 top-full mt-1 z-30 max-h-52 overflow-y-auto rounded-lg border border-slate-200 bg-white shadow-xl p-1 animate-in fade-in">
                  {matchingSuggestions.length > 0 ? (
                    <div>
                      <div className="px-2 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                        Matching Staff Members
                      </div>
                      {matchingSuggestions.map((u) => (
                        <button
                          key={u.id}
                          type="button"
                          onClick={() => handleAddMemberById(u.id)}
                          className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-md hover:bg-indigo-50 transition-colors text-left group cursor-pointer"
                        >
                          <div className="flex items-center gap-2">
                            <div className="w-6 h-6 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px]">
                              {u.name.split(' ').map(n => n[0]).slice(0, 2).join('')}
                            </div>
                            <div>
                              <span className="text-xs font-bold text-slate-800 group-hover:text-indigo-900">{u.name}</span>
                              <span className="text-[10px] text-slate-500 ml-1.5">({u.designation || u.role})</span>
                            </div>
                          </div>
                          <span className="text-[10px] font-bold text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                            + Assign
                          </span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="p-3 text-center">
                      <p className="text-xs text-slate-600">
                        No existing member found for &quot;<strong>{memberNameInput}</strong>&quot;
                      </p>
                      <button
                        type="button"
                        onClick={() => handleAddMemberByName()}
                        className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-md text-xs font-bold shadow-2xs transition-colors cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5" />
                        <span>Add &quot;{memberNameInput}&quot; as New Member</span>
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Added Assignee Chips (only shown once members are added) */}
            {assignedMembers.length > 0 && (
              <div className="space-y-1.5 pt-1">
                <div className="text-[11px] font-bold text-slate-600 flex items-center justify-between">
                  <span>Assigned Members ({assignedMembers.length}):</span>
                  <span className="text-[10px] text-slate-400 font-normal">Click &times; to unassign</span>
                </div>

                <div className="flex flex-wrap gap-2 max-h-48 overflow-y-auto p-2 rounded-xl bg-white border border-slate-200">
                  {assignedMembers.map((u) => {
                    const isLead = u.id === partnerId;
                    const isMgr = u.id === managerId;
                    const initials = u.name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();

                    return (
                      <div
                        key={u.id}
                        className="inline-flex items-center gap-2 pl-2 pr-1.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 shadow-2xs hover:bg-slate-100 transition-colors"
                      >
                        <div className="w-5 h-5 rounded-full bg-indigo-600 text-white font-bold flex items-center justify-center text-[9px] shrink-0">
                          {initials}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="font-bold text-slate-900">{u.name}</span>
                          {isLead && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-200">
                              Lead Partner
                            </span>
                          )}
                          {isMgr && !isLead && (
                            <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-blue-100 text-blue-800 border border-blue-200">
                              Manager
                            </span>
                          )}
                          {!isLead && !isMgr && (
                            <span className="text-[9px] text-slate-500 font-medium">
                              {u.designation || u.role}
                            </span>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => handleRemoveMember(u.id)}
                          title={`Remove ${u.name}`}
                          className="w-5 h-5 rounded flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          {/* Scope & Description */}
          <div>
            <label className="block font-bold text-slate-700 mb-1">
              Scope of Work & Client Terms
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide specific notes on the audit scope, filing deadlines, reporting packages, or out-of-pocket expenses..."
              className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-slate-800 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 shadow-2xs"
            />
          </div>
        </form>

        {/* Modal Footer */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between shrink-0">
          <div className="text-[11px] font-mono text-slate-500">
            Preview: <strong className="text-slate-800">{code}</strong>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-lg transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              className="px-4 py-2 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-xs transition-colors flex items-center gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Create Work Code</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
