import React, { useState } from 'react';
import { 
  Sun, 
  Moon, 
  LogOut, 
  Building2, 
  ArrowRight, 
  Video, 
  Camera, 
  MessageSquare, 
  FileText, 
  Settings, 
  CheckCircle2,
  ChevronRight,
  Sparkles
} from 'lucide-react';
import { UserProfile } from '../types';

interface OrganizationSelectPageProps {
  currentUser: UserProfile;
  onSelectOrg: (orgId: string) => void;
  onSignOut: () => void;
  isDarkMode?: boolean;
  onToggleTheme?: () => void;
}

export const OrganizationSelectPage: React.FC<OrganizationSelectPageProps> = ({
  currentUser,
  onSelectOrg,
  onSignOut,
  isDarkMode = false,
  onToggleTheme,
}) => {

  // Derive a friendly display name (e.g. Vikas Singh)
  const getDisplayName = (name: string) => {
    if (name.includes('Vikas')) return 'Vikas Singh';
    if (name.includes('Rajesh')) return 'Rajesh Gupta';
    if (name.includes('Ananya')) return 'Ananya Roy';
    if (name.includes('Pooja')) return 'Pooja Sharma';
    return name.replace(/^CA\s+/, '');
  };

  const displayName = getDisplayName(currentUser.name);

  return (
    <div className="min-h-screen bg-gradient-to-b from-[#f5f7fc] via-[#f8fafc] to-[#f1f5f9] dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 text-slate-900 dark:text-slate-100 flex flex-col justify-between relative selection:bg-slate-900 selection:text-white font-sans transition-colors">
      
      {/* 1. TOP NAVBAR (Matches uploaded image nokh.png) */}
      <header className="w-full px-8 py-5 flex items-center justify-between border-b border-slate-200/50 dark:border-slate-800 bg-white/60 dark:bg-slate-900/60 backdrop-blur-xs">
        {/* Left: books. brand logo */}
        <button
          type="button"
          onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
          className="flex items-center gap-1 cursor-pointer transition-opacity hover:opacity-80 focus:outline-hidden"
          title="Landing Page"
        >
          <span className="text-2xl font-black tracking-tight text-slate-950 dark:text-white">
            books<span className="text-slate-900 dark:text-indigo-400">.</span>
          </span>
        </button>

        {/* Right: Theme Toggle, User Name, Sign Out */}
        <div className="flex items-center gap-6 text-sm">
          {onToggleTheme && (
            <button
              type="button"
              onClick={onToggleTheme}
              title={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark / Night Mode'}
              aria-label={isDarkMode ? 'Switch to Light Mode' : 'Switch to Dark / Night Mode'}
              className="p-1.5 rounded-lg text-slate-600 dark:text-amber-400 hover:text-slate-900 dark:hover:text-amber-300 hover:bg-slate-200/50 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          )}

          <span className="font-medium text-slate-800 dark:text-slate-200 tracking-tight">
            {displayName}
          </span>

          <button
            type="button"
            onClick={onSignOut}
            className="text-slate-800 hover:text-rose-600 font-medium transition-colors"
          >
            Sign out
          </button>
        </div>
      </header>

      {/* 2. MAIN CONTENT AREA (Greeting & Organization Card) */}
      <main className="flex-1 flex flex-col justify-center max-w-4xl w-full mx-auto px-6 py-12">
        <div className="w-full max-w-2xl mx-auto space-y-6">
          
          {/* Greeting text */}
          <div>
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-900 dark:text-white">
              Hello, {displayName}
            </h1>
            <p className="text-base text-slate-500 dark:text-slate-400 font-normal mt-1.5">
              Welcome back!
            </p>
          </div>

          {/* Organization Card (Clickable to enter workspace / landing page) */}
          <div
            onClick={() => onSelectOrg('jpnr_corp')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                onSelectOrg('jpnr_corp');
              }
            }}
            className="group block w-full text-left bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/90 dark:border-slate-800 p-6 sm:p-7 shadow-xs hover:shadow-lg hover:border-slate-300 dark:hover:border-slate-700 hover:scale-[1.008] active:scale-[0.998] transition-all duration-200 cursor-pointer focus:outline-hidden focus:ring-2 focus:ring-slate-900 dark:focus:ring-slate-400"
          >
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-base sm:text-lg font-semibold text-slate-900 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition-colors">
                  JPNR Corporate Consultants Private Limited
                </h2>
                <div className="flex items-center gap-2 mt-1">
                  <span className="text-xs font-medium text-slate-400 dark:text-slate-500 uppercase tracking-wide">
                    INR
                  </span>
                  <span className="text-[11px] text-slate-300 dark:text-slate-600">•</span>
                  <span className="text-[11px] font-medium text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-full border border-emerald-100 dark:border-emerald-900/60">
                    Active Workspace ({currentUser.role})
                  </span>
                </div>
              </div>

              <div className="h-9 w-9 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 flex items-center justify-center text-slate-400 group-hover:bg-blue-50 group-hover:text-blue-600 dark:group-hover:bg-blue-950 dark:group-hover:text-blue-400 group-hover:border-blue-200 dark:group-hover:border-blue-800 transition-all shrink-0">
                <ChevronRight className="w-5 h-5 transition-transform group-hover:translate-x-0.5" />
              </div>
            </div>
          </div>

          {/* Subtle helper instruction */}
          <div className="flex items-center gap-2 text-xs text-slate-400 px-1">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500"></span>
            <span>Click on the organization card above to open the practice management portal</span>
          </div>

        </div>
      </main>

      {/* 3. RIGHT FLOATING TOOLBAR (Matches right-docked tool icons in nokh.png) */}
      <aside className="fixed right-0 top-1/2 -translate-y-1/2 z-20 hidden sm:flex flex-col bg-slate-900/90 backdrop-blur-xs text-white rounded-l-xl p-1.5 gap-3 shadow-xl border-y border-l border-slate-800">
        <button 
          type="button" 
          title="Camera"
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <Camera className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          title="Video Meeting"
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <Video className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          title="Chat & Support"
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <MessageSquare className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          title="Notes & Books"
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <FileText className="w-4 h-4" />
        </button>
        <button 
          type="button" 
          title="Settings"
          className="p-2 rounded-lg hover:bg-slate-800 text-slate-300 hover:text-white transition-colors"
        >
          <Settings className="w-4 h-4" />
        </button>
      </aside>

      {/* 4. FOOTER (Matches bottom area of nokh.png) */}
      <footer className="w-full px-8 py-8 flex flex-col sm:flex-row items-center justify-between gap-4 border-t border-slate-200/60 bg-white/40">
        {/* Left links: Home, Privacy, Terms, Support */}
        <nav className="flex items-center gap-6 text-sm text-slate-600 font-medium">
          <a href="#home" onClick={(e) => { e.preventDefault(); }} className="hover:text-slate-950 transition-colors">
            Home
          </a>
          <a href="#privacy" onClick={(e) => { e.preventDefault(); }} className="hover:text-slate-950 transition-colors">
            Privacy
          </a>
          <a href="#terms" onClick={(e) => { e.preventDefault(); }} className="hover:text-slate-950 transition-colors">
            Terms
          </a>
          <a href="#support" onClick={(e) => { e.preventDefault(); }} className="hover:text-slate-950 transition-colors">
            Support
          </a>
        </nav>

        {/* Right copyright & brand */}
        <div className="flex flex-col items-center sm:items-end text-xs text-slate-500">
          <div className="text-base font-black text-slate-900 tracking-tight flex items-center">
            <span>books</span>
            <span className="text-blue-600">.</span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-500">
            © 2026 Init Thoughts Pvt Ltd. All rights reserved.
          </p>
        </div>
      </footer>

    </div>
  );
};
