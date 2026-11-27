import React, { useState, useEffect } from 'react';
import { AppSidebar } from './components/AppSidebar';
import { AppTopBar } from './components/AppTopBar';
import { LoginPage } from './components/LoginPage';
import { OrganizationSelectPage } from './components/OrganizationSelectPage';
import { TodaysTimeTracker } from './components/TodaysTimeTracker';
import { FirmOverviewTab } from './components/FirmOverviewTab';
import { ComplianceTab } from './components/ComplianceTab';
import { InvoicingTab } from './components/InvoicingTab';
import { AdminPanel } from './components/AdminPanel';
import { ManagerPanel } from './components/ManagerPanel';
import { UserPanel } from './components/UserPanel';
import { ExportModal } from './components/ExportModal';
import { DataImportModal, ImportTabType } from './components/DataImportModal';
import { IntegrationCenter } from './components/IntegrationCenter';
import { AuthModal } from './components/AuthModal';
import { CreateWorkCodeModal } from './components/CreateWorkCodeModal';
import { WorkCodesTab } from './components/WorkCodesTab';
import { HomeTab } from './components/HomeTab';
import { TaskTab } from './components/TaskTab';
import { ExpenseTab } from './components/ExpenseTab';
import { ClientsTab } from './components/ClientsTab';
import { TeamTab } from './components/TeamTab';
import { ReportsTab } from './components/ReportsTab';
import { storageService } from './services/storageService';
import { 
  UserProfile, 
  WorkCode, 
  TimesheetEntry, 
  Client, 
  WebhookConfig, 
  ApiKeyItem, 
  EmailNotificationLog,
  TaskItem,
  ExpenseItem 
} from './types';

export default function App() {
  // Authentication & Session State
  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(storageService.isUserLoggedIn());
  const [hasSelectedOrg, setHasSelectedOrg] = useState<boolean>(storageService.hasSelectedOrg());
  const [currentUser, setCurrentUser] = useState<UserProfile>(storageService.getCurrentUser());
  const [users, setUsers] = useState<UserProfile[]>(storageService.getUsers());
  const [workCodes, setWorkCodes] = useState<WorkCode[]>(storageService.getWorkCodes());
  const [timesheets, setTimesheets] = useState<TimesheetEntry[]>(storageService.getTimesheets());
  const [clients, setClients] = useState<Client[]>(storageService.getClients());
  const [tasks, setTasks] = useState<TaskItem[]>(storageService.getTasks());
  const [expenses, setExpenses] = useState<ExpenseItem[]>(storageService.getExpenses());
  const [webhooks, setWebhooks] = useState<WebhookConfig[]>(storageService.getWebhooks());
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>(storageService.getApiKeys());
  const [emailNotifications, setEmailNotifications] = useState<EmailNotificationLog[]>(storageService.getEmailNotifications());

  // Active Navigation Tab (Defaults to 'home' or 'time')
  const [currentTab, setCurrentTab] = useState<string>('home');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [theme, setTheme] = useState<'light' | 'dark'>(() => storageService.getTheme());

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, [theme]);

  const handleToggleTheme = () => {
    const nextTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(nextTheme);
    storageService.setTheme(nextTheme);
  };

  // Modals state
  const [isCreateWorkCodeOpen, setIsCreateWorkCodeOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isImportOpen, setIsImportOpen] = useState(false);
  const [importInitialTab, setImportInitialTab] = useState<ImportTabType>('clients');
  const [isIntegrationsOpen, setIsIntegrationsOpen] = useState(false);
  const [isAuthOpen, setIsAuthOpen] = useState(false);

  const handleOpenImport = (tab?: any) => {
    const validTabs: ImportTabType[] = ['clients', 'workCodes', 'timesheets', 'users', 'apps', 'backup'];
    let targetTab: ImportTabType = 'clients';
    if (typeof tab === 'string') {
      if (tab === 'work-codes' || tab === 'workCodes') {
        targetTab = 'workCodes';
      } else if (validTabs.includes(tab as ImportTabType)) {
        targetTab = tab as ImportTabType;
      }
    }
    setImportInitialTab(targetTab);
    setIsImportOpen(true);
  };

  // Subscribe to storage service changes
  useEffect(() => {
    const unsubscribe = storageService.subscribe(() => {
      setIsLoggedIn(storageService.isUserLoggedIn());
      setHasSelectedOrg(storageService.hasSelectedOrg());
      setCurrentUser(storageService.getCurrentUser());
      setUsers(storageService.getUsers());
      setWorkCodes(storageService.getWorkCodes());
      setTimesheets(storageService.getTimesheets());
      setClients(storageService.getClients());
      setTasks(storageService.getTasks());
      setExpenses(storageService.getExpenses());
      setWebhooks(storageService.getWebhooks());
      setApiKeys(storageService.getApiKeys());
      setEmailNotifications(storageService.getEmailNotifications());
    });

    return () => unsubscribe();
  }, []);

  // Proper Login / Logout handling
  const handleLoginSuccess = (user: UserProfile) => {
    setCurrentUser(user);
    setIsLoggedIn(true);
    storageService.clearSelectedOrg();
    setHasSelectedOrg(false);
  };

  const handleSelectOrg = (orgId: string = 'jpnr_corp') => {
    storageService.selectOrg(orgId);
    setHasSelectedOrg(true);
  };

  const handleGoToLandingPage = () => {
    setCurrentTab('home');
    storageService.clearSelectedOrg();
    setHasSelectedOrg(false);
  };

  const handleLogout = () => {
    storageService.logout();
    setIsLoggedIn(false);
    setHasSelectedOrg(false);
  };

  // Open Create Work Code (enforced for Admin only)
  const handleOpenCreateWorkCode = () => {
    if (currentUser.role === 'admin') {
      setIsCreateWorkCodeOpen(true);
    } else {
      alert('Only administrators have permission to create and register Work Codes.');
    }
  };

  // Filter clients and work codes based on search query
  const filteredWorkCodes = workCodes.filter(wc => 
    !searchQuery || 
    wc.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
    wc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    wc.clientName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredClients = clients.filter(c =>
    !searchQuery ||
    c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.code.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // 1. If not logged in, enforce Login Page with Admin, Manager, and User accounts
  if (!isLoggedIn) {
    return (
      <LoginPage 
        users={users} 
        onLoginSuccess={handleLoginSuccess} 
      />
    );
  }

  // 2. If logged in, show Organization Selector first (matching uploaded image nokh.png)
  if (!hasSelectedOrg) {
    return (
      <OrganizationSelectPage
        currentUser={currentUser}
        onSelectOrg={handleSelectOrg}
        onSignOut={handleLogout}
        isDarkMode={theme === 'dark'}
        onToggleTheme={handleToggleTheme}
      />
    );
  }

  return (
    <div className={`min-h-screen ${theme === 'dark' ? 'dark bg-slate-950 text-slate-100' : 'bg-slate-50/70 text-slate-800'} font-sans flex antialiased selection:bg-indigo-900 selection:text-white transition-colors`}>
      {/* 1. LEFT SIDEBAR */}
      <AppSidebar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        currentUser={currentUser}
        onOpenCreateWorkCode={currentUser.role === 'admin' ? handleOpenCreateWorkCode : undefined}
        onOpenImport={handleOpenImport}
        onLogout={handleLogout}
        onGoToLandingPage={handleGoToLandingPage}
      />

      {/* 2. MAIN CONTENT AREA WITH TOP BAR */}
      <div className="flex-1 flex flex-col min-w-0 h-screen overflow-hidden">
        {/* Top Header */}
        <AppTopBar
          currentTab={currentTab}
          currentUser={currentUser}
          unreadNotificationsCount={emailNotifications.filter(e => e.status === 'sent').length}
          onOpenCreateWorkCode={handleOpenCreateWorkCode}
          onOpenIntegrations={() => setIsIntegrationsOpen(true)}
          onLogout={handleLogout}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          isDarkMode={theme === 'dark'}
          onToggleTheme={handleToggleTheme}
        />

        {/* Dynamic Account Views */}
        <main className="flex-1 overflow-y-auto p-6 md:p-8">
          <div className="max-w-7xl mx-auto">
            {/* TAB: HOME / EXECUTIVE COCKPIT */}
            {currentTab === 'home' && (
              <div id="jpnr-home-tab" className="animate-in fade-in duration-150">
                <HomeTab
                  currentUser={currentUser}
                  clients={clients}
                  workCodes={workCodes}
                  timesheets={timesheets}
                  tasks={tasks}
                  expenses={expenses}
                  users={users}
                  onNavigateTab={setCurrentTab}
                  onOpenCreateWorkCode={handleOpenCreateWorkCode}
                />
              </div>
            )}

            {/* TAB 1: TIME TRACKING */}
            {currentTab === 'time' && (
              <div id="jpnr-time-tracker" className="animate-in fade-in duration-150">
                <TodaysTimeTracker
                  currentUser={currentUser}
                  workCodes={filteredWorkCodes}
                  timesheets={timesheets}
                  clients={filteredClients}
                  allUsers={users}
                  onOpenCreateWorkCode={handleOpenCreateWorkCode}
                  onOpenImport={handleOpenImport}
                />
              </div>
            )}

            {/* TAB: TASKS & ENGAGEMENT DELIVERABLES */}
            {currentTab === 'task' && (
              <div id="jpnr-tasks-tab" className="animate-in fade-in duration-150">
                <TaskTab
                  currentUser={currentUser}
                  tasks={tasks}
                  workCodes={workCodes}
                  clients={clients}
                  users={users}
                  onNavigateTab={setCurrentTab}
                />
              </div>
            )}

            {/* TAB: EXPENSES & DISBURSEMENTS */}
            {currentTab === 'expense' && (
              <div id="jpnr-expenses-tab" className="animate-in fade-in duration-150">
                <ExpenseTab
                  currentUser={currentUser}
                  expenses={expenses}
                  workCodes={workCodes}
                  clients={clients}
                  users={users}
                  onNavigateTab={setCurrentTab}
                />
              </div>
            )}

            {/* TAB 1B: WORK CODES & ENGAGEMENTS */}
            {currentTab === 'work-codes' && (
              <div id="jpnr-work-codes-tab" className="animate-in fade-in duration-150">
                <WorkCodesTab
                  currentUser={currentUser}
                  workCodes={workCodes}
                  clients={clients}
                  users={users}
                  timesheets={timesheets}
                  onOpenCreateWorkCode={handleOpenCreateWorkCode}
                  onSelectWorkCodeForTime={() => setCurrentTab('time')}
                  onOpenImport={handleOpenImport}
                  onNavigateTab={setCurrentTab}
                />
              </div>
            )}

            {/* TAB 2: WORKSPACE OVERVIEW */}
            {currentTab === 'overview' && (
              <div id="jpnr-workspace-overview" className="animate-in fade-in duration-150">
                <FirmOverviewTab
                  currentUser={currentUser}
                  workCodes={workCodes}
                  timesheets={timesheets}
                  clients={clients}
                  users={users}
                  onOpenCreateWorkCode={handleOpenCreateWorkCode}
                  onNavigateTab={setCurrentTab}
                />
              </div>
            )}

            {/* TAB 3: COMPLIANCE */}
            {currentTab === 'compliance' && (
              <div id="jpnr-compliance" className="animate-in fade-in duration-150">
                <ComplianceTab
                  clients={clients}
                  users={users}
                />
              </div>
            )}

            {/* TAB 4: INVOICING & WIP */}
            {currentTab === 'invoicing' && (
              <div id="jpnr-invoicing" className="animate-in fade-in duration-150">
                <InvoicingTab
                  currentUser={currentUser}
                  workCodes={workCodes}
                  clients={clients}
                  timesheets={timesheets}
                />
              </div>
            )}

            {/* TAB 5: TEAM & RATES */}
            {currentTab === 'team' && (
              <div id="jpnr-team-tab" className="animate-in fade-in duration-150">
                <TeamTab
                  currentUser={currentUser}
                  users={users}
                  workCodes={workCodes}
                  timesheets={timesheets}
                  clients={clients}
                  onNavigateTab={setCurrentTab}
                  onOpenImport={handleOpenImport}
                />
              </div>
            )}

            {/* TAB 6: CLIENTS (WITH KEY FINANCIAL & ENGAGEMENT METRICS) */}
            {currentTab === 'clients' && (
              <div id="jpnr-clients-tab" className="animate-in fade-in duration-150">
                <ClientsTab
                  currentUser={currentUser}
                  clients={clients}
                  workCodes={workCodes}
                  timesheets={timesheets}
                  onNavigateTab={setCurrentTab}
                  onOpenCreateWorkCode={handleOpenCreateWorkCode}
                  onOpenImport={handleOpenImport}
                />
              </div>
            )}

            {/* TAB 7: REPORTS */}
            {currentTab === 'reports' && (
              <div id="jpnr-reports-tab" className="animate-in fade-in duration-150">
                <ReportsTab
                  currentUser={currentUser}
                  users={users}
                  workCodes={workCodes}
                  timesheets={timesheets}
                  clients={clients}
                  onOpenImport={handleOpenImport}
                  onNavigateTab={setCurrentTab}
                />
              </div>
            )}

            {/* TAB 8: SETTINGS & INTEGRATIONS */}
            {currentTab === 'settings' && (
              <div id="jpnr-settings-tab" className="animate-in fade-in duration-150 space-y-6">
                <div className="flex items-center justify-between border-b border-slate-200 pb-4">
                  <div>
                    <h2 className="text-xl font-bold text-slate-900">Account & Firm Settings</h2>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Practice configuration, API connectors, webhooks, and security for JPNR Corporate Consultant Pvt Ltd.
                    </p>
                  </div>
                  {currentUser.role === 'admin' && (
                    <button
                      onClick={() => setIsIntegrationsOpen(true)}
                      className="px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold hover:bg-indigo-700"
                    >
                      Open Integrations Hub
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">Firm Operational Standards</h3>
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <div className="font-bold text-slate-900">Client Engagement Master</div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Admin-registered work codes structure the audit, taxation, and advisory engagements across practice teams.
                      </p>
                    </div>
                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <div className="font-bold text-slate-900">Timesheet Audit Quality Review</div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Staff timesheets capture substantive procedure detail for client work quality assurance.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-bold text-slate-900">Enterprise HRMS & ERP Connectors</h3>
                      <button
                        onClick={() => setIsIntegrationsOpen(true)}
                        className="text-xs font-semibold text-teal-700 hover:text-teal-900"
                      >
                        Manage Connectors →
                      </button>
                    </div>
                    
                    {/* peopleHum Connector Banner */}
                    <div className="p-3 rounded-lg border border-teal-200 bg-gradient-to-r from-teal-50/70 to-indigo-50/40 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="w-8 h-8 rounded-lg bg-teal-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                          pH
                        </div>
                        <div>
                          <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                            peopleHum HRMS
                            <span className="text-[10px] font-semibold text-teal-700 bg-teal-100/80 px-1.5 py-0.2 rounded">
                              Attendance & Staff
                            </span>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            Sync employee directory, biometric logs, and timesheet capacity.
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setIsIntegrationsOpen(true)}
                        className="px-2.5 py-1.5 rounded-lg bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold shrink-0 transition-colors shadow-2xs"
                      >
                        Configure
                      </button>
                    </div>

                    <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700">
                      <div className="font-bold text-slate-900">Accounting & Payroll Bridges</div>
                      <p className="mt-1 text-[11px] text-slate-500">
                        Live bridges to Tally Prime XML, Zoho Books, SAP OData, and custom REST webhooks.
                      </p>
                    </div>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">Security & Authentication</h3>
                    <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
                      <div className="font-bold">Active User Session</div>
                      <p className="mt-1 text-[11px] text-emerald-800">
                        Logged in as <strong>{currentUser.name}</strong> ({currentUser.email}) with <strong>{currentUser.role.toUpperCase()}</strong> authority.
                      </p>
                      <div className="mt-3 flex items-center gap-3">
                        <button
                          onClick={handleLogout}
                          className="px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition-colors shadow-2xs"
                        >
                          Log Out / Change User
                        </button>
                        <button
                          onClick={() => setIsAuthOpen(true)}
                          className="text-xs font-bold text-emerald-700 underline"
                        >
                          Manage 2FA Credentials
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* MODALS & DIALOGS */}
      {currentUser.role === 'admin' && (
        <CreateWorkCodeModal
          isOpen={isCreateWorkCodeOpen}
          onClose={() => setIsCreateWorkCodeOpen(false)}
          clients={clients}
          users={users}
          currentUser={currentUser}
          onCreated={() => {
            setCurrentTab('work-codes');
          }}
        />
      )}

      <ExportModal
        isOpen={isExportOpen}
        onClose={() => setIsExportOpen(false)}
        workCodes={workCodes}
        timesheets={timesheets}
        users={users}
        clients={clients}
        userRole={currentUser.role}
      />

      <DataImportModal
        isOpen={isImportOpen}
        onClose={() => setIsImportOpen(false)}
        initialTab={importInitialTab}
        currentUser={currentUser}
        clients={clients}
        workCodes={workCodes}
        users={users}
        timesheets={timesheets}
        existingClients={clients}
        existingWorkCodes={workCodes}
        existingUsers={users}
        existingTimesheets={timesheets}
      />

      <IntegrationCenter
        isOpen={isIntegrationsOpen}
        onClose={() => setIsIntegrationsOpen(false)}
        webhooks={webhooks}
        apiKeys={apiKeys}
      />

      <AuthModal
        isOpen={isAuthOpen}
        onClose={() => setIsAuthOpen(false)}
        users={users}
        currentUser={currentUser}
      />
    </div>
  );
}
