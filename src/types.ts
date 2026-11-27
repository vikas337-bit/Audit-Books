export type UserRole = 'admin' | 'manager' | 'user';

export type WorkCodeStatus = 'ongoing' | 'closed' | 'billed';

export type BillingRole = 
  | 'Partner' 
  | 'Senior Manager' 
  | 'Engagement Manager' 
  | 'Senior Consultant' 
  | 'Associate' 
  | 'Article Trainee';

export type Department = 
  | 'Statutory Audit & Assurance'
  | 'Direct Taxation & Transfer Pricing'
  | 'Indirect Taxation / GST'
  | 'Corporate Advisory & M&A'
  | 'Risk Advisory & Internal Audit'
  | 'Accounting & Compliance';

export interface UserProfile {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  designation: string;
  ratePerHour: number; // in INR (₹)
  billingRole: BillingRole;
  department: Department;
  partnerId: string; // Partner of the user
  partnerName: string;
  managerId: string; // Manager of the user
  managerName: string;
  phone?: string;
  avatarUrl?: string;
  mfaEnabled: boolean;
  mfaSecret?: string;
}

export interface Client {
  id: string;
  code: string;
  name: string;
  industry: string;
  contactPerson: string;
  contactEmail: string;
  phone: string;
  address: string;
  totalBilledAmount: number;
  unbilledAmount: number;
  pan?: string;
  gstin?: string;
  groupName?: string;
  contactPhone?: string;
  leadPartnerId?: string;
  leadPartnerName?: string;
  status?: 'active' | 'inactive';
}

export interface WorkCode {
  id: string;
  code: string; // e.g., JPNR/2025/AUD-082
  title: string;
  clientId: string;
  clientName: string;
  department: Department;
  partnerId: string;
  partnerName: string;
  managerId: string;
  managerName: string;
  assignedUserIds: string[]; // users allowed to book time
  status: WorkCodeStatus; // 'ongoing' | 'closed' | 'billed'
  createdAt: string;
  targetCompletionDate: string;
  budgetedHours: number;
  totalHoursBooked: number;
  billableHoursBooked: number;
  nonBillableHoursBooked: number;
  holidayHoursBooked: number;
  agreedFee: number;
  billedAmount?: number;
  billedDate?: string;
  invoiceNumber?: string;
  description?: string;
}

export interface TimesheetEntry {
  id: string;
  userId: string;
  userName: string;
  userRole: UserRole;
  userDesignation: string;
  userRatePerHour: number;
  workCodeId: string;
  workCodeString: string; // e.g. "JPNR/2025/AUD-082 - Reliance Statutory Audit"
  clientId: string;
  clientName: string;
  date: string; // YYYY-MM-DD
  hours: number;
  isBillable: boolean;
  isHolidayWork: boolean; // Work on Saturday/Sunday or Gazetted Holiday
  description: string; // mandatory description for time booking
  status: 'draft' | 'submitted' | 'approved' | 'rejected';
  approvedByManagerId?: string;
  managerId?: string;
  managerName?: string;
  partnerId?: string;
  partnerName?: string;
  isArticleEntry?: boolean;
  createdAt: string;
}

export interface EmailNotificationLog {
  id: string;
  workCodeId: string;
  workCodeString: string;
  recipientEmail: string;
  recipientName: string;
  subject: string;
  bodyPreview: string;
  sentAt: string;
  status: 'sent' | 'queued' | 'simulated';
  triggerReason: string;
}

export interface WebhookConfig {
  id: string;
  name: string;
  targetUrl: string;
  secretKey: string;
  events: ('workcode.created' | 'timesheet.submitted' | 'workcode.billed')[];
  enabled: boolean;
  createdAt: string;
  lastTriggered?: string;
}

export interface ApiKeyItem {
  id: string;
  name: string;
  keyPrefix: string;
  createdAt: string;
  lastUsed?: string;
  role: 'read-only' | 'full-access';
}

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'in-progress' | 'review' | 'completed';
export type TaskCategory = 
  | 'Statutory Audit'
  | 'Direct Tax & TP'
  | 'GST & Indirect Tax'
  | 'ROC & Company Law'
  | 'Internal Controls & Risk'
  | 'Accounting & MIS';

export interface TaskItem {
  id: string;
  title: string;
  description?: string;
  workCodeId: string;
  workCodeCode: string;
  clientId: string;
  clientName: string;
  category: TaskCategory;
  priority: TaskPriority;
  status: TaskStatus;
  assigneeId: string;
  assigneeName: string;
  dueDate: string;
  estimatedHours: number;
  actualHours?: number;
  createdAt: string;
}

export type ExpenseCategory = 
  | 'Travel & Conveyance'
  | 'ROC & MCA Filing Fees'
  | 'Stamp Duty & Legal Charges'
  | 'Courier & Dispatch'
  | 'Professional Sub-contracting'
  | 'Client Hospitality & Meals'
  | 'Printing & Workpaper Stationery';

export type ExpenseStatus = 'draft' | 'submitted' | 'approved' | 'reimbursed' | 'rejected';

export interface ExpenseItem {
  id: string;
  title: string;
  workCodeId: string;
  workCodeCode: string;
  clientId: string;
  clientName: string;
  category: ExpenseCategory;
  amount: number; // in INR (₹)
  date: string; // YYYY-MM-DD
  incurredById: string;
  incurredByName: string;
  billableToClient: boolean;
  receiptRef?: string;
  status: ExpenseStatus;
  notes?: string;
  approvedBy?: string;
  approvedAt?: string;
  createdAt: string;
}

export interface ClientFinancialMetrics {
  totalProjects: number;
  totalQuotedAmount: number; // INR
  netRealization: number; // INR
  pendingPipelineVariance: number; // INR
  realizationRatePercent: number; // %
}
