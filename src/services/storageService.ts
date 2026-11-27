import {
  UserProfile,
  Client,
  WorkCode,
  TimesheetEntry,
  EmailNotificationLog,
  WebhookConfig,
  ApiKeyItem,
  WorkCodeStatus,
  UserRole,
  TaskItem,
  ExpenseItem,
  TaskStatus,
  ExpenseStatus
} from '../types';
import {
  INITIAL_USERS,
  INITIAL_CLIENTS,
  INITIAL_WORK_CODES,
  INITIAL_TIMESHEETS,
  INITIAL_EMAIL_LOGS,
  INITIAL_WEBHOOKS,
  INITIAL_API_KEYS,
  INITIAL_TASKS,
  INITIAL_EXPENSES
} from '../mockData';

const STORAGE_KEYS = {
  USERS: 'jpnr_portal_users_v2',
  CLIENTS: 'jpnr_portal_clients_v2',
  WORK_CODES: 'jpnr_portal_work_codes_v2',
  TIMESHEETS: 'jpnr_portal_timesheets_v2',
  EMAIL_LOGS: 'jpnr_portal_email_logs_v2',
  WEBHOOKS: 'jpnr_portal_webhooks_v2',
  API_KEYS: 'jpnr_portal_api_keys_v2',
  TASKS: 'jpnr_portal_tasks_v2',
  EXPENSES: 'jpnr_portal_expenses_v2',
  CURRENT_USER_ID: 'jpnr_portal_current_user_id_v2',
  IS_LOGGED_IN: 'jpnr_portal_is_logged_in_v2',
  MFA_VERIFIED: 'jpnr_portal_mfa_verified_v2',
};

function getFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw);
  } catch (err) {
    console.error(`Error reading ${key} from storage:`, err);
    return defaultValue;
  }
}

function saveToStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error writing ${key} to storage:`, err);
  }
}

class StorageService {
  private users: UserProfile[] = [];
  private clients: Client[] = [];
  private workCodes: WorkCode[] = [];
  private timesheets: TimesheetEntry[] = [];
  private emailLogs: EmailNotificationLog[] = [];
  private webhooks: WebhookConfig[] = [];
  private apiKeys: ApiKeyItem[] = [];
  private tasks: TaskItem[] = [];
  private expenses: ExpenseItem[] = [];
  private currentUserId: string = 'usr_admin_vikas';
  private isLoggedIn: boolean = true;
  private mfaVerified: boolean = true;
  private listeners: Set<() => void> = new Set();

  constructor() {
    this.init();
  }

  private init() {
    this.users = getFromStorage(STORAGE_KEYS.USERS, INITIAL_USERS);
    this.clients = getFromStorage(STORAGE_KEYS.CLIENTS, INITIAL_CLIENTS);
    this.workCodes = getFromStorage(STORAGE_KEYS.WORK_CODES, INITIAL_WORK_CODES);
    this.timesheets = getFromStorage(STORAGE_KEYS.TIMESHEETS, INITIAL_TIMESHEETS);
    this.emailLogs = getFromStorage(STORAGE_KEYS.EMAIL_LOGS, INITIAL_EMAIL_LOGS);
    this.webhooks = getFromStorage(STORAGE_KEYS.WEBHOOKS, INITIAL_WEBHOOKS);
    this.apiKeys = getFromStorage(STORAGE_KEYS.API_KEYS, INITIAL_API_KEYS);
    this.tasks = getFromStorage(STORAGE_KEYS.TASKS, INITIAL_TASKS);
    this.expenses = getFromStorage(STORAGE_KEYS.EXPENSES, INITIAL_EXPENSES);
    this.currentUserId = getFromStorage(STORAGE_KEYS.CURRENT_USER_ID, 'usr_admin_vikas');
    this.isLoggedIn = getFromStorage(STORAGE_KEYS.IS_LOGGED_IN, true);
    this.mfaVerified = getFromStorage(STORAGE_KEYS.MFA_VERIFIED, true);
  }

  public subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(l => l());
  }

  // Auth & Session
  public isUserLoggedIn(): boolean {
    return this.isLoggedIn;
  }

  public getCurrentUser(): UserProfile {
    const found = this.users.find(u => u.id === this.currentUserId);
    return found || this.users[0];
  }

  public login(userId: string, isMfaVerified: boolean = true) {
    this.isLoggedIn = true;
    this.currentUserId = userId;
    this.mfaVerified = isMfaVerified;
    saveToStorage(STORAGE_KEYS.IS_LOGGED_IN, true);
    saveToStorage(STORAGE_KEYS.CURRENT_USER_ID, this.currentUserId);
    saveToStorage(STORAGE_KEYS.MFA_VERIFIED, this.mfaVerified);
    this.notify();
  }

  public setCurrentUser(userId: string, isMfaVerified: boolean = true) {
    this.login(userId, isMfaVerified);
  }

  public isMfaVerified(): boolean {
    return this.mfaVerified;
  }

  public setMfaVerified(status: boolean) {
    this.mfaVerified = status;
    saveToStorage(STORAGE_KEYS.MFA_VERIFIED, status);
    this.notify();
  }

  public hasSelectedOrg(): boolean {
    return getFromStorage('jpnr_portal_has_selected_org', false);
  }

  public selectOrg(orgId: string = 'jpnr_corp') {
    saveToStorage('jpnr_portal_has_selected_org', true);
    this.notify();
  }

  public clearSelectedOrg() {
    saveToStorage('jpnr_portal_has_selected_org', false);
    this.notify();
  }

  public logout() {
    this.isLoggedIn = false;
    this.mfaVerified = false;
    saveToStorage(STORAGE_KEYS.IS_LOGGED_IN, false);
    saveToStorage(STORAGE_KEYS.MFA_VERIFIED, false);
    saveToStorage('jpnr_portal_has_selected_org', false);
    this.notify();
  }

  // Users
  public getUsers(): UserProfile[] {
    return [...this.users];
  }

  public updateUser(updatedUser: UserProfile) {
    this.users = this.users.map(u => u.id === updatedUser.id ? updatedUser : u);
    saveToStorage(STORAGE_KEYS.USERS, this.users);
    this.notify();
  }

  public addUser(user: UserProfile) {
    this.users.push(user);
    saveToStorage(STORAGE_KEYS.USERS, this.users);
    this.notify();
  }

  // Clients
  public getClients(): Client[] {
    return [...this.clients];
  }

  public addClient(client: Client) {
    this.clients.push(client);
    saveToStorage(STORAGE_KEYS.CLIENTS, this.clients);
    this.notify();
  }

  // Work Codes
  public getWorkCodes(): WorkCode[] {
    return [...this.workCodes];
  }

  public addWorkCode(workCode: WorkCode) {
    this.workCodes.unshift(workCode);
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);
    this.triggerWebhook('workcode.created', { workCode });
    this.notify();
  }

  public updateWorkCode(updated: WorkCode) {
    const old = this.workCodes.find(w => w.id === updated.id);
    this.workCodes = this.workCodes.map(w => w.id === updated.id ? updated : w);
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);

    if (old && old.status !== updated.status && updated.status === 'billed') {
      this.triggerWebhook('workcode.billed', { workCode: updated });
    }

    this.notify();
  }

  public updateWorkCodeStatus(workCodeId: string, status: WorkCodeStatus, billingDetails?: { billedAmount: number; invoiceNumber: string; billedDate: string }) {
    this.workCodes = this.workCodes.map(w => {
      if (w.id === workCodeId) {
        return {
          ...w,
          status,
          ...(billingDetails || {})
        };
      }
      return w;
    });
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);
    if (status === 'billed') {
      const code = this.workCodes.find(w => w.id === workCodeId);
      if (code) {
        this.triggerWebhook('workcode.billed', { workCode: code, billingDetails });
      }
    }
    this.notify();
  }

  public getEmailNotifications(): EmailNotificationLog[] {
    return [...this.emailLogs];
  }

  // Theme (Dark / Night Mode)
  public getTheme(): 'light' | 'dark' {
    try {
      const saved = localStorage.getItem('jpnr_portal_theme_v2');
      if (saved === 'dark' || saved === 'light') return saved;
      if (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        return 'dark';
      }
    } catch {
      // fallback
    }
    return 'light';
  }

  public setTheme(theme: 'light' | 'dark'): void {
    try {
      localStorage.setItem('jpnr_portal_theme_v2', theme);
      if (typeof document !== 'undefined') {
        if (theme === 'dark') {
          document.documentElement.classList.add('dark');
        } else {
          document.documentElement.classList.remove('dark');
        }
      }
    } catch (e) {
      console.error('Failed to save theme:', e);
    }
    this.notify();
  }

  // Timesheets
  public getTimesheets(): TimesheetEntry[] {
    return [...this.timesheets];
  }

  public addTimesheet(entry: Omit<TimesheetEntry, 'id' | 'createdAt'>): TimesheetEntry {
    const newEntry: TimesheetEntry = {
      ...entry,
      id: `ts_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      createdAt: new Date().toISOString(),
    };

    this.timesheets.unshift(newEntry);
    saveToStorage(STORAGE_KEYS.TIMESHEETS, this.timesheets);

    // Update aggregated hours in work code
    this.recalculateWorkCodeHours(newEntry.workCodeId);
    this.triggerWebhook('timesheet.submitted', { timesheet: newEntry });
    this.notify();
    return newEntry;
  }

  public updateTimesheetStatus(id: string, status: 'approved' | 'rejected', managerId?: string) {
    this.timesheets = this.timesheets.map(t => {
      if (t.id === id) {
        return {
          ...t,
          status,
          approvedByManagerId: managerId || t.approvedByManagerId
        };
      }
      return t;
    });
    saveToStorage(STORAGE_KEYS.TIMESHEETS, this.timesheets);
    this.notify();
  }

  public deleteTimesheet(id: string) {
    const target = this.timesheets.find(t => t.id === id);
    this.timesheets = this.timesheets.filter(t => t.id !== id);
    saveToStorage(STORAGE_KEYS.TIMESHEETS, this.timesheets);
    if (target) {
      this.recalculateWorkCodeHours(target.workCodeId);
    }
    this.notify();
  }

  private recalculateWorkCodeHours(workCodeId: string) {
    const related = this.timesheets.filter(t => t.workCodeId === workCodeId);
    const totalHours = related.reduce((acc, curr) => acc + curr.hours, 0);
    const billableHours = related.filter(r => r.isBillable).reduce((acc, curr) => acc + curr.hours, 0);
    const nonBillableHours = related.filter(r => !r.isBillable).reduce((acc, curr) => acc + curr.hours, 0);
    const holidayHours = related.filter(r => r.isHolidayWork).reduce((acc, curr) => acc + curr.hours, 0);

    this.workCodes = this.workCodes.map(w => {
      if (w.id === workCodeId) {
        return {
          ...w,
          totalHoursBooked: Number(totalHours.toFixed(1)),
          billableHoursBooked: Number(billableHours.toFixed(1)),
          nonBillableHoursBooked: Number(nonBillableHours.toFixed(1)),
          holidayHoursBooked: Number(holidayHours.toFixed(1)),
        };
      }
      return w;
    });
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);
  }

  // Email Logs
  public getEmailLogs(): EmailNotificationLog[] {
    return [...this.emailLogs];
  }

  // Webhooks & Integrations
  public getWebhooks(): WebhookConfig[] {
    return [...this.webhooks];
  }

  public addWebhook(webhook: WebhookConfig) {
    this.webhooks.push(webhook);
    saveToStorage(STORAGE_KEYS.WEBHOOKS, this.webhooks);
    this.notify();
  }

  public toggleWebhook(id: string) {
    this.webhooks = this.webhooks.map(w => w.id === id ? { ...w, enabled: !w.enabled } : w);
    saveToStorage(STORAGE_KEYS.WEBHOOKS, this.webhooks);
    this.notify();
  }

  public deleteWebhook(id: string) {
    this.webhooks = this.webhooks.filter(w => w.id !== id);
    saveToStorage(STORAGE_KEYS.WEBHOOKS, this.webhooks);
    this.notify();
  }

  public triggerWebhook(event: WebhookConfig['events'][0], payload: any) {
    const active = this.webhooks.filter(w => w.enabled && w.events.includes(event));
    if (active.length === 0) return;

    console.log(`[JPNR Webhook Dispatcher] Event "${event}" dispatched to ${active.length} active target endpoints:`, payload);
    const now = new Date().toISOString();
    this.webhooks = this.webhooks.map(w => {
      if (w.enabled && w.events.includes(event)) {
        return { ...w, lastTriggered: now };
      }
      return w;
    });
    saveToStorage(STORAGE_KEYS.WEBHOOKS, this.webhooks);
  }

  // API Keys
  public getApiKeys(): ApiKeyItem[] {
    return [...this.apiKeys];
  }

  public addApiKey(key: ApiKeyItem) {
    this.apiKeys.push(key);
    saveToStorage(STORAGE_KEYS.API_KEYS, this.apiKeys);
    this.notify();
  }

  public deleteApiKey(id: string) {
    this.apiKeys = this.apiKeys.filter(k => k.id !== id);
    saveToStorage(STORAGE_KEYS.API_KEYS, this.apiKeys);
    this.notify();
  }

  // Tasks
  public getTasks(): TaskItem[] {
    return [...this.tasks];
  }

  public addTask(task: TaskItem) {
    this.tasks.unshift(task);
    saveToStorage(STORAGE_KEYS.TASKS, this.tasks);
    this.notify();
  }

  public updateTask(task: TaskItem) {
    this.tasks = this.tasks.map(t => t.id === task.id ? task : t);
    saveToStorage(STORAGE_KEYS.TASKS, this.tasks);
    this.notify();
  }

  public updateTaskStatus(taskId: string, status: TaskStatus) {
    this.tasks = this.tasks.map(t => t.id === taskId ? { ...t, status } : t);
    saveToStorage(STORAGE_KEYS.TASKS, this.tasks);
    this.notify();
  }

  public deleteTask(taskId: string) {
    this.tasks = this.tasks.filter(t => t.id !== taskId);
    saveToStorage(STORAGE_KEYS.TASKS, this.tasks);
    this.notify();
  }

  // Expenses
  public getExpenses(): ExpenseItem[] {
    return [...this.expenses];
  }

  public addExpense(expense: ExpenseItem) {
    this.expenses.unshift(expense);
    saveToStorage(STORAGE_KEYS.EXPENSES, this.expenses);
    this.notify();
  }

  public updateExpense(expense: ExpenseItem) {
    this.expenses = this.expenses.map(e => e.id === expense.id ? expense : e);
    saveToStorage(STORAGE_KEYS.EXPENSES, this.expenses);
    this.notify();
  }

  public updateExpenseStatus(expenseId: string, status: ExpenseStatus, approvedBy?: string) {
    this.expenses = this.expenses.map(e => {
      if (e.id === expenseId) {
        return {
          ...e,
          status,
          ...(approvedBy ? { approvedBy, approvedAt: new Date().toISOString().split('T')[0] } : {})
        };
      }
      return e;
    });
    saveToStorage(STORAGE_KEYS.EXPENSES, this.expenses);
    this.notify();
  }

  public deleteExpense(expenseId: string) {
    this.expenses = this.expenses.filter(e => e.id !== expenseId);
    saveToStorage(STORAGE_KEYS.EXPENSES, this.expenses);
    this.notify();
  }

  // Reset to Default Demo State
  public resetToDefaults() {
    this.users = INITIAL_USERS;
    this.clients = INITIAL_CLIENTS;
    this.workCodes = INITIAL_WORK_CODES;
    this.timesheets = INITIAL_TIMESHEETS;
    this.emailLogs = INITIAL_EMAIL_LOGS;
    this.webhooks = INITIAL_WEBHOOKS;
    this.apiKeys = INITIAL_API_KEYS;
    this.tasks = INITIAL_TASKS;
    this.expenses = INITIAL_EXPENSES;
    this.currentUserId = 'usr_admin_vikas';
    this.mfaVerified = true;

    saveToStorage(STORAGE_KEYS.USERS, this.users);
    saveToStorage(STORAGE_KEYS.CLIENTS, this.clients);
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);
    saveToStorage(STORAGE_KEYS.TIMESHEETS, this.timesheets);
    saveToStorage(STORAGE_KEYS.EMAIL_LOGS, this.emailLogs);
    saveToStorage(STORAGE_KEYS.WEBHOOKS, this.webhooks);
    saveToStorage(STORAGE_KEYS.API_KEYS, this.apiKeys);
    saveToStorage(STORAGE_KEYS.TASKS, this.tasks);
    saveToStorage(STORAGE_KEYS.EXPENSES, this.expenses);
    saveToStorage(STORAGE_KEYS.CURRENT_USER_ID, this.currentUserId);
    saveToStorage(STORAGE_KEYS.MFA_VERIFIED, this.mfaVerified);

    this.notify();
  }

  // High-Volume Work Codes Generator (Handles 400+ work codes stress testing)
  public seedHighVolumeWorkCodes(targetCount: number = 420): number {
    const departments: import('../types').Department[] = [
      'Statutory Audit & Assurance',
      'Direct Taxation & Transfer Pricing',
      'Indirect Taxation / GST',
      'Corporate Advisory & M&A',
      'Risk Advisory & Internal Audit',
      'Accounting & Compliance'
    ];

    const auditScopes = [
      'Statutory Audit under Companies Act',
      'Tax Audit u/s 44AB & Form 3CD',
      'GST Annual Return GSTR-9 & Reconciliation 9C',
      'Transfer Pricing Study & Form 3CEB Certification',
      'Internal Financial Controls over Financial Reporting (IFCoFR)',
      'Forensic & Transaction Audit',
      'MCA & ROC Secretarial Annual Filings',
      'Ind AS Financial Statements Convergence',
      'CARO 2020 Compliance & Verification',
      'Quarterly Limited Review & Board Reporting',
      'Merger & Demerger Due Diligence Review',
      'TDS / TCS Withholding Tax Assessment',
      'FEMA & RBI Annual Return Compliance',
      'Cost Allocation & Inventory Valuation Review'
    ];

    const partners = this.users.filter(u => u.role === 'admin');
    const managers = this.users.filter(u => u.role === 'manager');
    const staff = this.users.filter(u => u.role === 'user');
    const fallbackPartner = partners[0] || this.users[0];
    const fallbackManager = managers[0] || this.users[1] || this.users[0];

    const generated: WorkCode[] = [...this.workCodes];
    const startIdx = generated.length + 1;
    const countToAdd = Math.max(0, targetCount - generated.length);

    for (let i = 0; i < countToAdd; i++) {
      const num = startIdx + i;
      const client = this.clients[i % this.clients.length];
      const dept = departments[i % departments.length];
      const scope = auditScopes[i % auditScopes.length];
      const partner = partners[i % partners.length] || fallbackPartner;
      const manager = managers[i % managers.length] || fallbackManager;
      
      const deptPrefix = 
        dept === 'Statutory Audit & Assurance' ? 'AUD' :
        dept === 'Direct Taxation & Transfer Pricing' ? 'TAX' :
        dept === 'Indirect Taxation / GST' ? 'GST' :
        dept === 'Corporate Advisory & M&A' ? 'ADV' :
        dept === 'Risk Advisory & Internal Audit' ? 'RSK' : 'ACC';

      const codeStr = `JPNR/2025/${deptPrefix}-${String(num).padStart(3, '0')}`;
      const budgetedHours = 40 + ((num * 17) % 360);
      const fee = 50000 + ((num * 25000) % 1500000);
      
      // Assign statuses: ~65% ongoing, ~20% billed, ~15% closed
      const modStatus = num % 10;
      const status: WorkCodeStatus = modStatus < 6 ? 'ongoing' : modStatus < 8 ? 'billed' : 'closed';
      const bookedHours = status === 'billed' 
        ? budgetedHours + Math.floor((num % 25))
        : status === 'closed'
        ? budgetedHours
        : Math.min(budgetedHours, Math.floor(((num * 7) % budgetedHours)));

      const billableBooked = Math.floor(bookedHours * 0.85);
      const nonBillableBooked = bookedHours - billableBooked;

      const assignedIds = [
        partner.id,
        manager.id,
        staff[i % staff.length]?.id,
        staff[(i + 1) % staff.length]?.id
      ].filter(Boolean) as string[];

      const month = String(1 + (num % 12)).padStart(2, '0');
      const day = String(1 + ((num * 3) % 28)).padStart(2, '0');

      generated.push({
        id: `wc_auto_${num}_${Date.now()}`,
        code: codeStr,
        title: `${scope} - FY 2024-25 (${client.name})`,
        clientId: client.id,
        clientName: client.name,
        department: dept,
        partnerId: partner.id,
        partnerName: partner.name,
        managerId: manager.id,
        managerName: manager.name,
        assignedUserIds: assignedIds,
        status: status,
        createdAt: `2025-${month}-${day}`,
        targetCompletionDate: `2025-11-30`,
        budgetedHours: budgetedHours,
        totalHoursBooked: bookedHours,
        billableHoursBooked: billableBooked,
        nonBillableHoursBooked: nonBillableBooked,
        holidayHoursBooked: Math.floor((num % 12)),
        agreedFee: fee,
        description: `Professional services engagement for ${scope} for ${client.name}. Executed per JPNR practice quality standards.`,
        billedAmount: status === 'billed' ? fee : undefined,
        invoiceNumber: status === 'billed' ? `INV/JPNR/2025/${String(100 + (num % 900))}` : undefined,
        billedDate: status === 'billed' ? `2025-${month}-28` : undefined
      });
    }

    this.workCodes = generated;
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);
    this.notify();
    return this.workCodes.length;
  }

  public resetDefaultWorkCodes() {
    this.workCodes = INITIAL_WORK_CODES;
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);
    this.notify();
  }

  public importClients(newClients: Client[], mode: 'append' | 'replace' = 'append'): number {
    if (mode === 'replace') {
      this.clients = newClients;
    } else {
      const existingMap = new Map(this.clients.map(c => [c.code.toLowerCase(), c]));
      newClients.forEach(nc => {
        existingMap.set(nc.code.toLowerCase(), nc);
      });
      this.clients = Array.from(existingMap.values());
    }
    saveToStorage(STORAGE_KEYS.CLIENTS, this.clients);
    this.notify();
    return this.clients.length;
  }

  public importWorkCodes(newWorkCodes: WorkCode[], mode: 'append' | 'replace' = 'append'): number {
    if (mode === 'replace') {
      this.workCodes = newWorkCodes;
    } else {
      const existingMap = new Map(this.workCodes.map(w => [w.code.toLowerCase(), w]));
      newWorkCodes.forEach(nw => {
        existingMap.set(nw.code.toLowerCase(), nw);
      });
      this.workCodes = Array.from(existingMap.values());
    }
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);
    this.notify();
    return this.workCodes.length;
  }

  public importTimesheets(newTimesheets: TimesheetEntry[], mode: 'append' | 'replace' = 'append'): number {
    if (mode === 'replace') {
      this.timesheets = newTimesheets;
    } else {
      const existingIds = new Set(this.timesheets.map(t => t.id));
      const filtered = newTimesheets.filter(t => !existingIds.has(t.id));
      this.timesheets = [...filtered, ...this.timesheets];
    }
    saveToStorage(STORAGE_KEYS.TIMESHEETS, this.timesheets);
    this.notify();
    return this.timesheets.length;
  }

  public importUsers(newUsers: UserProfile[], mode: 'append' | 'replace' = 'append'): number {
    if (mode === 'replace') {
      const hasAdmin = newUsers.some(u => u.role === 'admin');
      if (!hasAdmin) {
        const adminFallback = this.users.find(u => u.role === 'admin') || INITIAL_USERS[0];
        this.users = [adminFallback, ...newUsers];
      } else {
        this.users = newUsers;
      }
    } else {
      const existingMap = new Map(this.users.map(u => [u.email.toLowerCase(), u]));
      newUsers.forEach(nu => {
        existingMap.set(nu.email.toLowerCase(), nu);
      });
      this.users = Array.from(existingMap.values());
    }
    saveToStorage(STORAGE_KEYS.USERS, this.users);
    this.notify();
    return this.users.length;
  }

  public importFullSystem(
    data: {
      clients?: Client[];
      workCodes?: WorkCode[];
      timesheets?: TimesheetEntry[];
      users?: UserProfile[];
      tasks?: TaskItem[];
      expenses?: ExpenseItem[];
    },
    mode: 'append' | 'replace' = 'append'
  ) {
    if (data.clients && data.clients.length > 0) {
      this.importClients(data.clients, mode);
    }
    if (data.workCodes && data.workCodes.length > 0) {
      this.importWorkCodes(data.workCodes, mode);
    }
    if (data.timesheets && data.timesheets.length > 0) {
      this.importTimesheets(data.timesheets, mode);
    }
    if (data.users && data.users.length > 0) {
      this.importUsers(data.users, mode);
    }
    if (data.tasks && data.tasks.length > 0) {
      this.tasks = mode === 'replace' ? data.tasks : [...data.tasks, ...this.tasks];
      saveToStorage(STORAGE_KEYS.TASKS, this.tasks);
    }
    if (data.expenses && data.expenses.length > 0) {
      this.expenses = mode === 'replace' ? data.expenses : [...data.expenses, ...this.expenses];
      saveToStorage(STORAGE_KEYS.EXPENSES, this.expenses);
    }
    this.notify();
  }

  public exportFullSystemJSON(): string {
    const backup = {
      exportedAt: new Date().toISOString(),
      firm: 'JPNR Corporate Consultant Pvt Ltd',
      version: '2.0',
      clients: this.clients,
      workCodes: this.workCodes,
      timesheets: this.timesheets,
      users: this.users,
      tasks: this.tasks,
      expenses: this.expenses,
      webhooks: this.webhooks,
    };
    return JSON.stringify(backup, null, 2);
  }

  public exportFullBackup(): string {
    return this.exportFullSystemJSON();
  }

  public restoreFullBackup(jsonStr: string): boolean {
    try {
      const data = JSON.parse(jsonStr);
      this.importFullSystem(data, 'replace');
      return true;
    } catch (err) {
      console.error('Failed to parse backup JSON:', err);
      return false;
    }
  }

  public resetToDemoData(): void {
    this.clients = INITIAL_CLIENTS;
    this.workCodes = INITIAL_WORK_CODES;
    this.timesheets = INITIAL_TIMESHEETS;
    this.users = INITIAL_USERS;
    this.tasks = INITIAL_TASKS;
    this.expenses = INITIAL_EXPENSES;
    this.emailLogs = INITIAL_EMAIL_LOGS;
    this.webhooks = INITIAL_WEBHOOKS;
    this.apiKeys = INITIAL_API_KEYS;
    
    saveToStorage(STORAGE_KEYS.CLIENTS, this.clients);
    saveToStorage(STORAGE_KEYS.WORK_CODES, this.workCodes);
    saveToStorage(STORAGE_KEYS.TIMESHEETS, this.timesheets);
    saveToStorage(STORAGE_KEYS.USERS, this.users);
    saveToStorage(STORAGE_KEYS.TASKS, this.tasks);
    saveToStorage(STORAGE_KEYS.EXPENSES, this.expenses);
    saveToStorage(STORAGE_KEYS.EMAIL_LOGS, this.emailLogs);
    saveToStorage(STORAGE_KEYS.WEBHOOKS, this.webhooks);
    saveToStorage(STORAGE_KEYS.API_KEYS, this.apiKeys);
    this.notify();
  }
}

export const storageService = new StorageService();
