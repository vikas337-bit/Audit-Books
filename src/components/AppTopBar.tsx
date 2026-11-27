import React from 'react';
import { 
  Search, 
  Network, 
  Plus,
  LogOut,
  Building2,
  Moon,
  Sun
} from 'lucide-react';
import { UserProfile } from '../types';

interface AppTopBarProps {
  currentTab?: string;
  currentUser: UserProfile;
  unreadNotificationsCount?: number;
  onOpenCreateWorkCode: () => void;
  onOpenIntegrations: () => void;
  onLogout: () => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

export const AppTopBar: React.FC<AppTopBarProps> = ({
  currentUser,
  onOpenCreateWorkCode,
  onOpenIntegrations,
  onLogout,
  searchQuery,
  setSearchQuery,
  isDarkMode = false,
  onToggleTheme,
}) => {
  const isAdmin = currentUser.role === 'admin';

  return (
    <header className="h-16 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-6 flex items-center justify-between shrink-0 z-20 shadow-2xs transition-colors">
      {/* Left: Firm Title */}
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-800/60 flex items-center justify-center text-indigo-600 dark:text-indigo-400 shrink-0">
          <Building2 className="w-4 h-4" />
        </div>
        <span className="font-bold text-slate-900 dark:text-slate-100 text-sm tracking-tight sm:text-base">
          JPNR Corporate Consultants Private Limited
        </span>
      </div>

      {/* Center: Search Bar */}
      <div className="hidden md:flex items-center flex-1 max-w-xs mx-6">
        <div className="relative w-full">
          <Search className="w-3.5 h-3.5 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search engagements, clients, staff... (⌘K)"
            className="w-full text-xs bg-slate-50 hover:bg-slate-100/70 focus:bg-white dark:bg-slate-800 dark:hover:bg-slate-800/90 dark:focus:bg-slate-800/95 rounded-lg border border-slate-200 dark:border-slate-700 pl-8 pr-3 py-1.5 text-slate-800 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-hidden focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
          />
        </div>
      </div>

      {/* Right: Quick Action Controls */}
      <div className="flex items-center gap-2">
        {/* Create Work Code Button: ADMIN ONLY */}
        {isAdmin && (
          <button
            onClick={onOpenCreateWorkCode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition-all shadow-xs"
            title="Create New Engagement Work Code (Admin Privilege)"
          >
            <Plus className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">+ Create Work Code</span>
            <span className="sm:hidden">+ Code</span>
          </button>
        )}

        {/* Integrations (Admin only) */}
        {isAdmin && (
          <button
            onClick={onOpenIntegrations}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors shadow-2xs"
            title="Integrations, Webhooks & ERP connectors"
          >
            <Network className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400" />
            <span className="hidden sm:inline">Integrations</span>
          </button>
        )}

        {/* Small Icon for Dark / Night Mode */}
        {onToggleTheme && (
          <button
            type="button"
            onClick={onToggleTheme}
            className="flex items-center justify-center w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-600 dark:text-amber-400 hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-2xs cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-indigo-500"
            title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark / Night Mode'}
            aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark / Night Mode'}
          >
            {isDarkMode ? (
              <Sun className="w-4 h-4 text-amber-400 transition-transform duration-200 hover:rotate-45" />
            ) : (
              <Moon className="w-4 h-4 text-slate-600 hover:text-indigo-600 transition-transform duration-200 hover:-rotate-12" />
            )}
          </button>
        )}

        {/* User Profile & Quick Logout */}
        <div className="flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-800 ml-1">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-900 dark:bg-slate-800 dark:border dark:border-slate-700 text-white text-xs font-bold font-mono">
              {currentUser.name.charAt(0)}
            </div>
            <div className="hidden lg:block text-left">
              <div className="text-xs font-bold text-slate-900 dark:text-slate-100 leading-tight">
                {currentUser.name}
              </div>
              <div className="text-[10px] text-slate-500 dark:text-slate-400 capitalize">
                {currentUser.role}
              </div>
            </div>
          </div>

          {/* Explicit Logout button */}
          <button
            type="button"
            onClick={onLogout}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/60 border border-rose-200 dark:border-rose-900/60 transition-colors ml-1"
            title="Log out to change user account"
          >
            <LogOut className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
            <span className="hidden xl:inline">Log Out</span>
          </button>
        </div>
      </div>
    </header>
  );
};
