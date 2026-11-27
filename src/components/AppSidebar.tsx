import React from 'react';
import { 
  Home,
  Clock, 
  CheckSquare,
  Receipt, 
  FileText,
  Building2, 
  BarChart3, 
  Kanban,
  Briefcase,
  Users,
  ShieldCheck,
  FileCheck2,
  Settings, 
  LogOut,
  Plus,
  Upload
} from 'lucide-react';
import { UserProfile, UserRole } from '../types';

interface AppSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  currentUser: UserProfile;
  onOpenCreateWorkCode?: () => void;
  onOpenImport?: (tab?: any) => void;
  onLogout: () => void;
  onGoToLandingPage?: () => void;
  isTimerRunning?: boolean;
}

interface NavLinkItem {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
  badgeColor?: string;
  actionTab?: string;
}

export const AppSidebar: React.FC<AppSidebarProps> = ({
  currentTab,
  onSelectTab,
  currentUser,
  onOpenCreateWorkCode,
  onOpenImport,
  onLogout,
  onGoToLandingPage,
  isTimerRunning = false,
}) => {
  // WORKSPACE category items
  const workspaceItems: NavLinkItem[] = [
    {
      id: 'home',
      label: 'Home',
      icon: Home,
      actionTab: 'home',
    },
    {
      id: 'time',
      label: 'Time tracking',
      icon: Clock,
      badge: isTimerRunning ? 'LIVE' : undefined,
      badgeColor: 'bg-emerald-500 text-white animate-pulse',
      actionTab: 'time',
    },
    {
      id: 'task',
      label: 'Tasks',
      icon: CheckSquare,
      actionTab: 'task',
    },
    {
      id: 'expense',
      label: 'Expenses',
      icon: Receipt,
      actionTab: 'expense',
    },
    {
      id: 'invoicing',
      label: 'Invoicing',
      icon: FileText,
      actionTab: 'invoicing',
    },
  ];

  // DATA & REPORTS category items (Matches Capture9.JPG)
  const dataReportsItems: NavLinkItem[] = [
    {
      id: 'reports',
      label: 'Utilisation & Reports',
      icon: BarChart3,
      actionTab: 'reports',
    },
    {
      id: 'work-codes',
      label: 'Projects',
      icon: Kanban,
      actionTab: 'work-codes',
    },
    {
      id: 'clients',
      label: 'Clients',
      icon: Building2,
      actionTab: 'clients',
    },
    {
      id: 'products-services',
      label: 'Products & Services',
      icon: Briefcase,
      actionTab: 'work-codes',
    },
    {
      id: 'billing-roles',
      label: 'Billing roles',
      icon: Users,
      actionTab: 'team',
    },
    {
      id: 'users-access',
      label: 'Users & Access',
      icon: ShieldCheck,
      actionTab: 'team',
    },
    {
      id: 'compliance',
      label: 'Compliance',
      icon: FileCheck2,
      actionTab: 'compliance',
    },
  ];

  const getRoleBadge = (role: UserRole) => {
    switch (role) {
      case 'admin':
        return { label: 'Admin (Partner)', color: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
      case 'manager':
        return { label: 'Manager', color: 'bg-blue-50 text-blue-700 border-blue-200' };
      case 'user':
        return { label: 'Staff / Article', color: 'bg-slate-100 text-slate-700 border-slate-200' };
    }
  };

  const roleInfo = getRoleBadge(currentUser.role);
  const isAdmin = currentUser.role === 'admin';

  return (
    <aside className="w-60 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 flex flex-col shrink-0 border-r border-slate-200/90 dark:border-slate-800 select-none font-sans transition-colors">
      {/* 1. BRAND HEADER (Matches books. in Capture9.JPG) */}
      <div className="pt-6 px-6 pb-4">
        <div className="flex items-center justify-between">
          <button
            type="button"
            onClick={onGoToLandingPage}
            className="flex items-baseline gap-1 group text-left cursor-pointer transition-all hover:opacity-80 active:scale-95 focus:outline-hidden focus:ring-2 focus:ring-indigo-500 rounded p-0.5 -m-0.5"
            title="Go to Landing Page"
            aria-label="Go to Landing Page"
          >
            <span className="text-2xl font-black tracking-tight text-slate-900 dark:text-white group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors font-sans">
              books<span className="text-indigo-600 dark:text-indigo-400 group-hover:text-indigo-700">.</span>
            </span>
          </button>
          <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">
            JPNR
          </span>
        </div>
      </div>

      {/* 2. NAVIGATION GROUPS */}
      <nav className="flex-1 overflow-y-auto px-4 py-2 space-y-6">
        {/* GROUP 1: WORKSPACE */}
        <div>
          <div className="px-2 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            WORKSPACE
          </div>
          <div className="space-y-0.5">
            {workspaceItems.map((item) => {
              const isActive = currentTab === item.actionTab;
              const Icon = item.icon;

              return (
                <button
                  key={item.id}
                  onClick={() => onSelectTab(item.actionTab || item.id)}
                  className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                    isActive
                      ? 'bg-blue-600 text-white font-semibold shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/80'
                  }`}
                >
                  <div className="flex items-center gap-3 truncate">
                    <Icon
                      className={`w-4 h-4 shrink-0 transition-colors ${
                        isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                      }`}
                    />
                    <span className="truncate">{item.label}</span>
                  </div>

                  {item.badge && (
                    <span
                      className={`text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase tracking-wider ${
                        isActive ? 'bg-white/20 text-white' : (item.badgeColor || 'bg-slate-200 text-slate-800')
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* GROUP 2: DATA & REPORTS (Matches Capture9.JPG) */}
        <div>
          <div className="px-2 mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
            DATA & REPORTS
          </div>
          <div className="space-y-0.5">
            {dataReportsItems.map((item) => {
              const isActive = currentTab === item.actionTab && (
                item.id === 'work-codes' || item.id === 'reports' || item.id === 'clients' || item.id === 'compliance'
              );
              const Icon = item.icon;

              return (
                <div key={item.id} className="relative group">
                  <button
                    onClick={() => onSelectTab(item.actionTab || item.id)}
                    className={`w-full flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium transition-all ${
                      isActive
                        ? 'bg-blue-600 text-white font-semibold shadow-xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-800/80'
                    }`}
                  >
                    <div className="flex items-center gap-3 truncate">
                      <Icon
                        className={`w-4 h-4 shrink-0 transition-colors ${
                          isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-slate-600 dark:group-hover:text-slate-300'
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </div>
                  </button>

                  {/* Plus shortcut for Projects if Admin */}
                  {item.id === 'work-codes' && isAdmin && onOpenCreateWorkCode && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onOpenCreateWorkCode();
                      }}
                      title="Create Project / Work Code"
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded hover:bg-slate-200/70 dark:hover:bg-slate-700 transition-colors"
                    >
                      <Plus className="w-3 h-3" />
                    </button>
                  )}
                </div>
              );
            })}

            {/* Quick Action: Import Data */}
            {onOpenImport && (
              <button
                type="button"
                onClick={() => onOpenImport()}
                className="w-full mt-2 flex items-center justify-between px-3 py-2 rounded-lg text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-blue-700 dark:hover:text-blue-400 hover:bg-blue-50/70 dark:hover:bg-slate-800/90 border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800/80 transition-all shadow-2xs"
                title="Import data from other apps, websites, CSV, Excel (.xlsx), or JSON"
              >
                <div className="flex items-center gap-3">
                  <Upload className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="font-semibold text-slate-800 dark:text-slate-100">Import Data</span>
                </div>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded-full uppercase bg-blue-100 dark:bg-blue-950/80 text-blue-700 dark:text-blue-300">
                  Apps / CSV
                </span>
              </button>
            )}
          </div>
        </div>
      </nav>

      {/* 3. USER PROFILE & LOGOUT SECTION */}
      <div className="p-3 border-t border-slate-200/90 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60">
        <div className="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-slate-800/90 border border-slate-200/90 dark:border-slate-700 shadow-2xs">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 dark:bg-slate-700 text-white text-xs font-bold shrink-0">
            {currentUser.name.charAt(0)}
          </div>
          <div className="truncate flex-1">
            <div className="text-xs font-bold text-slate-900 dark:text-slate-100 truncate leading-tight">
              {currentUser.name}
            </div>
            <div className="text-[10px] text-slate-500 dark:text-slate-400 truncate mt-0.5">
              {currentUser.billingRole || currentUser.designation}
            </div>
          </div>
        </div>

        {/* Logout / Switch User */}
        <button
          type="button"
          onClick={onLogout}
          className="w-full mt-2 flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-rose-700 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 border border-slate-200 dark:border-slate-700 hover:border-rose-200 dark:hover:border-rose-900/60 transition-all"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Change Account</span>
        </button>
      </div>
    </aside>
  );
};
